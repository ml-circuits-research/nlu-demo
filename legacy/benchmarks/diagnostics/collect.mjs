// Extract review candidates from a Node dialogue benchmark and its frozen fixtures.
import {readFile, writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {resolve, sep} from 'node:path';
import {fileURLToPath} from 'node:url';

const [reportPath, outputPath, ...fixtures] = process.argv.slice(2);
if (!fixtures.length || !outputPath)
  throw Error(
    'Usage: node benchmarks/diagnostics/collect.mjs REPORT OUTPUT FIXTURE [FIXTURE...]'
  );
const confirmedDirectory = fileURLToPath(new URL('../../fails', import.meta.url));
const destination = resolve(outputPath);
if (
  destination === confirmedDirectory ||
  destination.startsWith(confirmedDirectory + sep)
)
  throw Error('Use a diagnostics location for unclassified benchmark misses.');

const report = JSON.parse(await readFile(reportPath, 'utf8'));
const source = (
  await Promise.all(
    fixtures.map(async (path) => JSON.parse(await readFile(path, 'utf8')))
  )
).flat();
const byId = new Map(source.map((scenario) => [scenario.id, scenario]));
const candidates = [];
for (const outcome of report.results) {
  if (outcome.pass) continue;
  const scenario = byId.get(outcome.scenario);
  if (!scenario) throw Error('Missing scenario ' + outcome.scenario);
  const rows = report.records.filter(
    (row) => row.scenario === scenario.id && row.reader === outcome.reader
  );
  const row = rows.find((row) => row.turn === outcome.turn - 1);
  if (!row) throw Error('Missing turn ' + outcome.turn);
  const {text, expected} = scenario.turns[row.turn];
  candidates.push({
    classification: 'unclassified',
    id: scenario.id + '/' + outcome.turn,
    reader: outcome.reader,
    domain: outcome.domain,
    initialHistory: scenario.history ?? [],
    workspace: scenario.workspace ?? 'sample',
    context: scenario.turns
      .slice(0, row.turn)
      .map((turn, i) => ({
        text: turn.text,
        reply: rows.find((r) => r.turn === i)?.answer
      })),
    input: text,
    expected,
    syntax: row.stages[1]?.detail ?? null,
    observedSemanticGoal: row.stages[2]?.detail ?? null,
    grounding: row.stages[3]?.summary ?? null,
    observed: outcome.observed,
    calls: outcome.handlers,
    reply: row.answer
  });
}
await writeFile(
  outputPath,
  JSON.stringify(
    {
      pipelineSha256: report.pipelineSha256,
      revisions: Object.fromEntries(
        Object.entries(report.build).map(([name, pack]) => [
          name,
          pack.revision
        ])
      ),
      fixtureSha256: await Promise.all(
        fixtures.map(async (path) =>
          createHash('sha256')
            .update(await readFile(path))
            .digest('hex')
        )
      ),
      review:
        'Unclassified benchmark misses. Compare intended meaning, syntax, semantic goal, and execution before assigning a cause.',
      candidates
    },
    null,
    2
  ) + '\n'
);
