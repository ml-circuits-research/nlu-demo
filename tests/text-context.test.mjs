import assert from 'node:assert/strict';
import test from 'node:test';
import {createNodePipeline} from '../scripts/node-pipeline.mjs';

test('the same chat accepts quoted evidence, ordinary questions and a verified proof through text', async () => {
  const pipeline = createNodePipeline();
  async function send(text) {
    const events=[];
    await pipeline.handleTurn({id:1,text}, event=>events.push(event));
    return {events, reply:events.findLast(event=>event.answer)};
  }
  try {
    const {reply:passage,events} = await send('> Mira Bell was born in Geneva. She later moved to Paris.\n\nWhere was Mira Bell born?');
    assert.match(passage.answer,/Geneva/u);
    assert.ok(passage.sources.some(s=>s.sourceType==='user' && s.end>s.start));
    assert.ok(events.some(e=>e.summary==='Bound passage'));
    const followup = await send('Show me your source.');
    assert.match(followup.reply.answer,/Geneva/u);
    const arithmetic = await send('What is 8 plus 15?');
    assert.match(arithmetic.reply.answer,/23/u);
    const proof = await send('Premise: The vault is sealed.\nRule: If the vault is sealed, then the alarm is armed.\nProve: The alarm is armed.');
    assert.match(proof.reply.answer,/Verified.*alarm is armed/iu);
    assert.ok(proof.events.some(e=>e.stage===2 && e.detail.includes('semantic-goal.info')));
    const trace=JSON.parse(proof.events.findLast(e=>e.stage===3).detail);
    assert.deepEqual(trace[0].calls.map(c=>c.handler),['intuition-relevance','proof.verify-workspace']);
    const ordinary = await send('What is the capital of France?');
    assert.match(ordinary.reply.answer,/Paris/u);
    const malformed = await send('> List open questions.\nRename the project.');
    assert.equal(malformed.reply.error.code,'invalid-passage-submission');
    assert.deepEqual(malformed.reply.calls,[]);
  } finally {await pipeline.close();}
});
