// Run from a workspace that contains sibling nlu-demo and soplang-nlu checkouts.
import {readFile} from 'node:fs/promises';
import {isDeepStrictEqual} from 'node:util';
import {createNodePipeline} from '../../scripts/node-pipeline.mjs';
import {createGoalSession} from '../../../soplang-nlu/lib/goal-session.mjs';
import {goalRules} from '../../../soplang-nlu/strategies/goal-rules/index.mjs';
import {checkForm, checkComplete} from '../../../soplang-nlu/lib/semantic-goal.mjs';

const report = JSON.parse(await readFile(new URL('../../fails/discourse-reference-and-scope.json', import.meta.url)));
const host = createNodePipeline(); // Install the demo's Node loader for packaged model assets.
const bundled = await import('../../docs/build/nlu/soplang-nlu.mjs');
let comparisons = 0;
try {
    for (const name of ['rvss', 'brainvss']) {
        const reader = await bundled.createReader({strategy: bundled[name], readings: 3});
        try {
            for (const example of [...report.cases, ...report.controls]) {
                const expected = example.observations[name];
                if (example.proposedSemanticGoal) {
                    const errors = [...checkForm(example.proposedSemanticGoal), ...checkComplete(example.proposedSemanticGoal)];
                    if (errors.length) throw Error(example.id + ' proposed circuit: ' + errors.join(', '));
                }
                for (const [version, api] of [['bundle', bundled], ['research', {createGoalSession, goalRules}]]) {
                    const actualSyntax = [];
                    const session = await api.createGoalSession({strategy: api.goalRules, reader: {async propose(text) {
                        const result = await reader.propose(text);
                        actualSyntax.at(-1).push({text, syntax: result.candidates?.[0]?.sop ?? null,
                            ...(result.error && {error: result.error})});
                        return result;
                    }}});
                    const actual = [];
                    try {
                        for (const message of [...example.context, {role: 'request', text: example.input}]) {
                            actualSyntax.push([]);
                            const {goals, error} = await session.send(message);
                            actual.push({goals: goals.map(goal => goal.sop), error});
                        }
                    } finally { await session.close(); }
                    const expectedSyntax = (version === 'research' && expected.researchSyntaxByTurn) || expected.syntaxByTurn;
                    const goals = version === 'bundle' || expected.researchMatchesBundle
                        ? expected.bundledGoalsByTurn : expected.researchGoalsByTurn;
                    if (!isDeepStrictEqual(actual, goals) || !isDeepStrictEqual(actualSyntax, expectedSyntax)) {
                        console.error(JSON.stringify({id: example.id, name, version, actual, actualSyntax}));
                        process.exitCode = 1;
                    }
                    comparisons++;
                }
            }
        } finally { await reader.close(); }
    }
} finally { await host.close(); }
console.log(comparisons + ' reader/session replays compared with the recorded observations');
