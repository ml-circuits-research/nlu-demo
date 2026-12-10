import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';

export const normalizeQuestion = value => typeof value === 'string'
  ? value.normalize('NFC').trim().replace(/\s+/gu, ' ').replace(/\s*\?$/u, '').toLowerCase()
  : '';

const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');

export async function loadTrainingReference(path) {
  const bytes = await readFile(path);
  const jsonl = bytes[0] === 0x1f && bytes[1] === 0x8b ? gunzipSync(bytes) : bytes;
  const rows = jsonl.toString('utf8').trim().split(/\r?\n/u).map(line => JSON.parse(line));
  const questions = new Set();
  for (const row of rows) {
    if (!normalizeQuestion(row?.question) || !Array.isArray(row.answer) ||
        row.answer.some(alias => typeof alias !== 'string') || !row.answer.some(alias => alias.trim())) {
      throw Error('Invalid NQ-Open training reference row');
    }
    questions.add(normalizeQuestion(row.question));
  }
  return {rows, questions, sha256: sha256(bytes), jsonlSha256: sha256(jsonl)};
}

export function exactTrainingMatch(reference, question) {
  const normalized = normalizeQuestion(question);
  return Boolean(normalized && reference.questions.has(normalized));
}

function measure(reference, rows) {
  const exactTrainingRows = rows.filter(row => exactTrainingMatch(reference, row.question)).length;
  return {total: rows.length, exactTrainingRows, noExactTrainingMatch: rows.length - exactTrainingRows};
}

export function auditTrainingOverlap(reference, developmentRows, sampleRows) {
  return {
    trainingRows: reference.rows.length,
    trainingNormalizedUniqueQuestions: reference.questions.size,
    trainingSha256: reference.sha256,
    trainingJsonlSha256: reference.jsonlSha256,
    population: measure(reference, developmentRows),
    sample: measure(reference, sampleRows),
  };
}

const TRAINING_CITATION = 'https://github.com/google-research-datasets/natural-questions/blob/' +
  'fb26a3073b1fe636c97302890a27b491d6530130/nq_open/NQ-open.train.jsonl#L';

export function verifyRetrievedReceipt(reference, prompt, receipt, cleanText = prompt) {
  if (!receipt) return false;
  const question = normalizeQuestion(receipt.inputText);
  if (!question || ![prompt, cleanText].some(text => normalizeQuestion(text) === question)) return false;
  const match = /^nq-open-train:([1-9]\d*)$/u.exec(receipt.recordId);
  if (!match) return false;
  const line = Number(match[1]);
  const row = reference.rows[line - 1];
  return Boolean(row && receipt.citation === TRAINING_CITATION + line &&
    receipt.sourceQuestion === row.question && row.answer.includes(receipt.answer) &&
    (question === normalizeQuestion(row.question) ? receipt.match === 'exact' : receipt.match === 'paraphrase'));
}
