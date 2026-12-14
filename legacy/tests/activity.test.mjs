import test from 'node:test';
import assert from 'node:assert/strict';
import {instrumentTools, turnActivity} from '../docs/activity.mjs';

test('measures nested invocations, a rejected call and a real evidence handoff', async () => {
  const events = [];
  let ms = 100;
  const activity = turnActivity(7, event => events.push(event.activity), () => ms);
  const output = {status:'ok', value:{amount:42}};
  const tools = instrumentTools([
    {name:'lookup', run() { ms += 9; return output; }},
    {name:'verify', run() { ms += 4; return output; }},
    {name:'fail', run() { ms += 2; throw Error('read interrupted'); }}
  ], () => scope);
  let scope;
  await activity.measure('Check the request', 'submit', async execution => {
    scope = execution;
    await tools[0].run({}, {operationId:'op-1'});
    await tools[1].run({}, {operationId:'op-2', evidence:{retrieval:structuredClone(output.value)}});
    await assert.rejects(tools[2].run({}, {operationId:'op-3'}), /interrupted/);
  });
  const [root,lookup,,verify,,failed,failedEnd,done] = events;
  assert.deepEqual([root.state,done.state, done.elapsedMs], ['started','finished',15]);
  assert.equal(lookup.parentKey, root.key);
  assert.deepEqual(verify.dependsOn, [{role:'retrieval',key:lookup.key}]);
  assert.equal(verify.startedMs,9);
  assert.equal(failed.key,failedEnd.key);
  assert.equal(failedEnd.state,'failed');
  assert.equal(failedEnd.elapsedMs,2);
  assert.equal(events[2].operation, 'op-1');
  assert.equal(JSON.parse(events[2].detail).value.amount,42);
});

test('correlates native phases and excludes protected circuit details', async () => {
  const events=[];
  let now=0;
  const activity=turnActivity(1, event=>events.push(event.activity), ()=>now);
  await activity.measure('Execute','submit', scope=>{
    now=8;
    scope.recordNative({kind:'planned',tool:'lookup',operation:'op'}, {elapsedMs:5,planSop:'plan body'});
    now=23;
    scope.recordNative({kind:'observed',tool:'lookup',operation:'op'}, {observationSop:'private source'}, {hideDetail:true});
    scope.recordNative({kind:'execution_result',outcome:'blocked'}, {
      issues:[{category:'missing-grounded-input',role:'country_code'}]});
  });
  assert.equal(events[1].elapsedMs,5);
  assert.equal(JSON.parse(events[1].detail).planSop,'plan body');
  assert.equal(events[2].elapsedMs,15);
  assert.equal(events[2].detail,undefined);
  assert.equal(events[3].label,'Still need the country code.');
});
