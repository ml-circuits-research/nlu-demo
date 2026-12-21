import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFile, writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {parseArgs} from 'node:util';
import {Worker, isMainThread, parentPort, workerData} from 'node:worker_threads';
import {equivalentTraceTool,normalizeWorkbenchTrace} from '../trace.mjs';
import {score} from './score.mjs';

const historicalRelease = '56b87f1864360bdb6e5adf5cac34cc4b322e556d';
const source = 'https://downloads.cs.stanford.edu/nlp/data/coqa/coqa-dev-v1.0.json';
const datasetSha256 = 'dfa367a9733ce53222918d0231d9b3bedc2b8ee831a2845f62dfc70701f2540a';
const panels = new Map([
  [0, {turns: 246, sampleSha256: 'a01f7b6112f472aab1aadffd86eda9e90f7f94dcb9f9c7a52d442e983df949dc'}],
  [16, {turns: 254, sampleSha256: 'd43feeeac722e86c66ce58bd0a0947451efcd2a2b30780e76fdf77ab6ac1d93e'}]
]);
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const order = row => sha('nlu-demo/coqa/conversation/v1/' + row.id);
const verifyTool = 'knowledge.verify-passage-answer';

function frozenSample(data, offset, panel) {
  const eligible = data.filter(row => row.story.length > 0 && row.story.length <= 10_000 &&
    row.questions.length > 0 && row.questions.every(turn => turn.input_text.length > 0 && turn.input_text.length <= 4_000));
  const selected = eligible.sort((a, b) => order(a).localeCompare(order(b))).slice(offset, offset + 16);
  if (eligible.length !== 500 || sha(selected.map(row => row.id).join('\n')) !== panel.sampleSha256 ||
      selected.reduce((total, row) => total + row.questions.length, 0) !== panel.turns) {
    throw Error('Frozen CoQA sample integrity check failed');
  }
  return selected;
}

function answerEvidence(answer, event, trace, story) {
  const final = Array.isArray(trace) ? trace.at(-1) : null;
  const observation = final?.observation;
  const id = 'user-passage:sha256:' + sha(story);
  const span = citation => citation?.id === id && citation.sourceType === 'user' && citation.text === story &&
    Number.isInteger(citation.start) && Number.isInteger(citation.end) &&
    citation.start >= 0 && citation.end <= story.length && citation.end > citation.start &&
    story.slice(citation.start, citation.end) === answer;
  const verified = final?.status === 'solved' && equivalentTraceTool(observation?.tool,verifyTool) && final.calls?.some(call=>call.handler===observation.tool) &&
    observation.complete === true && observation.epistemic === 'observed' &&
    observation.value?.answer === answer && observation.value?.citations?.some(span) && event?.sources?.some(span);
  return {verified: Boolean(verified), failed: Boolean(event?.failed), state: final?.status ?? 'no-tool-trace'};
}

async function runWorker() {
  globalThis.fetch = async () => { throw Error('Benchmark chat can only use local release assets'); };
  const {createNodePipeline} = await import(pathToFileURL(resolve(workerData.host, 'scripts/node-pipeline.mjs')));
  const resources = {readers: new Map()};
  try {
    for (const conversation of workerData.items) {
      const session = createNodePipeline({resources, readingText: conversation.story});
      try {
        for (const [index, text] of conversation.questions.entries()) {
          let event, trace;
          await session.handleTurn({id: index + 1, text, reader: 'brainvss', spell: true}, message => {
            if (message.stage === 3) trace = JSON.parse(message.detail);
            if (typeof message.answer === 'string') event = message;
          });
          const answer = event?.answer ?? '';
          const evidence = answerEvidence(answer, event, trace, conversation.story);
          parentPort.postMessage({sample: conversation.sample, turn: index + 1, answer, ...evidence,
            calls: normalizeWorkbenchTrace(trace).handlerIds});
        }
      } finally {
        await session.close();
      }
    }
  } finally {
    await resources.passageQA?.close();
    await resources.spellChecker?.close();
    await resources.factualStore?.close();
    for (const resource of resources.readers.values()) await resource.close?.();
  }
}

function references(row, turn) {
  return [row.answers, ...Object.values(row.additional_answers)].map(group => {
    const answer = group[turn - 1];
    if (answer?.turn_id !== turn || typeof answer.input_text !== 'string') throw Error('Invalid CoQA answer order');
    return answer.input_text;
  });
}

