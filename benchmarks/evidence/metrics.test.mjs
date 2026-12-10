import assert from 'node:assert/strict';
import test from 'node:test';
import {archiveOracle,indexAliasAvailability,indexQuestions} from './archive.mjs';
import {containsAlias,createAliasMatcher,exactSpan,outcomeSummary,scoreAuthored,verifiedPassageReceipt} from './metrics.mjs';

test('archive coverage excludes labels from ranking and exact duplicates from train calibration',()=>{
  const rows=[
    {question:'Who wrote the novel Red Moon?',answer:['Ada']},
    {question:'WHO wrote the novel Red Moon',answer:['Ada']},
    {question:'Who wrote the novel Blue Moon?',answer:['Bryn']},
  ];
  const rank=indexQuestions(rows.map(r=>r.question));
  const question=rows[0].question;
  assert.equal(rank(question)[0],0);
  assert.deepEqual(rank(question,{leaveExactOut:true}),[2]);
  assert.equal(archiveOracle(rank(question,{leaveExactOut:true}),rows,['Ada']),null);
  assert.equal(indexAliasAvailability(rows)(question,['Ada'],false),true);
  assert.equal(indexAliasAvailability(rows)(question,['Ada'],true),false);
  assert.equal(indexAliasAvailability(rows)(question,['Bryn'],true),true);
});

test('alias matching preserves word boundaries and finds overlapping aliases',()=>{
  assert.equal(containsAlias('The year was 19140.',['1914']),false);
  const match=createAliasMatcher([{id:'long',aliases:['New York']},{id:'short',aliases:['York']}]);
  assert.deepEqual([...match('Travelled to New York!')],['long','short']);
});

const c={
  id:'article:19',title:'Suez Canal',url:'https://simple.wikipedia.org/wiki/Suez_Canal',
  text:'It opened in 1869. Another event occurred in 1869.',
  start:13,end:17,
};

test('scoped answer checks require the cited sentence and reject an unrelated or unverified number',()=>{
  const expected={expect:'answer',aliases:['1869'],titles:['Suez Canal'],evidence:[['opened']]};
  assert.equal(exactSpan('1869',c),true);
  const good={status:'answered',receipt:{answer:'1869',citation:c}};
  assert.equal(scoreAuthored(expected,good).correct,true);
  const wrongSentence={...good,receipt:{...good.receipt,citation:{...c,start:c.text.lastIndexOf('1869'),end:c.text.lastIndexOf('1869')+4}}};
  assert.equal(scoreAuthored(expected,wrongSentence).correct,false);
  const wrongEntity={...good,receipt:{...good.receipt,citation:{...c,title:'Panama Canal'}}};
  assert.equal(scoreAuthored(expected,wrongEntity).correct,false);
  assert.equal(scoreAuthored(expected,{status:'answered',answer:'1869'}).correct,false);
  assert.equal(scoreAuthored({...expected,expect:'contradicted'},good).correct,false);
  assert.equal(scoreAuthored({...expected,expect:'contradicted'},{...good,receipt:{...good.receipt,verdict:'contradicted'}}).correct,true);
});

test('abstentions, wrong emissions and failures have distinct denominators',()=>{
  const cases=['abstained','unmatched','needs_input','error','solved'].map(status=>scoreAuthored({expect:'abstain'},{status}));
  assert.deepEqual(outcomeSummary(cases),{total:5,correct:3,emitted:1,wrongEmissions:1,accuracy:0.6,correctAbstentions:3,verified:0,precision:0});
});

test('receipt verification checks the exact displayed span, evidence and actual call order',()=>{
  const tool='knowledge.verify-passage-answer';
  const calls=['knowledge.search-passages','knowledge.extract-passage-answer',tool].map(handler=>({handler}));
  const sourceObservations=[
    {tool:calls[0].handler,status:'ok',value:{passages:[c]}},
    {tool:calls[1].handler,status:'ok',value:{answer:'1869',passageId:c.id,start:c.start,end:c.end}},
  ];
  const trace=[{tool,status:'solved',calls,sourceObservations,observation:{
    tool,status:'ok',complete:true,epistemic:'observed',value:{answer:'1869',citations:[c]},evidence:[c],
  }}];
  assert.equal(verifiedPassageReceipt(trace,'1869',[c]).answer,'1869');
  assert.equal(verifiedPassageReceipt(trace,'1869',[]),null);
  assert.equal(verifiedPassageReceipt([{...trace[0],sourceObservations:[]}],'1869'),null);
  assert.equal(verifiedPassageReceipt([{...trace[0],sourceObservations:[
    sourceObservations[0], {...sourceObservations[1],value:{...sourceObservations[1].value,start:0}},
  ]}],'1869'),null);
  assert.equal(verifiedPassageReceipt(trace,'Other unrelated events in 1869'),null);
  assert.equal(verifiedPassageReceipt([{...trace[0],status:'needs_input'}],'1869'),null);
  assert.equal(verifiedPassageReceipt([{...trace[0],calls:[calls[1],calls[0],calls[2]]}],'1869'),null);
  assert.equal(verifiedPassageReceipt([{...trace[0],observation:{...trace[0].observation,evidence:[]}}],'1869'),null);
});
