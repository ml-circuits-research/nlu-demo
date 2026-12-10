import assert from 'node:assert/strict';
import test from 'node:test';
import {exactMatch,factualReceiptAnswer} from './scoring.mjs';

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
