import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import {startAgent} from '../docs/agent.mjs';
import * as runtime from '../docs/build/agent/runtime.mjs';
import * as tools from '../docs/build/agent/tools.mjs';
import * as knowledge from '../docs/build/agent/knowledge.mjs';

const fetchDefault=globalThis.fetch;
globalThis.fetch=async (request,options)=>{
  const href=String(request);
  if (!href.startsWith('file:')) return fetchDefault(request,options);
  return new Response(await readFile(new URL(href),{signal:options?.signal}));
};
const modules=Promise.resolve([runtime,tools,knowledge]);
const history={facts:[],questions:[]};
const complete=(...goals)=>({
  goals:goals.map(sop=>({sop})),unread:[],
  get syntax(){throw Error('The primary projection must not read syntax.');}
});
const list='@q semantic-goal.query concept="list" agent=assistant theme=$f\n'+
  '@f semantic-goal.query concept="fact" quantity=several';
const questions='@q semantic-goal.query concept="question" property="open"';
const capital='@q semantic-goal.query concept="capital" possessor="France"';
const supplied='@q semantic-goal.query concept="capital" theme=asked possessor="France"';

test('primary agent projection validates the entire reading and leaves execution to the session',async()=>{
  const agent=await startAgent({agentModules:modules},history,()=>[],null,null,undefined,true,'strict');
  try {
    const before=agent.session.history.length;
    const result=await agent.projectSemantic(complete(list,questions),{text:'List facts. List open questions.'});
    assert.equal(result.status,'grounded');
    assert.equal(result.plans.length,2);
    assert.ok(result.plans.every(plan=>plan.evidence.projection==='semantic'));
    assert.equal(agent.session.history.length,before);
    assert.equal((await agent.session.submitText(result.plans[0].requestText)).status,'solved');
    assert.equal((await agent.session.submitText(result.plans[1].requestText)).status,'solved');
    const factual=await agent.projectSemantic(complete(capital),{text:'What is the capital of France?'});
    assert.ok(factual.plans[0].reference);
    assert.equal(factual.plans[0].intent,'answer.source-question');
    const answer=await agent.session.submitText(factual.plans[0].requestText);
    assert.match(agent.referenceResult(answer).observation.summary,/Paris/iu);
    assert.equal((await agent.projectSemantic(complete(list,capital),{text:'List facts. What is the capital of France?'})).reason,
      'mixed-source-goals');
    const unknown=await agent.session.submitText('@task semantic-goal.task concept="not-a-capability" agent=assistant');
    assert.equal(unknown.status,'no_capability');
    assert.equal(unknown.question,undefined);
    for (const input of [
      {goals:complete(list).goals,unread:['extra']},
      complete(list,'@bad semantic-goal.task concept="unknown"'),
      complete(capital+' time="today" condition="weather"'),
    ]) {
      const rejected=await agent.projectSemantic(input,{text:'List facts.'});
      assert.equal(rejected.status,'unmatched');
      assert.equal(rejected.plans,undefined);
    }
    const unknownQuestion=await agent.projectSemantic(complete('@q semantic-goal.query quantity=1'),
      {text:'What is two plus three?'});
    assert.equal(unknownQuestion.reason,'unsupported-goal');
    const malformed=await agent.projectSemantic(complete('@q semantic-goal.query bogus=present'),{text:'What is France?'});
    assert.equal(malformed.reason,'invalid-semantic-goal');
    assert.ok(malformed.findings.length);
    assert.equal((await agent.projectSemantic(complete(capital),{text:"What isn't the capital of France?"})).status,'unmatched');
  } finally {await agent.store.close();}
});

test('an explicit reading source scopes every accepted passage plan and blocks mixed domains',async()=>{
  const source='The itinerary says that the capital of France is Paris.';
  const agent=await startAgent({agentModules:modules},history,()=>[],source);
  try {
    const result=await agent.projectSemantic(complete(supplied),{text:'What is the capital of France?'});
    assert.equal(result.status,'grounded');
    assert.match(result.plans[0].tool,/selected-passage|verify-passage-answer/u);
    assert.match(result.plans[0].evidence.sourceId,/:[a-f0-9]{64}$/u);
    assert.equal((await agent.projectSemantic(complete(list,capital),{text:'List facts and look up a capital.'})).status,'unmatched');
    assert.equal((await agent.projectSemantic(complete(list),{text:'List facts.'})).status,'unmatched');
    assert.equal((await agent.projectSemantic(complete('@q semantic-goal.query quantity=1'),{text:'What is the capital?'})).status,'unmatched');
  } finally {await agent.store.close();}
});

test('only a complete explicit self-report can produce a primary claim write',async()=>{
  const agent=await startAgent({agentModules:modules},history,()=>[]);
  const report='@q semantic-goal.profile concept="live" tense=present agent=user location="Paris"';
  try {
    const denied=await agent.projectSemantic(complete(report),{text:'Where do I live?'});
    assert.equal(denied.status,'unmatched');
    const grounded=await agent.projectSemantic(complete(report),{text:'I live in Paris.'});
    assert.equal(grounded.plans[0].tool,'claims.record');
    assert.equal(agent.session.history.length,0);
    const mixed=await agent.projectSemantic(complete(report,list),{text:'I live in Paris. List facts.'});
    assert.equal(mixed.status,'unmatched');
    assert.equal((await agent.session.submitText(grounded.plans[0].requestText)).status,'solved');
  } finally {await agent.store.close();}
});
