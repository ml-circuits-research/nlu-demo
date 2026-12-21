// Score only in the parent process. Worker messages carry no labels.
import {createHash} from 'node:crypto';
import {readFile, writeFile} from 'node:fs/promises';
import {parseArgs} from 'node:util';
import {
  Worker,
  isMainThread,
  workerData,
  parentPort
} from 'node:worker_threads';
import {equivalentTraceTool, normalizeWorkbenchTrace} from '../trace.mjs';
import {createNodePipeline} from '../../scripts/node-pipeline.mjs';

const sha = (bytes) => createHash('sha256').update(bytes).digest('hex');
const tools = [
  'knowledge.search-passages',
  'knowledge.extract-passage-answer',
  'knowledge.verify-passage-answer'
];
function pick(data, limit, offset) {
  const rows = data
    .filter(
      (a) => Number.parseInt(sha('miniqa/article/' + a.title)[0], 16) % 2 === 1
    )
    .flatMap((a) =>
      a.paragraphs.flatMap((p) =>
        p.qas.map((q) => ({...q, context: p.context, title: a.title}))
      )
    );
  const used = new Set(
    [false, true].flatMap((impossible) =>
      rows
        .filter((q) => q.is_impossible === impossible)
        .sort((a, b) =>
          sha('miniqa/q/' + a.id).localeCompare(sha('miniqa/q/' + b.id))
        )
        .slice(0, 48)
        .map((q) => q.context)
    )
  );
  return rows
    .filter((q) => !used.has(q.context))
    .sort((a, b) =>
      sha('pages-supplied-passage-v1/' + a.id).localeCompare(
        sha('pages-supplied-passage-v1/' + b.id)
      )
    )
    .slice(offset, offset + limit);
}
const punctuation = new Set(
  [...Array(128)]
    .map((_, i) => String.fromCharCode(i))
    .filter((c) => /[!-~]/.test(c) && !/[a-z0-9]/i.test(c))
);
function tokens(text) {
  return [...text.toLowerCase()]
    .filter((c) => !punctuation.has(c))
    .join('')
    .replace(/\b(a|an|the)\b/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}
function score(prediction, row) {
  if (prediction.kind === 'abstained')
    return {em: Number(row.is_impossible), f1: Number(row.is_impossible)};
  if (prediction.kind !== 'answered' || row.is_impossible)
    return {em: 0, f1: 0};
  const actual = tokens(prediction.answer);
  let em = 0,
    f1 = 0;
  for (const gold of row.answers) {
    const expected = tokens(gold.text),
      counts = new Map();
    for (const w of actual) counts.set(w, (counts.get(w) ?? 0) + 1);
    let common = 0;
    for (const w of expected)
      if (counts.get(w) > 0) {
        common++;
        counts.set(w, counts.get(w) - 1);
      }
    if (actual.join(' ') === expected.join(' ')) em = 1;
    f1 = Math.max(
      f1,
      actual.length + expected.length
        ? (2 * common) / (actual.length + expected.length)
        : 1
    );
  }
  return {em, f1};
}
async function runItem(item, resources, reader, openDirect) {
  const {question, context} = item;
  const sourceId = 'user-passage:sha256:' + sha(context);
  const session = createNodePipeline({resources, readingText: context});
  let answer,
    sources,
    trace,
    failed = false;
  try {
    await session.handleTurn(
      {id: 1, text: question, reader, spell: true},
      (event) => {
        if (event.stage === 3) trace = JSON.parse(event.detail);
        if (event.answer) {
          answer = event.answer;
          sources = event.sources;
          failed = Boolean(event.failed);
        }
      }
    );
  } finally {
    await session.close();
  }
  const {final, handlerIds:calls} = normalizeWorkbenchTrace(trace);
  const sourceObservations = final?.sourceObservations ?? [];
  const selected = 'knowledge.extract-selected-passage';
  const focus = 'knowledge.focus-selected-passage';
  const verifySelected = 'knowledge.verify-selected-passage';
  const matches = expected => calls.length === expected.length && expected.every((tool,i) => calls[i] === tool);
  const attemptedFocus = sourceObservations.some(row => row.tool === selected && row.status === 'not-found');
  const validChain = matches(tools) || matches([tools[0],selected,verifySelected]) ||
    attemptedFocus && matches([tools[0],selected,focus,verifySelected]);
  const obs = final?.observation,
    citation = obs?.value?.citations?.[0];
  const retrieved = sourceObservations.find(
    (r) => r.tool === tools[0] && r.status === 'ok'
  )?.value?.passages?.[0];
  const proposal = sourceObservations.find(
    (r) => equivalentTraceTool(r.tool,tools[1]) && r.status === 'ok'
  )?.value;
  const same = (c) =>
    c?.id === sourceId && c.text === context && c.sourceType === 'user';
  const span = (c) =>
    same(c) &&
    Number.isInteger(c.start) &&
    Number.isInteger(c.end) &&
    c.start >= 0 &&
    c.end > c.start &&
    c.end <= context.length &&
    context.slice(c.start, c.end) === answer;
  const verified =
    !failed &&
    final?.status === 'solved' &&
    equivalentTraceTool(obs?.tool,tools[2]) && obs.tool === calls.at(-1) &&
    obs.complete === true &&
    obs.epistemic === 'observed' &&
    obs.value.answer === answer &&
    validChain &&
    same(retrieved) &&
    span(citation) &&
    sources?.some(span) &&
    obs.evidence?.some(span) &&
    proposal?.answer === answer &&
    proposal.passageId === sourceId &&
    proposal.start === citation.start &&
    proposal.end === citation.end;
  const noAnswer =
    !failed &&
    final?.status === 'tool_stopped' &&
    final.stopped?.status === 'not-found' &&
    final.stopped.summary === answer &&
    equivalentTraceTool(final.stopped.tool,tools[1]) &&
    final.stopped.tool === calls.at(-1) && same(retrieved) &&
    (matches(tools.slice(0,2)) || attemptedFocus && matches([tools[0],selected,focus]));
  const pipeline = {
    kind: verified ? 'answered' : noAnswer ? 'abstained' : 'unresolved',
    ...(verified && {answer}),
    status: final?.status ?? trace?.status ?? 'error'
  };
  const direct = await openDirect.answer({
    question,
    passages: [{id: sourceId, source: 'User-supplied passage', text: context}]
  });
  const valid =
    direct.status === 'answered' &&
    direct.evidence?.passageId === sourceId &&
    context.slice(direct.evidence.start, direct.evidence.end) === direct.answer;
  return {
    id: item.id,
    pipeline,
    direct: {
      kind: valid
        ? 'answered'
        : direct.status === 'abstained'
          ? 'abstained'
          : 'unresolved',
      ...(valid && {answer: direct.answer})
    }
  };
}
if (!isMainThread) {
  const resources = {readers: new Map()};
  const {openPassageQA} = await import('../../docs/build/agent/passage-qa.mjs');
  resources.passageQA = await openPassageQA({
    assets: await readFile(
      new URL('../../docs/build/agent/passage-qa-assets.zip', import.meta.url)
    )
  });
  try {
    for (const item of workerData.items)
      parentPort.postMessage(
        await runItem(item, resources, workerData.reader, resources.passageQA)
      );
  } finally {
    await resources.passageQA.close();
    await resources.spellChecker?.close();
    for (const r of resources.readers.values()) await r.close?.();
  }
} else {
  const {values: opts} = parseArgs({
    options: {
      source: {type: 'string'},
      output: {type: 'string'},
      jobs: {type: 'string'},
      offset: {type: 'string'},
      limit: {type: 'string'},
      reader: {type: 'string'}
    }
  });
  const limit = Number(opts.limit ?? 256),
    offset = Number(opts.offset ?? 0),
    jobs = Number(opts.jobs ?? 4),
    reader = opts.reader ?? 'brainvss';
  if (
    ![limit, jobs].every((n) => Number.isSafeInteger(n) && n > 0) ||
    limit > 256 ||
    !Number.isSafeInteger(offset) ||
    offset < 0 ||
    jobs > 32 ||
    !['rvss', 'brainvss'].includes(reader)
  )
    throw Error('Invalid sample, worker count or reader');
  const bytes = opts.source
    ? await readFile(opts.source)
    : Buffer.from(
        await (
          await fetch(
            'https://rajpurkar.github.io/SQuAD-explorer/dataset/dev-v2.0.json'
          )
        ).arrayBuffer()
      );
  if (
    sha(bytes) !==
    '80a5225e94905956a6446d296ca1093975c4d3b3260f1d6c8f68bc2ab77182d8'
  )
    throw Error('Unexpected dataset digest');
  const rows = pick(JSON.parse(bytes).data, limit, offset),
    reference = new Map(rows.map((q) => [q.id, q])),
    results = [];
  if (!rows.length) throw Error('Empty sample');
  async function fingerprint() {
    return {
      manifestSha256: sha(
        await readFile(
          new URL('../../docs/build/manifest.mjs', import.meta.url)
        )
      ),
      pipelineSha256: sha(
        Buffer.concat(
          await Promise.all(
            ['agent', 'pipeline', 'language'].map((f) =>
              readFile(new URL('../../docs/' + f + '.mjs', import.meta.url))
            )
          )
        )
      )
    };
  }
  const fingerprints = await fingerprint();
  const workers = Math.min(jobs, rows.length),
    started = performance.now();
  await Promise.all(
    Array.from(
      {length: workers},
      (_, i) =>
        new Promise((ok, fail) => {
          const items = rows
            .filter((_, index) => index % workers === i)
            .map(({id, question, context}) => ({id, question, context}));
          const worker = new Worker(new URL(import.meta.url), {
            workerData: {items, reader}
          });
          worker.on('message', (output) => {
            const q = reference.get(output.id);
            results.push({
              id: q.id,
              impossible: q.is_impossible,
              ...Object.fromEntries(
                ['pipeline', 'direct'].map((k) => [
                  k,
                  {kind: output[k].kind, ...score(output[k], q)}
                ])
              )
            });
          });
          worker.once('error', fail);
          worker.once('exit', (code) =>
            code ? fail(Error('Worker exit ' + code)) : ok()
          );
        })
    )
  );
  if (new Set(results.map((r) => r.id)).size !== rows.length)
    throw Error('Incomplete sample');
  function summarize(group, key) {
    return {
      total: group.length,
      exact: group.reduce((sum, r) => sum + r[key].em, 0),
      f1Points: group.reduce((sum, r) => sum + r[key].f1, 0),
      answered: group.filter((r) => r[key].kind === 'answered').length,
      abstained: group.filter((r) => r[key].kind === 'abstained').length,
      unresolved: group.filter((r) => r[key].kind === 'unresolved').length
    };
  }
  const summary = {};
  for (const [name, group] of [
    ['all', results],
    ['answerable', results.filter((r) => !r.impossible)],
    ['impossible', results.filter((r) => r.impossible)]
  ])
    summary[name] = Object.fromEntries(
      ['pipeline', 'direct'].map((key) => [key, summarize(group, key)])
    );
  if (JSON.stringify(await fingerprint()) !== JSON.stringify(fingerprints))
    throw Error('Build changed during evaluation');
  const report = {
    reader,
    offset,
    seconds: (performance.now() - started) / 1000,
    jobs,
    node: process.version,
    sourceSha256: sha(bytes),
    ...fingerprints,
    summary,
    rows: results.sort((a, b) => a.id.localeCompare(b.id))
  };
  if (opts.output)
    await writeFile(opts.output, JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify(summary, null, 2));
}
