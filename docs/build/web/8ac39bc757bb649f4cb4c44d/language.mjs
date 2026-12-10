import {asset} from './build-paths.mjs';
// Re-read a turn with another validated syntax candidate in the same context.
// Replay uses the selected circuits cached for previous turns, without rerunning
// their syntax readers. A tentative interpretation never changes earlier turns.
const proposalCaches = new WeakMap();
const proposalCacheSize = 32;
const maxCachedTextLength = 512;
const maxCachedProposalLength = 64 * 1024;

function acquireProposals(engine) {
  let cache = proposalCaches.get(engine);
  if (!cache) {
    cache = {entries: new Map(), active: 0};
    proposalCaches.set(engine, cache);
  }
  cache.active++;
  return cache;
}

async function propose(engine, cache, text) {
  const {entries} = cache;
  if (entries.has(text)) {
    const saved = entries.get(text);
    entries.delete(text);
    entries.set(text, saved);
    return structuredClone(saved);
  }
  const reading = await engine.propose(text);
  if (
    cache.active &&
    text.length <= maxCachedTextLength &&
    reading.candidates?.length
  ) {
    try {
      if (JSON.stringify(reading).length <= maxCachedProposalLength) {
        entries.set(text, structuredClone(reading));
        if (entries.size > proposalCacheSize)
          entries.delete(entries.keys().next().value);
      }
    } catch {
      // A proposal can still be used when its diagnostics cannot be cached.
    }
  }
  return reading;
}

function releaseProposals(engine, cache) {
  if (--cache.active === 0) {
    cache.entries.clear();
    proposalCaches.delete(engine);
  }
}

const openingReaders = new WeakMap();

async function getReader(nlu, readers, name) {
  if (readers.has(name)) return readers.get(name);
  const strategy = nlu[name];
  if (!strategy) throw Error('Unknown language reader: ' + name);
  let opening = openingReaders.get(readers);
  if (!opening) openingReaders.set(readers, opening = new Map());
  if (!opening.has(name)) {
    opening.set(name, Promise.resolve()
      .then(() => nlu.createReader({strategy, readings: 3}))
      .then(engine => {
        readers.set(name, engine);
        return engine;
      })
      .finally(() => opening.delete(name)));
  }
  return opening.get(name);
}

