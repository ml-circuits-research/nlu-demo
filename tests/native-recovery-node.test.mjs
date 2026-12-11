import assert from 'node:assert/strict';
import test from 'node:test';
import {createWorkspacePipeline} from '../scripts/node-pipeline.mjs';
import {field,result} from '../../goal-to-tool/tools/default/reasoning-common.mjs';
import {semanticTool} from '../../goal-to-tool/tools/default/semantic-tool.mjs';

const sourceGoal=category=>`@g semantic-goal.query concept="${category}" property=$event
@event semantic-goal.query concept="write" agent=$author
@author semantic-goal.query name="Inez" name="Rook"`;
const initial=sourceGoal('manual'), revised=sourceGoal('play');
const userText='Which plays did Inez Rook write?';

// Deterministic reader fixture. The preview/commit transaction and all
// compilation, planning, tool validation and presentation are live Node code.
function controlledReaders(readings,log){
  const names=['rvss','brainvss'];
  return {
    readers:new Map(names.map(name=>[name,{async propose(text){
      log.push([name,text]);
      return {candidates:[{sop:name}]};
    }}])),
    nlu:{async createGoalSession({reader}){
      return {
        async send(input){
          if(typeof input!=='string')return {goals:[]};
          const {candidates}=await reader.propose(input);
          return {goals:[{kind:'query',sop:readings[candidates[0].sop]}]};
        },
        async close(){},
      };
    }},
  };
}
const schema={criteria:'Record',subject:'Record',field:'string'};
const testsCatalog=({suffix,accepted,log,write,partial,forbid=false})=>{
  const identity={id:'record-for-author',source:'test-source'};
  const definitions=[];
  function provider(role,concept,inputs,out,operation,extras={}){
    return semanticTool({name:'records.'+role+'_'+suffix,kind:'read',family:'knowledge',cost:1,
      description:'Read the independently scoped test record.',nativeParameters:true,parameterOnly:true,continueOnMiss:true,inputFields:[],
      parameters:inputs.map(key=>field(key,schema[key])),
      outputs:[field(out,'Record')],observedFacts:[{
        concept,required:true,parameters:Object.fromEntries(inputs.map(key=>[key,key])),outputs:{[out]:out},
        fields:{...Object.fromEntries(inputs.map(key=>[key,schema[key]])),[out]:'Record'}
      }],...extras,async run(args){
        log.push([role,args.criteria?.criterion?.className??args.criteria?.selector]);
        const hit=operation(args);
        if(!hit)return result({},'There is no checked record.',{status:'not-found'});
        return result({[out]:hit.value},hit.summary,{epistemic:hit.epistemic??'observed',evidence:hit.citations,
          facts:[{concept,...args,[out]:hit.value}]});
      }});
  }
  const inScope=[ 'criteria','subject','field'];
  definitions.push(
    provider('identity','composed-query-identity',['criteria'],'identity',({criteria})=>
      criteria.selector==='Inez Rook'?{value:identity,citations:[],summary:'Matched the record identity.'}:null,{cost:0}),
    provider('nested','composed-described-identity',inScope,'identity',()=>null),
    provider('answer','verified-described-entity',inScope,'answer',({criteria,subject,field})=>{
      const title=accepted[criteria.criterion?.className];
      if(!title||subject.id!==identity.id||field!=='write')return null;
      const citations=[{id:suffix+'-note',url:'https://example.test/registry/'+suffix,title}];
      return {value:{values:[{label:title}],citations},citations,summary:'The ledger records '+title+'.'};
    }),
  );
  if(write)definitions.push(provider('writer','verified-described-entity',inScope,'answer',()=>assert.fail('A read hypothesis dispatched a writer.'),
    {kind:'write',cost:0}));
  if(partial)definitions.push(provider('candidate','composed-described-candidates',inScope,'candidates',args=>{
    if(args.criteria.criterion.className!=='manual')return null;
    const value={rows:[{label:'Unclassified notebook',identity:{id:'notebook'}}],truncated:false};
    return {value,citations:[{id:'notebook-source',url:'https://example.test/notebooks',title:'Notebook listing'}],
      summary:'Read candidates.',epistemic:'candidate'};
  }));
  // Candidate acquisition is a declared prerequisite. It produces a separate
  // effect while the original terminal read remains unresolved.
  const catalogExtensions=[];
  if(partial)catalogExtensions.push(`
@clues kb.pattern concept="composed-described-candidates" subject=?subject field=?field criteria=?criteria
@needs_clues tool.need tool=$tool_records_answer_${suffix} order=1 pattern=$clues`);
  if(forbid)catalogExtensions.push(`@prohibited policy.forbid tool=$tool_records_answer_${suffix}`);
  return {tools:definitions,catalogExtensions};
};
async function exchange({readings={rvss:initial,brainvss:revised},suffix='west',accepted,write=false,partial=false,
  forbid=false,mode='tolerant',nativeRecoveryLimits,signal}){
  const reads=[],invocations=[];
  const pipe=createWorkspacePipeline({resources:controlledReaders(readings,reads),interpretationMode:mode,
    nativeRecoveryLimits,loadCompositionalProvider:async()=>testsCatalog({suffix,accepted,log:invocations,write,partial,forbid})});
  try{
    const events=[];
    await pipe.handleTurn({id:1,text:userText,reader:'auto',spellingMode:'off',signal},event=>events.push(event));
    const reply=events.findLast(event=>event.answer);
    const traces=events.filter(event=>event.stage===3).flatMap(event=>[JSON.parse(event.detail)].flat())
      .flatMap(trace=>[...trace.priorNativeAttempts??[],trace]);
    return {reply,traces,reads,invocations};
  }finally{await pipe.close();}
}