async function runParent() {
  const {values} = parseArgs({options: {
    host: {type: 'string'}, source: {type: 'string'}, output: {type: 'string'}, jobs: {type: 'string'}, offset: {type: 'string'},
    round: {type: 'string'}, revision: {type: 'string'}, predictions: {type: 'string'}
  }});
  if (!values.host) throw Error('Usage: node run.mjs --host <detached release checkout> [--source file] [--output file] [--jobs 8] [--offset 0|16]');
  const host = resolve(values.host);
  const offset = Number(values.offset ?? 0);
  let panel = panels.get(offset);
  const round = Number(values.round);
  if (values.round !== undefined) {
    if (values.offset !== undefined || !/^[0-9a-f]{40}$/u.test(values.revision ?? ''))
      throw Error('A rolling round requires its own pinned full host revision');
    const rounds = JSON.parse(await readFile(new URL('rounds.json', import.meta.url)));
    panel = rounds.rounds.find(entry => entry.round === round);
  }
  if (!panel) throw Error('Unknown evaluation panel');
  const release = values.round === undefined ? historicalRelease : values.revision;
  const jobs = Number(values.jobs ?? 8);
  if (!Number.isSafeInteger(jobs) || jobs < 1 || jobs > 16) throw Error('Invalid benchmark worker count');
  const git = args => execFileSync('git', ['-C', host, ...args], {encoding: 'utf8'}).trim();
  if (git(['rev-parse', 'HEAD']) !== release || git(['status', '--porcelain', '--', 'docs', 'scripts/node-pipeline.mjs'])) {
    throw Error('Expected a clean checkout of the pinned release');
  }
  const bytes = values.source ? await readFile(values.source) : await fetch(source).then(async response => {
    if (!response.ok) throw Error('CoQA download failed: ' + response.status);
    return Buffer.from(await response.arrayBuffer());
  });
  if (sha(bytes) !== datasetSha256) throw Error('Unexpected CoQA development checksum');
  const corpus = JSON.parse(bytes).data;
  const byId = new Map(corpus.map(row => [row.id, row]));
  const selected = panel.ids ? panel.ids.map(id => byId.get(id)) : frozenSample(corpus, offset, panel);
  if (panel.ids && (new Set(panel.ids).size !== selected.length || selected.some(row => !row) ||
      sha(selected.map(row => row.id).join('\n')) !== panel.sampleSha256 ||
      selected.reduce((sum,row) => sum + row.questions.length, 0) !== panel.turns))
    throw Error('Rolling panel integrity check failed');
  const predictions = [];
  const payload = selected.map((row, sample) => ({
    sample, story: row.story, questions: row.questions.map((turn, index) => {
      if (turn.turn_id !== index + 1) throw Error('Invalid CoQA question order');
      return turn.input_text;
    })
  }));
  const outcomes = new Map(), started = performance.now();
  await Promise.all(Array.from({length: jobs}, (_, j) => new Promise((ok, fail) => {
    const items = payload.filter((_, index) => index % jobs === j);
    const worker = new Worker(new URL(import.meta.url), {workerData: {host, items}});
    worker.on('message', output => {
      const row = selected[output.sample], key = output.sample + '/' + output.turn;
      if (!row?.questions[output.turn - 1] || outcomes.has(key)) {
        fail(Error('Unexpected or repeated CoQA turn'));
        return;
      }
      const gold = references(row, output.turn);
      const scored = score(output.answer, gold);
      if (values.predictions) predictions.push({conversation:row.id, turn:output.turn, answer:output.answer});
      outcomes.set(key, {turn: output.turn, ...scored, verified: output.verified, failed: output.failed, state: output.state,
        empty: !output.answer, calls:output.calls});
    });
    worker.once('error', fail);
    worker.once('exit', code => code === 0 ? ok() : fail(Error('CoQA worker exit ' + code)));
  })));
  if (outcomes.size !== panel.turns) throw Error('Incomplete CoQA sample');
  const turns = [...outcomes.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([, turn]) => turn);
  const aggregate = subset => {
    const count = subset.length;
    const mean = metric => subset.reduce((sum, row) => sum + row[metric], 0) * 100 / count;
    const verified = subset.filter(row => row.verified).length;
    const state = Object.create(null), calls = Object.create(null);
    for (const row of subset) {
      state[row.state] = (state[row.state] ?? 0) + 1;
      for (const tool of row.calls) calls[tool] = (calls[tool] ?? 0) + 1;
    }
    return {count, exactMatch: mean('em'), f1: mean('f1'), verified, failed: subset.filter(row => row.failed).length,
      empty: subset.filter(row => row.empty).length, state, calls};
  };
  const domains = {};
  for (const row of selected) domains[row.source] = (domains[row.source] ?? 0) + 1;
  const result = {release, node: process.version, jobs, offset, conversations: selected.length, domains,
    datasetSha256, sampleSha256: panel.sampleSha256,
    releaseManifestSha256: sha(await readFile(resolve(host, 'docs/build/manifest.mjs'))),
    elapsedSeconds: Math.round((performance.now() - started) / 100) / 10,
    first: aggregate(turns.filter(row => row.turn === 1)),
    subsequent: aggregate(turns.filter(row => row.turn > 1)), all: aggregate(turns)};
  if (panel.ids) { delete result.offset; result.round = round; }
  if (values.predictions) {
    predictions.sort((a,b) => a.conversation.localeCompare(b.conversation) || a.turn-b.turn);
    await writeFile(values.predictions, JSON.stringify({release, datasetSha256, sampleSha256:panel.sampleSha256, predictions}) + '\n');
  }
  const data = JSON.stringify(result, null, 2) + '\n';
  if (values.output) await writeFile(values.output, data);
  process.stdout.write(data);
}

if (isMainThread) await runParent();
else await runWorker();
