import assert from 'node:assert/strict';
import test from 'node:test';
import {exactMatch,factualReceiptAnswer,retrievedReceipt} from './scoring.mjs';
import {verifyRetrievedReceipt} from './nq-reference.mjs';

const name='knowledge.lookup-fact';
const answer='Capital of France is Paris. Source GeoNames.';
const evidence={id:'stored_1',source:'GeoNames',observedAt:null};
const trace=[{
  tool:name,status:'solved',calls:[{tool:name,handler:name}],
  observation:{
    tool:name,status:'ok',complete:true,epistemic:'observed',summary:answer,evidence:[evidence],
    value:{entity:'France',attribute:'capital',values:[{value:'Paris',...evidence}]}
  }
}];

test('receipt EM can credit an evidenced short answer within its correctly rendered response',()=>{
  assert.equal(exactMatch(answer,['Paris']),false);
  assert.equal(factualReceiptAnswer(trace,answer),'Paris');
  assert.equal(exactMatch(factualReceiptAnswer(trace,answer),['Paris']),true);
  assert.equal(exactMatch('The Paris.',['paris']),true);
});

test('incomplete, invented or invisible receipts cannot earn factual credit',()=>{
  for(const mutate of [
    row=>row.status='needs_input',
    row=>row.calls=[],
    row=>row.observation.complete=false,
    row=>row.observation.epistemic='hypothesis',
    row=>row.observation.evidence=[],
    row=>row.observation.summary='Paris',
    row=>row.observation.value.values[0].source='Unconfirmed source'
  ]){
    const candidate=structuredClone(trace);
    mutate(candidate[0]);
    assert.equal(factualReceiptAnswer(candidate,candidate[0].observation.summary),null);
  }
  assert.equal(factualReceiptAnswer(trace,'Paris'),null);
  assert.equal(factualReceiptAnswer([...trace,...trace],answer),null);
});

test('fact units and multiple values must match the gold as one complete payload',()=>{
  const candidate=structuredClone(trace);
  const observation=candidate[0].observation;
  observation.value.values=[{value:'12',unit:'km²',...evidence},{value:'13',unit:'km²',...evidence}];
  observation.summary='Area of France is 12 km², 13 km². Source GeoNames.';
  const extracted=factualReceiptAnswer(candidate,observation.summary);
  assert.equal(extracted,'12 km², 13 km²');
  assert.equal(exactMatch(extracted,['12 km²']),false);
  assert.equal(exactMatch(extracted,['12 km², 13 km²']),true);
});

const retrievalTool='knowledge.answer-question';
const retrievalSource='Natural Questions Open (train)';
const retrievalCitation='https://github.com/google-research-datasets/natural-questions/blob/' +
  'fb26a3073b1fe636c97302890a27b491d6530130/nq_open/NQ-open.train.jsonl#L1';
const sourceQuestion='How many sides does a dodecagon have?';
const retrievalAnswer='The training annotation lists “12”. Source Natural Questions Open (train).';
const receiptSource={recordId:'nq-open-train:1',source:retrievalSource,citation:retrievalCitation};
const retrievalTrace=[{
  status:'solved',tool:retrievalTool,calls:[{tool:retrievalTool,handler:retrievalTool}],
  observation:{
    tool:retrievalTool,status:'ok',complete:true,epistemic:'observed',
    value:{answer:'12',sourceQuestion,match:'paraphrase',...receiptSource},
    summary:retrievalAnswer,evidence:[receiptSource],input:{text:'How many sides are on a dodecagon?'}
  }
}];
const trainingReference={rows:[{question:sourceQuestion,answer:['twelve','12']}]};

test('a solved visible retrieval earns receipt credit with a canonical original alias',()=>{
  const receipt=retrievedReceipt(retrievalTrace,retrievalAnswer);
  assert.ok(receipt);
  assert.equal(exactMatch(retrievalAnswer,['12']),false);
  assert.equal(exactMatch(receipt.answer,['12']),true);
  assert.equal(verifyRetrievedReceipt(trainingReference,'How many sides are on a dodecagon?',receipt),true);
  assert.equal(verifyRetrievedReceipt(trainingReference,sourceQuestion,receipt),false);
  const exact={...receipt,match:'exact',inputText:sourceQuestion};
  assert.equal(verifyRetrievedReceipt(trainingReference,' How many sides does a dodecagon have ? ',exact),true);
  assert.equal(verifyRetrievedReceipt(trainingReference,'How many sides does a dodecagn have?',exact,sourceQuestion),true);
  assert.equal(verifyRetrievedReceipt(trainingReference,'How many sides does a triangle have?',exact),false);
});

test('a matching number from an unrelated, unsupported or unconfirmed answer is ineligible',()=>{
  assert.equal(retrievedReceipt(retrievalTrace,'A dozen is 12. Source Natural Questions Open (train).'),null);
  const fabricatedSummary=structuredClone(retrievalTrace);
  fabricatedSummary[0].observation.summary='A dozen is 12. Source Natural Questions Open (train).';
  assert.equal(retrievedReceipt(fabricatedSummary,fabricatedSummary[0].observation.summary),null);
  assert.equal(retrievedReceipt({status:'unmatched'},retrievalAnswer),null);
  assert.equal(retrievedReceipt([{...retrievalTrace[0],status:'needs_input'}],
    'Do you mean the alternative that lists 12?'),null);
  for(const mutate of [
    row=>row.observation.evidence=[],
    row=>row.observation.status='unsupported',
    row=>row.observation.epistemic='hypothesis',
    row=>row.calls=[{tool:retrievalTool,handler:'unrelated.tool'}]
  ]){
    const candidate=structuredClone(retrievalTrace);
    mutate(candidate[0]);
    assert.equal(retrievedReceipt(candidate,retrievalAnswer),null);
  }
});

test('a retrieval receipt must agree with the cited training record',()=>{
  const receipt=retrievedReceipt(retrievalTrace,retrievalAnswer);
  for(const edits of [
    {sourceQuestion:'How many eggs make a dozen?'},
    {answer:'13'},
    {recordId:'nq-open-train:2'},
    {citation:retrievalCitation.replace('#L1','#L2')}
  ]){
    assert.equal(verifyRetrievedReceipt(trainingReference,'How many sides are on a dodecagon?',{...receipt,...edits}),false);
  }
});
