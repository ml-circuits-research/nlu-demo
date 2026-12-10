import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import {normalizeQuestion} from '../classic/nq-reference.mjs';

export const hash = bytes => createHash('sha256').update(bytes).digest('hex');
export const trainPath = new URL('../../../goal-to-tool/skills/qa-retrieval/source/NQ-open.train.jsonl.gz',import.meta.url);
const readFixture = name => readFile(new URL('./fixtures/' + name, import.meta.url));

function parseCorpus(bytes, source) {
  if (hash(bytes) !== source.sha256) throw Error('Question source does not match the frozen digest');
  const rows = bytes.toString('utf8').trimEnd().split(/\r?\n/u).map(line => JSON.parse(line));
  if (rows.length !== source.rows) throw Error('Question source count does not match the frozen count');
  return rows;
}

export async function loadExperiment({train = trainPath, dev} = {}) {
  const frozen = JSON.parse(await readFixture('frozen.json'));
  const authoredBytes = await readFixture('authored.json');
  if (hash(authoredBytes) !== frozen.authoredSha256) throw Error('Authored fixture changed after freeze');
  const authored = JSON.parse(authoredBytes);
  const loaded = await readFile(train);
  const training = parseCorpus(loaded[0] === 0x1f && loaded[1] === 0x8b ? gunzipSync(loaded) : loaded, frozen.source.train);
  const developmentBytes = dev ? await readFile(dev) : await (async () => {
    const response = await fetch(frozen.source.dev.url);
    if (!response.ok) throw Error('NQ development data unavailable: ' + response.status);
    return Buffer.from(await response.arrayBuffer());
  })();
  const development = parseCorpus(developmentBytes, frozen.source.dev);
  const makeCases = (indices, source, set) => indices.map(i =>
    ({id: set + ':' + i, caseIndex: i, set, question: source[i].question, aliases: source[i].answer}));
  const calibration = makeCases(frozen.selections.calibration.indices, training, 'calibration');
  const diagnostic = makeCases(frozen.selections.diagnostic.indices, development, 'diagnostic');
  const known = new Set(training.map(row => normalizeQuestion(row.question)));
  return {frozen, authored, training, calibration, diagnostic, known};
}
