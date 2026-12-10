import {deepStrictEqual, doesNotMatch, match} from 'node:assert/strict';
import {test} from 'node:test';
import {activityEvent, traceEvent} from '../docs/trace-view.mjs';

test('observed input, syntax and repaired goal events retain their own output', () => {
  const input = {stage: 0, summary: 'Spelling corrected', detail: 'What is 12 plus 37?'};
  const syntax = {stage: 1, summary: 'rVSS · 1 circuit', detail: '@x0 syntax.clause'};
  const repair = {stage: 2, summary: 'Recovered from a complete expression', detail: '@g1 semantic-goal.query'};
  deepStrictEqual([input, syntax, repair].map(traceEvent), [input, syntax, repair]);
});

test('tool events retain selected observations and omit planner assessments or extra data', () => {
  const event = traceEvent({stage: 3, summary: 'Tool completed', detail: JSON.stringify({
    request: '@g1 semantic-goal.task',
    proof: [{reasoning: 'unpublished assessment'}],
    previous: [{status: 'tool_stopped', stopped: {tool: 'lookup', summary: 'No source'}}],
    calls: [{handler: 'read', operation: 'read_1', reasoning: 'unpublished call note'}],
    observation: {
      tool: 'read', status: 'ok', summary: 'Recorded value',
      value: {answer: '49', reasoning: 'unpublished value note'}
    },
    attempts: [{concept: 'cognition-result', tool: 'focus', summary: 'Selected source region'}]
  })});
  for (const publicItem of ['@g1', 'No source', 'Selected source region', 'read_1', '49'])
    match(event.detail, new RegExp(publicItem));
  doesNotMatch(event.detail, /unpublished|reasoning|proof/u);
});

test('observable activity preserves lineage and source measurements', () => {
  const running = {key: 'a', kind: 'step', label: 'Read the request', state: 'started', startedMs: 0};
  deepStrictEqual(activityEvent({...running, elapsedMs: 80, reasoning: 'private'}), running);
  const tool = {key: 'b', parentKey: 'a', kind: 'tool', label: 'Check the result', tool: 'read',
    operation: 'read_1', method: 'lookup', state: 'finished', outcome: 'ok', startedMs: 5,
    elapsedMs: 17, detail: '{"result":{"answer":"14"}}'};
  deepStrictEqual(activityEvent(tool), tool);
  deepStrictEqual(activityEvent({...tool, key: 2, parentKey: 1}), {...tool, key: '2', parentKey: '1'});
  deepStrictEqual(activityEvent({...tool, dependsOn: [{key: 1, role: 'passages'}, {key: null}]}).dependsOn,
    [{key: '1', role: 'passages'}]);
  deepStrictEqual(activityEvent({...running, startedMs: Infinity}), null);
  deepStrictEqual(activityEvent({...running, state: 'done'}), null);
  deepStrictEqual(activityEvent({...tool, elapsedMs: -1}).elapsedMs, undefined);
  deepStrictEqual(traceEvent({stage: 2, summary: 'Projected', activityKey: 'a'}),
    {stage: 2, summary: 'Projected', activityKey: 'a'});
});