export async function createLanguage(name, resources) {
  const nlu = resources.nlu ?? await import(asset('nlu/soplang-nlu.mjs').href);
  const caches = new Map();
  const history = [];
  const tentative = new Set();
  let active, spare, cleanupError, closed = false, revision = 0;
  let pending = Promise.resolve();

  function exclusive(action) {
    const promise = pending.then(action);
    pending = promise.catch(() => {});
    return promise;
  }
  function assertOpen() {
    if (closed) throw Error('The language session is closed.');
  }
  async function retire(target) {
    try {
      await target?.session.close();
    } catch (error) {
      // A failed cleanup must not undo a commit or mask the primary error.
      cleanupError ??= error;
    }
  }
  async function engineOf(readerName) {
    const engine = await getReader(nlu, resources.readers, readerName);
    if (!caches.has(engine)) caches.set(engine, acquireProposals(engine));
    return engine;
  }
  async function open() {
    // Every goal session has an independent replay cursor and proposal collector.
    const target = {committed: 0};
    target.session = await nlu.createGoalSession({
      strategy: nlu.goalRules,
      reader: {async propose(text) {
        const input = target.input;
        if (!input) throw Error('The syntax reader has no active input.');
        if (input.saved) {
          const next = input.saved[input.index++];
          if (next?.text !== text)
            throw Error('The selected syntax does not match its saved context.');
          return {...next.reading, candidates: next.reading.candidates.slice(0, 1)};
        }
        const reading = await propose(input.engine, caches.get(input.engine), text);
        input.records.push({text, reading});
        return reading;
      }}
    });
    return target;
  }
  async function send(target, turn, {engine, replay = false} = {}) {
    const input = replay ? {saved: turn.records, index: 0} : {engine, records: turn.records};
    target.input = input;
    try {
      const result = await target.session.send(turn.role === 'response'
        ? {role: 'response', text: turn.text}
        : turn.text);
      if (replay && input.index !== input.saved.length)
        throw Error('The saved syntax was not completely consumed.');
      return result;
    } finally {
      target.input = undefined;
    }
  }
  async function replayThrough(target, count) {
    while (target.committed < count) {
      const turn = history[target.committed];
      await send(target, turn, {replay: true});
      if (turn.response) await send(target, turn.response, {replay: true});
      target.committed++;
    }
    return target;
  }
  async function through(count, useSpare = false) {
    const target = useSpare && spare && spare.committed <= count ? spare : await open();
    if (target === spare) spare = undefined;
    try {
      return await replayThrough(target, count);
    } catch (error) {
      await retire(target);
      throw error;
    }
  }
  function readingOf(turn, result) {
    return {
      ...result,
      syntax: turn.records.flatMap(record => record.reading.candidates.slice(0, 1).map(candidate => candidate.sop)),
      unread: turn.records.filter(record => !record.reading.candidates.length).map(record => record.text)
    };
  }
  async function closeOption(state) {
    if (state.status !== 'open') return;
    state.status = 'closed';
    tentative.delete(state);
    await state.target.session.close();
  }
  function option(target, turn, result, replace = false) {
    const snapshot = revision;
    const state = {target, status: 'open'};
    tentative.add(state);
    const handle = {
      ...readingOf(turn, result),
      text: turn.text,
      select: () => exclusive(async () => {
        assertOpen();
        if (state.status === 'selected') return;
        if (state.status !== 'open') throw Error('The language preview is closed.');
        if (snapshot !== revision) {
          state.status = 'closed';
          tentative.delete(state);
          await retire(target);
          throw Error('The language preview is stale.');
        }
        const previous = active;
        const oldSpare = spare;
        if (replace) {
          history[history.length - 1] = turn;
          spare = undefined;
        } else {
          history.push(turn);
          spare = previous;
        }
        active = target;
        active.committed = history.length;
        revision++;
        state.status = 'selected';
        tentative.delete(state);
        await retire(oldSpare);
        if (replace) await retire(previous);
      }),
      close: () => exclusive(() => closeOption(state))
    };
    return {handle, state};
  }
  async function previewTurn(text, readerName, {replace = false} = {}) {
    const engine = await engineOf(readerName);
    const target = await through(history.length - Number(replace), true);
    const turn = {text, records: [], readerName};
    try {
      return option(target, turn, await send(target, turn, {engine}), replace).handle;
    } catch (error) {
      await retire(target);
      throw error;
    }
  }

  await engineOf(name);
  try {
    // The first read or tentative interpretation can consume this empty
    // session. A second, unused blank semantic session need not be created.
    spare = await open();
  } catch (error) {
    for (const [engine, cache] of caches) releaseProposals(engine, cache);
    throw error;
  }

  return {
    read: text => exclusive(async () => {
      assertOpen();
      const engine = await engineOf(name);
      active ??= await through(history.length, true);
      const turn = {text, records: [], readerName: name};
      let result;
      try {
        result = readingOf(turn, await send(active, turn, {engine}));
      } catch (error) {
        const dirty = active;
        active = undefined;
        await retire(dirty);
        throw error;
      }
      history.push(turn);
      active.committed++;
      revision++;
      return result;
    }),
    preview: (text, readerName = name) => exclusive(() => {
      assertOpen();
      return previewTurn(text, readerName);
    }),
    observeResponse: text => exclusive(async () => {
      assertOpen();
      const turn = history.at(-1);
      if (!turn || turn.response || !text?.trim()) return;
      const engine = await engineOf(turn.readerName);
      active ??= await through(history.length, true);
      const response = {text, role: 'response', records: []};
      try {
        await send(active, response, {engine});
      } catch (error) {
        const dirty = active;
        active = undefined;
        await retire(dirty);
        throw error;
      }
      turn.response = response;
      revision++;
      // A spare at the full prefix has not observed this response.
      if (spare?.committed === history.length) {
        const stale = spare;
        spare = undefined;
        await retire(stale);
      }
    }),
    originalReading: text => exclusive(() => {
      assertOpen();
      const turn = history.at(-1);
      if (!turn || history.length > 16 || text === turn.text) return;
      return previewTurn(text, turn.readerName, {replace: true});
    }),
    alternatives: () => exclusive(async () => {
      assertOpen();
      const turn = history.at(-1);
      if (!turn || history.length > 16) return [];
      const options = [];
      const states = [];
      // Replay all preceding turns with their committed syntax. Bound speculative choices.
      try {
        for (const [piece, record] of turn.records.entries()) {
          for (const candidate of record.reading.candidates.slice(1)) {
            if (options.length === 2) return options;
            const target = await through(history.length - 1, true);
            const records = turn.records.slice();
            records[piece] = {text: record.text, reading: {
              ...record.reading, candidates: [candidate], hints: undefined
            }};
            const alternate = {text: turn.text, readerName: turn.readerName, records};
            try {
              const {handle, state} = option(target, alternate, await send(target, alternate, {replay: true}), true);
              options.push(handle);
              states.push(state);
            } catch (error) {
              await retire(target);
              throw error;
            }
          }
        }
        return options;
      } catch (error) {
        // These options have not escaped to the caller. Dispose them directly.
        for (const state of states) {
          state.status = 'closed';
          tentative.delete(state);
          await retire(state.target);
        }
        throw error;
      }
    }),
    close: () => exclusive(async () => {
      if (closed) return;
      closed = true;
      await Promise.all([retire(active), retire(spare), ...[...tentative].map(state => retire(state.target))]);
      for (const state of tentative) state.status = 'closed';
      tentative.clear();
      for (const [engine, cache] of caches) releaseProposals(engine, cache);
      if (cleanupError) throw cleanupError;
    })
  };
}