test('a checked read miss does not prevent the alternate existing reading from solving',async()=>{
  for(const [suffix,title] of [['west','Hollow Anchor'],['east','Noon Signal']]){
    const {reply,traces,reads,invocations}=await exchange({suffix,accepted:{play:title}});
    assert.equal(reply.answer,'The ledger records '+title+'.');
    assert.equal(reply.interpretation.description.circuits[0],initial);
    assert.equal(reply.interpretation.recoveryDescription.circuits[0],revised);
    assert.equal(reply.interpretation.path,'recovery');
    assert.deepEqual(reads.map(row=>row[0]),['rvss','brainvss']);
    assert.deepEqual(invocations.filter(row=>row[0]==='answer'),[['answer','manual'],['answer','play']]);
    assert.equal(traces.filter(row=>row.status==='solved').length,1);
    assert.ok(traces.some(row=>row.disposition==='unsolved-native-attempt'&&row.originalSemanticGoal===initial));
  }
});

test('a verified primary root stops before another reader and reuses its checked result',async()=>{
  const {reply,reads,invocations}=await exchange({accepted:{manual:'Original ledger',play:'Unused alternate'},write:true});
  assert.equal(reply.answer,'The ledger records Original ledger.');
  assert.deepEqual(reads.map(row=>row[0]),['rvss']);
  assert.deepEqual(invocations.filter(row=>row[0]==='answer'),[['answer','manual']]);
  assert.ok(invocations.every(row=>row[0]!=='writer'));
});

test('strict, policy, shared budget and cancellation protect turn disposition',async()=>{
  const strict=await exchange({accepted:{play:'Alternate'},mode:'strict'});
  assert.deepEqual(strict.reads.map(row=>row[0]),['rvss']);
  assert.deepEqual(strict.invocations.filter(row=>row[0]==='answer'),[['answer','manual']]);
  const policy=await exchange({accepted:{play:'Alternate'},forbid:true});
  assert.deepEqual(policy.reads.map(row=>row[0]),['rvss']);
  assert.ok(!policy.invocations.some(row=>row[0]==='answer'));
  const bounded=await exchange({accepted:{play:'Alternate'},nativeRecoveryLimits:{maxSteps:5,maxCost:1,timeBudgetMs:12000}});
  assert.deepEqual(bounded.invocations.filter(row=>row[0]==='answer'),[['answer','manual']]);
  assert.ok(bounded.traces.some(row=>row.status==='budget'));
  const controller=new AbortController(); controller.abort();
  const cancelled=await exchange({accepted:{manual:'Unused'},signal:controller.signal});
  assert.deepEqual(cancelled.invocations,[]);
  assert.ok(cancelled.traces.some(row=>row.status==='cancelled'));
});

test('duplicate unresolved readings do not replay a read and retain an attributed partial',async()=>{
  const {reply,traces,invocations}=await exchange({readings:{rvss:initial,brainvss:initial},accepted:{},partial:true});
  assert.equal(invocations.filter(row=>row[0]==='candidate').length,1);
  assert.equal(invocations.filter(row=>row[0]==='answer').length,1);
  assert.ok(traces.some(row=>row.disposition==='unsolved-native-attempt'));
  assert.match(reply.answer,/Unclassified notebook/u);
  assert.equal(reply.status,'partial');
  assert.equal(reply.epistemic,'candidate');
  assert.deepEqual(reply.sources.map(row=>row.id),['notebook-source']);
});

