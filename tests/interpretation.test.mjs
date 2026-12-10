import assert from 'node:assert/strict';
import test from 'node:test';
import {interpretTurn, readerOrder} from '../docs/interpretation.mjs';
import {createNodePipeline} from '../scripts/node-pipeline.mjs';

function harness(results) {
  const log = [];
  const language = {
    async preview(text, reader) {
      log.push(['preview', reader, text]);
      const result = results[reader + ':' + text];
      return {...result,
        select: async () => log.push(['select', reader, text]),
        close: async () => log.push(['close', reader, text])};
    }
  };
  return {log, language};
}
const complete = {goals: [{sop:'goal'}], unread:[]};
const missing = {goals: [], unread:[]};
const unread = {...complete, unread:['fragment']};
const project = async () => ({status:'grounded', plans:[{tool:'read'}]});

test('a projectable original request stops at the first reader', async () => {
  const {language, log} = harness({'rvss:original':complete});
  const result = await interpretTurn({text:'original', language, readers:readerOrder('auto',true),
    project, mode:'tolerant', correct:() => assert.fail('unexpected spelling pass')});
  assert.equal(result.interpretation.path,'semantic-goal');
  assert.deepEqual(log,[['preview','rvss','original'],['select','rvss','original']]);
});

test('the second reader sees exactly the original input and only the winner is committed', async () => {
  const {language, log} = harness({'rvss:raw':unread, 'brainvss:raw':complete});
  const result = await interpretTurn({text:'raw', language, readers:readerOrder('auto',true),
    project, mode:'tolerant', correct:() => assert.fail('unexpected rewrite')});
  assert.deepEqual(result.interpretation.attempts.map(a=>a.status),['incomplete-reading','grounded']);
  assert.deepEqual(log,[['preview','rvss','raw'],['preview','brainvss','raw'],
    ['select','brainvss','raw'],['close','rvss','raw']]);
});

test('a rewrite may run only once both unchanged attempts have failed', async () => {
  const {language, log} = harness({'rvss:raw':missing,'brainvss:raw':unread,'rvss:revised':complete});
  const result = await interpretTurn({text:'raw',language,readers:readerOrder('auto',true),
    project,mode:'tolerant',correct:async s=>{log.push(['correct',s]);return 'revised';}});
  assert.deepEqual(log.slice(0,4),[['preview','rvss','raw'],['preview','brainvss','raw'],
    ['correct','raw'],['preview','rvss','revised']]);
  assert.deepEqual(result.interpretation.attempts.map(a=>a.phase),['original','original','spelling']);
  assert.equal(result.interpretation.path,'recovery');
});

test('a spelling recovery retains the original validated circuit separately',async()=>{
  const {language}=harness({'rvss:raw':complete,'rvss:revised':{goals:[{sop:'recovery-goal'}],unread:[]}});
  const decision=await interpretTurn({text:'raw',language,readers:['rvss'],mode:'tolerant',
    project:reading=>reading.goals[0].sop==='goal'?{status:'unmatched'}:{status:'grounded',plans:[]},
    correct:async()=> 'revised'});
  assert.deepEqual(decision.originalReading,{reader:'rvss',goals:['goal'],incomplete:false});
  assert.equal(decision.reading.goals[0].sop,'recovery-goal');
});

test('strict mode releases unaccepted reads without committing conversation state', async () => {
  const {language, log} = harness({'rvss:raw':complete});
  const result = await interpretTurn({text:'raw',language,readers:readerOrder('auto',false),
    project:()=>({status:'unmatched',reason:'unsupported-semantic-goal'}),mode:'strict',
    correct:()=>assert.fail('unexpected spelling pass')});
  assert.equal(result.interpretation.reason,'unsupported-semantic-goal');
  assert.deepEqual(result.originalReading,{reader:'rvss',goals:['goal'],incomplete:false});
  assert.deepEqual(log,[['preview','rvss','raw'],['close','rvss','raw']]);
});

test('the real Node pipeline retries unread syntax and executes the successful semantic plan once', async () => {
  const resources = {readers:new Map([['rvss',{propose:async()=>({candidates:[]})}]])};
  const pipeline = createNodePipeline({resources});
  try {
    const events = [];
    await pipeline.handleTurn({text:'What is the capital of France?',spell:false}, e=>events.push(e));
    const reply = events.findLast(e=>e.answer);
    assert.match(reply.answer,/Paris/iu);
    assert.equal(reply.interpretation.path,'semantic-goal');
    assert.deepEqual(reply.interpretation.attempts.map(a=>a.reader),['rvss','brainvss']);
    assert.equal(events.filter(e=>e.stage===3).length,1);
  } finally { await pipeline.close(); }
});

test('a strict unresolved request is structured and opens no fallback reader', async () => {
  const resources = {readers:new Map([['rvss',{propose:async()=>({candidates:[]})}]])};
  const pipeline = createNodePipeline({resources, interpretationMode:'strict'});
  try {
    const events=[];
    await pipeline.handleTurn({text:'Unresolved request.',spell:true},e=>events.push(e));
    const reply=events.findLast(e=>e.answer);
    assert.equal(reply.interpretation.path,'unresolved');
    assert.ok(reply.error.code);
    assert.deepEqual(reply.calls,[]);
    assert.equal(resources.readers.has('brainvss'),false);
    assert.equal(resources.spellChecker,undefined);
  } finally {await pipeline.close();}
});
