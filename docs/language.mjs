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

export async function createLanguage(name, resources) {
  const nlu = await import('./build/nlu/soplang-nlu.mjs');
  if (!resources.readers.has(name)) {
    resources.readers.set(
      name,
      await nlu.createReader({strategy: nlu[name], readings: 3})
    );
  }
  const engine = resources.readers.get(name);
  // Syntax proposals depend only on the piece text and reader. Each goal
  // session still resolves the circuit against its own conversational context.
  const cache = acquireProposals(engine);
  const history = [];
  let closed = false;
  let session, queue, records;
  function release() {
    if (--cache.active === 0) {
      cache.entries.clear();
      proposalCaches.delete(engine);
    }
  }
  function open() {
    return nlu.createGoalSession({
      strategy: nlu.goalRules,
      reader: {
        async propose(text) {
          if (queue) {
            const saved = queue.shift();
            if (saved?.text !== text)
              throw Error(
                'The selected syntax does not match its saved context.'
              );
            return saved.reading;
          }
          const reading = await propose(engine, cache, text);
          records.push({text, reading});
          return reading;
        }
      }
    });
  }
  try {
    session = await open();
  } catch (error) {
    release();
    throw error;
  }
  async function replay(turn, target) {
    queue = turn.records.slice();
    try {
      return await target.send(turn.text);
    } finally {
      queue = null;
    }
  }
  const syntaxOf = (turn) =>
    turn.records.flatMap((r) =>
      r.reading.candidates.slice(0, 1).map((c) => c.sop)
    );
  async function previousTurns() {
    const alternate = await open();
    for (const past of history.slice(0, -1)) await replay(past, alternate);
    return alternate;
  }
  function option(alternate, turn, result) {
    return {
      ...result,
      text: turn.text,
      syntax: syntaxOf(turn),
      unread: turn.records
        .filter((r) => !r.reading.candidates.length)
        .map((r) => r.text),
      async select() {
        await session.close();
        session = alternate;
        history[history.length - 1] = turn;
      },
      close: () => alternate.close()
    };
  }
  return {
    async read(text) {
      records = [];
      const result = await session.send(text);
      const turn = {text, records};
      history.push(turn);
      return {
        ...result,
        syntax: syntaxOf(turn),
        unread: records
          .filter((r) => !r.reading.candidates.length)
          .map((r) => r.text)
      };
    },
    async originalReading(text) {
      if (
        !history.length ||
        history.length > 16 ||
        text === history.at(-1).text
      )
        return;
      const alternate = await previousTurns();
      try {
        records = [];
        const result = await alternate.send(text);
        return option(alternate, {text, records}, result);
      } catch (error) {
        await alternate.close();
        throw error;
      }
    },
    async alternatives() {
      const current = history.at(-1),
        options = [];
      // Preserve all previous context. Bound the cost of speculative replay.
      if (history.length > 16) return options;
      for (const [piece, record] of current.records.entries()) {
        for (const candidate of record.reading.candidates.slice(1)) {
          if (options.length === 2) return options;
          const alt = await previousTurns();
          const selected = current.records.slice();
          selected[piece] = {
            text: record.text,
            reading: {
              ...record.reading,
              candidates: [candidate],
              hints: undefined
            }
          };
          const turn = {text: current.text, records: selected};
          const result = await replay(turn, alt);
          options.push(option(alt, turn, result));
        }
      }
      return options;
    },
    async close() {
      if (closed) return;
      closed = true;
      try {
        await session.close();
      } finally {
        release();
      }
    }
  };
}
