import assert from 'node:assert/strict';
import test from 'node:test';
import {normalizeWorkbenchTrace} from './trace.mjs';
import {factualReceiptAnswer} from './classic/scoring.mjs';
import {verifiedPassageReceipt} from './evidence/metrics.mjs';

const miss = 'knowledge.intent.lookup-fact';
const verify = 'knowledge.intent.verify-passage-answer';
const search = 'knowledge.search-passages';
const extract = 'knowledge.extract-passage-answer';
const input = {sop:'@g semantic-goal.query concept="opening" possessor="Canal"'};
const datum = value => ({$data:value});
const call = (tool,index,extra={}) => ({tool,handler:tool,operation:'op_'+index,args:{input,...extra}});
const base = (tool,value,summary,evidence=[]) => ({tool,input,value,summary,evidence,
  status:'ok',complete:true,usable:true,epistemic:'observed'});
const attempt = ({input,value,evidence,...rest}) => ({...rest,concept:'cognition-result',polarity:'positive',
  input:datum(input),value:datum(value),evidence:datum(evidence)});
const request = '@task semantic-goal.task concept="answer.source-question"';

test('verified native factual alias earns the same answer credit and keeps its actual identity',()=>{
  const source={id:'row',source:'original',observedAt:null};
  const summary='Capital of France is Paris. Source original.';
  const observation=base(miss,{entity:'France',values:[{value:'Paris',...source}]},summary,[source]);
  const trace={request,status:'solved',calls:[call(miss,1)],attempts:[attempt(observation)],observation};
  assert.deepEqual(normalizeWorkbenchTrace(trace).handlerIds,[miss]);
  assert.equal(factualReceiptAnswer(trace,summary),'Paris');
  for (const mutate of [
    x=>delete x.attempts,
    x=>x.calls[0].operation=undefined,
    x=>x.calls[0].args.input={sop:'@other'},
    x=>x.attempts[0].status='not-found',
    x=>x.observation.value.values[0].value='Rome',
    x=>x.observation.tool='knowledge.lookup-fact',
  ]){
    const changed=structuredClone(trace);
    mutate(changed);
    assert.equal(factualReceiptAnswer(changed,summary),null);
  }
});

test('native span credit requires the actual verified invocation and its two matched source observations',()=>{
  const citation={id:'source-1',title:'Canal',url:'https://example.org/canal',
    text:'It opened in 1869.',start:13,end:17};
  const retrieval={passages:[citation]};
  const proposal={answer:'1869',passageId:citation.id,start:citation.start,end:citation.end};
  const observation=base(verify,{answer:'1869',citations:[citation]},'1869',[citation]);
  const trace={request,status:'solved',calls:[call(search,1),call(extract,2),
      call(verify,3,{evidence_retrieval:retrieval,evidence_proposal:proposal})],observation,
    attempts:[attempt(base(search,retrieval,'Found a candidate.')),attempt(base(extract,proposal,'Proposed a span.')),attempt(observation)]};
  assert.equal(verifiedPassageReceipt(trace,'1869',[citation])?.answer,'1869');
  assert.deepEqual(normalizeWorkbenchTrace(trace).handlerIds,[search,extract,verify]);
  for (const mutate of [
    x=>x.calls.splice(1,1),
    x=>x.calls.reverse(),
    x=>x.attempts[0].input=datum({sop:'different'}),
    x=>x.attempts[1].complete=false,
    x=>x.calls[2].args.evidence_retrieval={passages:[]},
    x=>x.calls[2].args.evidence_proposal={...proposal,start:0},
    x=>x.attempts[2].value=datum({answer:'1869',citations:[]}),
  ]){
    const changed=structuredClone(trace);
    mutate(changed);
    assert.equal(verifiedPassageReceipt(changed,'1869',[citation]),null);
  }
  assert.equal(verifiedPassageReceipt(trace,'1879',[citation]),null);
  assert.equal(verifiedPassageReceipt(trace,'1869',[]),null);
});

test('native failures retain their calls without furnishing a positive receipt',()=>{
  const stopped={...base(miss,{reason:'unknown'},'No value.'),status:'not-found',complete:false,usable:false};
  const trace={request,status:'tool_stopped',calls:[call(miss,1)],attempts:[attempt(stopped)],stopped};
  const read=normalizeWorkbenchTrace(trace);
  assert.equal(read.final.stopped.status,'not-found');
  assert.equal(read.final.observation,null);
  assert.deepEqual(read.handlerIds,[miss]);
  assert.deepEqual(normalizeWorkbenchTrace({status:'needs_input',previous:[trace]}).handlerIds,[miss]);
  const invalid={...trace,attempts:[]};
  assert.equal(normalizeWorkbenchTrace(invalid).final.stopped,null);
  assert.deepEqual(normalizeWorkbenchTrace(invalid).handlerIds,[miss]);
});
