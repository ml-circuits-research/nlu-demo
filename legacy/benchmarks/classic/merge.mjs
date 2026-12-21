// Merge disjoint ranges only when they cover an entire pinned source split.
import assert from 'node:assert/strict';
import {readFile, writeFile} from 'node:fs/promises';
import {parseArgs} from 'node:util';

const {values, positionals} = parseArgs({
  options: {output: {type: 'string'}},
  allowPositionals: true
});
if (!values.output || !positionals.length)
  throw Error(
    'Usage: node merge.mjs --output full.json range1.json range2.json ...'
  );
const reports = await Promise.all(
  positionals.map(async (path) => JSON.parse(await readFile(path, 'utf8')))
);
reports.sort((lhs, rhs) => lhs.offset - rhs.offset);
const first = reports[0];
const [suite] = Object.keys(first.groups);
const initial = first.groups[suite];
const cases = [];
const seen = new Set();
const summary = structuredClone(initial);
const totals = {correct: 0, total: 0, statuses: {}};
const blank = () => ({
  total: 0,
  correct: 0,
  receiptEligible: 0,
  receiptCorrect: 0
});
const split = {overlap: blank(), noExactTrainingMatch: blank()};
const receipts = {exact: 0, paraphrase: 0, unverified: 0};
let next = 0;
for (const report of reports) {
  assert.deepEqual(Object.keys(report.groups), [suite]);
  for (const field of ['reader', 'node', 'manifestSha256', 'pipelineSha256'])
    assert.equal(report[field], first[field], field);
  const group = report.groups[suite];
  for (const field of ['sourceSha256', 'population', 'url'])
    assert.equal(group[field], initial[field], field);
  assert.equal(
    report.offset,
    next,
    'Ranges must be contiguous and start at zero.'
  );
  assert.equal(group.total, report.cases.length);
  if (suite === 'nq') {
    assert.ok(
      group.exactTrainingOverlap,
      'NQ requires the preflight training overlap audit.'
    );
    for (const field of [
      'trainingRows',
      'trainingJsonlSha256',
      'trainingSha256'
    ])
      assert.equal(
        group.exactTrainingOverlap[field],
        initial.exactTrainingOverlap[field],
        field
      );
    assert.deepEqual(
      group.exactTrainingOverlap.population,
      initial.exactTrainingOverlap.population
    );
    for (const key of Object.keys(receipts))
      receipts[key] += group.retrievalReceipts[key];
  }
  for (const row of report.cases) {
    assert.equal(row.suite, suite);
    assert.ok(
      Number.isInteger(row.row) &&
        row.row >= 0 &&
        row.row < group.population &&
        !seen.has(row.row),
      'Incorrect or repeated source row.'
    );
    seen.add(row.row);
    cases.push(row);
    totals.total++;
    totals.correct += Number(row.correct);
    totals.statuses[row.status] = (totals.statuses[row.status] ?? 0) + 1;
    if (suite === 'nq') {
      assert.equal(typeof row.exactTrainingOverlap, 'boolean');
      const part = row.exactTrainingOverlap
        ? split.overlap
        : split.noExactTrainingMatch;
      part.total++;
      for (const field of ['correct', 'receiptEligible', 'receiptCorrect'])
        part[field] += Number(row[field]);
    }
  }
  next += group.total;
}
assert.equal(
  next,
  initial.population,
  'Pass ranges covering the complete source split.'
);
Object.assign(summary, totals);
if (suite === 'nq') {
  summary.byExactTrainingMatch = split;
  summary.exactTrainingOverlap.sample = {
    total: seen.size,
    exactTrainingRows: split.overlap.total,
    noExactTrainingMatch: split.noExactTrainingMatch.total
  };
  assert.deepEqual(
    summary.exactTrainingOverlap.sample,
    summary.exactTrainingOverlap.population
  );
  summary.receiptEligible =
    split.overlap.receiptEligible + split.noExactTrainingMatch.receiptEligible;
  summary.receiptCorrect =
    split.overlap.receiptCorrect + split.noExactTrainingMatch.receiptCorrect;
  summary.retrievalReceipts = receipts;
}
const {reader, node, manifestSha256, pipelineSha256} = first;
const ranges = reports.map(({offset, limit, jobs, wallSeconds}) => ({
  offset,
  limit,
  jobs,
  wallSeconds
}));
await writeFile(
  values.output,
  JSON.stringify(
    {
      reader,
      node,
      manifestSha256,
      pipelineSha256,
      ranges,
      groups: {[suite]: summary},
      cases
    },
    null,
    2
  ) + '\n'
);
console.log(
  suite,
  summary.correct + '/' + summary.total,
  'whole-answer matches'
);