test('the established read route can use a shared result schema despite an unrelated write producer',async()=>{
  for(const answer of ['vivid cobalt','muted ochre']){
    let writes=0,reads=0;
    const passage={id:'vessel-reference',title:'Blue Vessel',source:'Independent source',
      url:'https://example.test/catalog/blue-vessel',sourceRevision:'one',
      text:'Blue Vessel is a sculpture. The color of Blue Vessel is '+answer+'.'};
    const name='records.unrelated-write';
    const writer=semanticTool({name,kind:'write',family:'knowledge',
      inputFields:[field('message','string')],description:'A different requested operation with the ordinary result schema.',
      async run(){writes++;throw Error('Recovery invoked an unrelated writer');}});
    const source=semanticTool({name:'records.try-scoped-property',kind:'read',family:'knowledge',
      parameterOnly:true,nativeParameters:true,continueOnMiss:true,inputFields:[],
      description:'Independent typed property scope control.',
      parameters:[field('subject','Record'),field('field','string'),field('criteria','Record')],
      outputs:[field('answer','Record')],observedFacts:[{concept:'verified-composed-property',required:true,
        parameters:{subject:'subject',field:'field',criteria:'criteria'},outputs:{answer:'answer'},
        fields:{subject:'Record',field:'string',criteria:'Record',answer:'Record'}}],
      async run(){reads++;return result({},'The scoped registry has no verified field.',{status:'not-found'});}});
    const bind=semanticTool({name:'records.identify-scoped-object',kind:'read',family:'knowledge',
      parameterOnly:true,nativeParameters:true,continueOnMiss:true,inputFields:[],
      description:'Read the scope-bound registry identity.',
      parameters:[field('criteria','Record')],outputs:[field('identity','Record')],
      observedFacts:[{concept:'composed-query-identity',required:true,parameters:{criteria:'criteria'},outputs:{identity:'identity'},
        fields:{criteria:'Record',identity:'Record'}}],
      async run({criteria}){
        const identity={source:'scope fixture',id:'vessel'};
        return result({identity},'Registry identity established.',{epistemic:'observed',
          facts:[{concept:'composed-query-identity',criteria,identity}]});
      }});
    const relation=semanticTool({name:'records.try-linked-object',kind:'read',family:'knowledge',
      parameterOnly:true,nativeParameters:true,continueOnMiss:true,inputFields:[],
      description:'Read one linked fixture object.',
      parameters:[field('subject','Record'),field('field','string'),field('criteria','Record')],
      outputs:[field('identity','Record')],observedFacts:[{concept:'composed-relation-identity',required:true,
        parameters:{subject:'subject',field:'field',criteria:'criteria'},outputs:{identity:'identity'},
        fields:{subject:'Record',field:'string',criteria:'Record',identity:'Record'}}],
      async run(){return result({},'No linked object.',{status:'not-found'});}});
    const pipe=createWorkspacePipeline({resources:{readers:new Map(),
      passageSearch:{async search(){return {passages:[passage],complete:true};}},
      passageQA:{async answer(){
        const start=passage.text.indexOf(answer);
        return {status:'answered',answer,confidence:1,evidence:{passageId:passage.id,start,end:start+answer.length}};
      }}},
      loadCompositionalProvider:async()=>({tools:[writer,bind,relation,source]})});
    try {
      const events=[];
      await pipe.handleTurn({id:1,text:'What is the color of the sculpture Blue Vessel?',reader:'rvss',spellingMode:'off'},event=>events.push(event));
      const reply=events.findLast(event=>event.answer);
      assert.equal(writes,0);
      assert.equal(reads,1,JSON.stringify(reply));
      assert.ok(reply.answer.includes(answer),JSON.stringify(reply));
      assert.deepEqual(reply.sources.map(row=>row.id),[passage.id]);
      assert.ok(reply.sources[0].text.includes(answer));
      const trace=JSON.parse(events.findLast(event=>event.stage===3).detail);
      assert.ok(trace.priorNativeAttempts?.some(row=>row.calls.some(call=>call.tool===source.name)));
      assert.ok(trace.calls.some(call=>call.tool!==source.name));
    }finally{await pipe.close();}
  }
});
