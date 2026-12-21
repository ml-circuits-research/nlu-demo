import assert from 'node:assert/strict';
import {mkdtemp, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import test from 'node:test';
import {gzipSync} from 'node:zlib';
import {auditTrainingOverlap, exactTrainingMatch, loadTrainingReference, normalizeQuestion} from './nq-reference.mjs';

test('question normalization preserves words, articles and internal punctuation', () => {
  assert.equal(normalizeQuestion('  Who\twas  Atlas ? '), 'who was atlas');
  assert.equal(normalizeQuestion('Who was an Atlas?'), 'who was an atlas');
  assert.equal(normalizeQuestion('What is a 3.5 rating?'), 'what is a 3.5 rating');
  assert.equal(normalizeQuestion('Why, now?'), 'why, now');
  assert.equal(normalizeQuestion('What is cafe\u0301?'), 'what is café');
});

test('the overlap audit separates complete development and benchmark sample counts', async t => {
  const folder = await mkdtemp(join(tmpdir(), 'nq-reference-'));
  t.after(() => rm(folder, {force: true, recursive: true}));
  const file = join(folder, 'train.jsonl.gz');
  const rows = [
    {question: 'What is the capital of France?', answer: ['Paris']},
    {question: 'What is the  capital of France?', answer: ['Paris']},
    {question: 'Who was first?', answer: ['Ada']},
  ];
  await writeFile(file, gzipSync(rows.map(row => JSON.stringify(row)).join('\n') + '\n'));
  const reference = await loadTrainingReference(file);
  assert.equal(exactTrainingMatch(reference, 'What is capital of France?'), false);
  const {population, sample, trainingNormalizedUniqueQuestions, trainingRows} = auditTrainingOverlap(
    reference,
    [{question: 'WHO was first'}, {question: 'What is capital of France?'}, {question: 'What is the capital of France?'}],
    [{question: 'What is capital of France?'}],
  );
  assert.deepEqual(population, {total: 3, exactTrainingRows: 2, noExactTrainingMatch: 1});
  assert.deepEqual(sample, {total: 1, exactTrainingRows: 0, noExactTrainingMatch: 1});
  assert.equal(trainingNormalizedUniqueQuestions, 2);
  assert.equal(trainingRows, 3);
});
