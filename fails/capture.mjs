// Capture observed outputs again after upgrading a reader. Each fixture starts
// with a fresh session and includes the full sequence needed to reproduce it.
import {writeFile, readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {createNodePipeline} from '../scripts/node-pipeline.mjs';
const cases = [
  {
    id: 'arithmetic-coordination',
    context: [],
    input: 'What is 12 plus 37?',
    expected: 'Preserve the addition relation and both ordered operands.'
  },
  {
    id: 'arithmetic-relation',
    context: [],
    input: 'What is 92 minus 13?',
    expected:
      'Preserve subtraction with 92 as the minuend and 13 as the subtrahend.'
  },
  {
    id: 'arithmetic-noun',
    context: [],
    input: 'What is 22 times 7?',
    expected:
      'Preserve multiplication of 22 by 7. The word times expresses the arithmetic operation.'
  },
  {
    id: 'operator-collision',
    context: [],
    input: 'What is 22 minus 7?',
    expected:
      'Distinguish this subtraction from multiplication with the same operands.'
  }
];
const manifestSha256 = createHash('sha256')
  .update(
    await readFile(new URL('../docs/build/manifest.mjs', import.meta.url))
  )
  .digest('hex');
const evidence = [];
for (const reader of ['brainvss', 'rvss']) {
  const resources = {readers: new Map()};
  for (const fixture of cases) {
    const session = createNodePipeline({resources}),
      stages = [];
    let answer;
    for (const [i, text] of [...fixture.context, fixture.input].entries()) {
      await session.handleTurn({id: i + 1, text, reader, spell: false}, (m) => {
        if (m.stage !== undefined) stages[m.stage] = m;
        if (m.answer) answer = m.answer;
      });
    }
    const action = JSON.parse(stages[3]?.detail ?? 'null');
    evidence.push({
      ...fixture,
      reader,
      syntax: stages[1]?.detail,
      observedSemanticGoal: stages[2]?.detail,
      outcome: Array.isArray(action)
        ? action.map(({skill, tool, status}) => ({skill, tool, status}))
        : action,
      answer
    });
    await session.close();
  }
  await resources.readers.get(reader).close();
}
const output = process.argv[2];
if (!output)
  throw Error('Pass an output JSON path to retain the original observations.');
await writeFile(
  output,
  JSON.stringify({manifestSha256, evidence}, null, 2) + '\n'
);
