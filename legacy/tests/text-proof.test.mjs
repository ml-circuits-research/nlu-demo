import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import * as runtime from '../docs/build/agent/runtime.mjs';
import * as tools from '../docs/build/agent/tools.mjs';
import {startAgent} from '../docs/agent.mjs';
import {createLanguage} from '../docs/language.mjs';
import {compileTextProof,isTextProof} from '../docs/text-proof.mjs';

const fetchDefault=globalThis.fetch;
globalThis.fetch=async (input,options)=>String(input).startsWith('file:')
  ? new Response(await readFile(new URL(String(input)),{signal:options?.signal})) : fetchDefault(input,options);
const proofText=[
  'Premise: The vault is sealed.',
  'Rule: If the vault is sealed, then the alarm is armed.',
  'Rule: If the alarm is armed, then the alarm is active.',
  'Prove: The alarm is active.',
].join('\n');

test('the released formalizer and registered proof verifier prove typed premises through two rules',async()=>{
  const resources={readers:new Map()};
  const statements=[];
  const read=async text=>{
    statements.push(text);
    const language=await createLanguage('rvss',resources);
    try{return await language.read(text);}finally{await language.close();}
  };
  const compile=text=>compileTextProof(text,{read,runtime,tools});
  const execute=async result=>{
    assert.equal(result.status,'grounded');
    const agent=await startAgent(resources,{},()=>[],null,result.proof);
    try{return await agent.session.submitText(result.plan.requestText);}
    finally{await agent.store.close();}
  };
  try {
    assert.equal(isTextProof(proofText),true);
    assert.equal(isTextProof('Can you prove the alarm is active?'),false);
    const compiled=await compile(proofText);
    assert.equal(compiled.readings.length,3);
    assert.ok(compiled.readings.every(item=>item.goals[0].startsWith('@') && item.syntax[0].startsWith('@')));
    const verified=await execute(compiled);
    assert.equal(statements.length,3);
    assert.deepEqual(verified.result.calls.map(call=>call.handler),['intuition-relevance','proof.verify-workspace']);
    assert.equal(verified.observation.value.established,true);
    assert.deepEqual(verified.observation.value.proof.map(step=>step.id),['step_1','step_2','step_3']);

    const unknown=await execute(await compile(proofText.replace('Prove: The alarm is active.','Prove: The vault is open.')));
    assert.equal(unknown.observation.value.proofStatus,'unknown');
    assert.deepEqual(unknown.observation.value.proof,[]);
    const cycle=await execute(await compile([
      'Premise: The permit is valid.',
      'Rule: If the vault is sealed, then the alarm is armed.',
      'Rule: If the alarm is armed, then the vault is sealed.',
      'Conclusion: The alarm is armed.'
    ].join('\n')));
    assert.equal(cycle.observation.value.proofStatus,'unknown');
    assert.deepEqual(cycle.observation.value.proof,[]);

    const paragraph='The permit is approved. If the permit is approved, then the gate is open. Can you prove that the gate is open?';
    assert.equal(isTextProof(paragraph),true);
    const natural=await compile(paragraph);
    assert.equal(natural.readings[0].text,'Can you prove that the gate is open?');
    const gate=await execute(natural);
    assert.equal(gate.observation.value.proofStatus,'proved');
    assert.equal(gate.observation.value.proof.length,2);
    assert.equal(isTextProof('The permit is approved. Can you prove that the gate is open?'),false);
    assert.equal((await compile('The permit is approved or expired. If the permit is approved, then the gate is open. Can you prove that the gate is open?')).reason,'unreadable-premise');

    assert.equal((await compile(proofText.replace('is sealed.','is not sealed.'))).reason,'unreadable-premise');
    assert.equal((await compile(proofText.replace('then the alarm is armed.', 'or the alarm is armed.'))).reason,'invalid-rule');
    assert.equal((await compile(proofText+'\nProve: The vault is sealed.')).reason,'missing-or-multiple-conclusions');
  } finally {for(const reader of resources.readers.values()) await reader.close?.();}
});


test('two different assertions cannot share a semantic atom after a lossy formalization',async()=>{
  const compile=read=>compileTextProof('Premise: The vault is sealed.\nProve: The vault is barely sealed.',{read,runtime,tools});
  const collapsed=await compile(async()=>({goals:[{sop:'@g semantic-goal.info concept="seal" theme=$x\n@x semantic-goal.query concept="vault"'}],unread:[]}));
  assert.equal(collapsed.reason,'unreadable-conclusion');
});
