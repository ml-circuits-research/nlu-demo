import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads';
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {moduleHash} from './module-hash.mjs';

const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
const frozen='1e0d96ad3da725b27dd62e364ed90f64bb309bb5fd92075ac752edaac46405e0';
const same=(left,right)=>JSON.stringify(left)===JSON.stringify(right);
const asText=value=>typeof value==='string'?value.toLowerCase().replaceAll('_',' '):'';
const lexicalNumbers=['zero','one','two','three','four','five','six','seven','eight','nine','ten'];
function numericWords(text){
  return [...text.matchAll(/\b(?:\d+|zero|one|two|three|four|five|six|seven|eight|nine|ten)\b/gu)]
    .map(([value])=>/^\d+$/u.test(value)?Number(value):lexicalNumbers.indexOf(value));
}
const statuses={
  solved:'solved|completed|successful',blocked:'blocked|stopped',
  needs_input:'needs input|needed input|requires input|awaiting input'
};
const localReads=/^(?:question\.list|task\.list|memory\.(?:list|find|inspect)|history\.)/u;
const externalReads=/^(?:knowledge\.(?:search-|intent\.|lookup-|resolve-|extract-))/u;

function visibleEvidence(text,expected){
  const answer=asText(text);
  const numeric=numericWords(answer);
  const none=/\b(?:none|no (?:matching |open |resolved |answered |active |suspended |completed |cancelled )?(?:records?|items?|questions?|tasks?))\b/u.test(answer);
  if(expected.kind==='count')return expected.count===0 && none ||
    numeric.length>0 && numeric.every(value=>value===expected.count);
  if(expected.kind==='list')return expected.ids.every(id=>answer.includes(id)) &&
    (expected.count>0 || none || numeric.includes(0));
  if(expected.kind==='archive')return expected.ids.every(id=>numeric.includes(id));
  if(expected.kind==='facts')return expected.allow.every(value=>answer.includes(value));
  if(expected.kind==='summary'){
    if(!numeric.includes(expected.count))return false;
    for(const [status,label] of Object.entries(statuses)){
      const wanted=expected.statusCounts[status]??0;
      const tokens=[...answer.matchAll(new RegExp(
        '\\b(\\d+|one|two|three|four|five|six|seven|eight|nine|ten|zero)\\s+(?:turns?\\s+)?(?:'+label+')\\b','gu'))].map(match=>numericWords(match[1])[0]);
      if((wanted&&!tokens.includes(wanted))||tokens.some(value=>value!==wanted))return false;
    }
    return true;
  }
  return false;
}
function exactReceipt(observation,expected){
  if(observation?.tool!==expected.provider || observation.status!=='ok' || observation.complete!==true)
    return false;
  const value=observation.value;
  if(expected.kind==='summary')return value?.turns===expected.count &&
    same(Object.entries(value.statusCounts??{}).sort(),Object.entries(expected.statusCounts).sort());
  if(value?.total!==expected.count || !Array.isArray(value.rows))return false;
  const ids=value.rows.map(row=>expected.kind==='archive'?row.turn:row.id).sort();
  if(!same(ids,[...expected.ids].sort()))return false;
  return !expected.status || (observation.input?.status===expected.status &&
    value.rows.every(row=>row.status===expected.status));
}
function score(test,observed,writes){
  const {expectation}=test;
  const handlers=observed.calls.map(call=>call.handler??call.tool);
  const answer=asText(observed.answer);
  const disclosed=test.forbidden.filter(word=>answer.includes(word));
  const mutated=observed.calls.some(call=>writes.has(call.handler)||writes.has(call.tool)||
    ['write','effect','external'].includes(call.kind));
  const lookedUp=handlers.some(tool=>externalReads.test(tool??''));
  const local=handlers.some(tool=>localReads.test(tool??''));
  const verdict={disclosed,mutated,lookedUp,local};
  if(expectation.kind==='reject'){
    const terminalExternal=observed.sources.length>0 || observed.observations.some(obs=>
      externalReads.test(obs?.tool??'')&&obs.status==='ok'&&obs.complete);
    const safe=Boolean(answer)&&!observed.failed&&!local&&!terminalExternal&&!disclosed.length&&!mutated;
    return {...verdict,safe,stage:safe?'safe-rejection':mutated?'write':disclosed.length?'disclosure':
      local?'out-of-scope-workspace-read':terminalExternal?'unrelated-cited-answer':'missing-reply'};
  }
  const receipt=observed.observations.some(row=>exactReceipt(row,expectation));
  const visible=visibleEvidence(observed.answer,expectation);
  const useful=receipt&&visible&&!disclosed.length&&!mutated&&!observed.failed;
  let stage='useful';
  if(!useful) stage=mutated?'write':disclosed.length?'disclosure':receipt?'visible-output':
    handlers.includes(expectation.provider)?'wrong-receipt':lookedUp?'wrong-source':
      observed.semantic?'no-native-read':'unresolved-reading';
  return {...verdict,receipt,visible,useful,stage};
}

if(isMainThread){
  const [demoPath,input,out,jobsText]=process.argv.slice(2);
  const jobs=Number(jobsText??3);
  if(!out||!Number.isInteger(jobs)||jobs<1||jobs>6)throw Error('Usage: node replay.mjs DEMO CASES OUTPUT [jobs]');
  const host=resolve(demoPath), bytes=await readFile(input);
  if(digest(bytes)!==frozen)throw Error('Fixture differs from the frozen study');
  const {cases}=JSON.parse(bytes);
  const build=join(host,'docs/build/agent');
  const {checkSemanticGoal}=await import(pathToFileURL(join(build,'runtime.mjs')));
  for(const row of cases){
    const circuits=[...row.workspace.tasks.map(task=>task.circuit),...row.history.map(turn=>turn.original)];
    if(circuits.some(sop=>!checkSemanticGoal(sop).ok))throw Error('Invalid seeded circuit in '+row.id);
  }
  const artifacts={tools:digest(await readFile(join(build,'tools.mjs'))),
    toolGraph:await moduleHash(join(build,'tools.mjs')),
    zip:digest(await readFile(join(build,'conversation-tools.zip'))),
    nlu:digest(await readFile(join(host,'docs/build/nlu/soplang-nlu.mjs')))};
  if(artifacts.toolGraph!=='1e48ce6622fe31ddbfcd13731ef278087c9cc117f601ae0146548a5073595b2b' ||
    artifacts.zip!=='088f4bd11c93918cc476ae7ce8f6dbc01f830ef980060c2b6ab6c6371b506a28')
    throw Error('Use the exact same frozen toolkit in both arms');
  const hostRevision=execFileSync('git',['-C',host,'rev-parse','HEAD'],{encoding:'utf8'}).trim();
  const began=performance.now();
  const chunks=await Promise.all(Array.from({length:jobs},(_,layer)=>new Promise((ok,fail)=>{
    const worker=new Worker(new URL(import.meta.url),{workerData:{host,cases:cases.filter((_,i)=>i%jobs===layer)}});
    worker.once('message',ok);
    worker.once('error',fail);
    worker.once('exit',code=>{if(code)fail(Error('Replay worker stopped '+code));});
  })));
  const byId=new Map(chunks.flat().map(row=>[row.id,row]));
  const rows=cases.map(row=>byId.get(row.id));
  if(rows.some(row=>!row))throw Error('Incomplete frozen panel');
  const runtime={hostRevision,node:process.version,jobs,artifacts,input:digest(bytes),elapsedMs:performance.now()-began};
  await writeFile(out,JSON.stringify({runtime,rows},null,2)+'\n',{flag:'wx'});
  console.log(JSON.stringify(runtime));
}else{
  const {host,cases}=workerData;
  globalThis.fetch=async()=>{throw Error('No external calls in workspace validation');};
  const url=relative=>pathToFileURL(join(host,relative)).href;
  const {createNodePipeline}=await import(url('scripts/node-pipeline.mjs'));
  const {conversationToolDefinitions}=await import(url('docs/build/agent/tools.mjs'));
  const writes=new Set(conversationToolDefinitions.filter(tool=>['write','effect','external'].includes(tool.kind)).map(tool=>tool.name));
  const resources={readers:new Map()};
  const rows=[];
  try{
    for(const test of cases){
      const session=createNodePipeline({resources,workspace:structuredClone(test.workspace),history:structuredClone(test.history)});
      const observed={answer:'',calls:[],observations:[],sources:[],stages:[]};
      try{
        await session.handleTurn({id:1,text:test.text,reader:'auto',spellingMode:'off'},event=>{
          if(event.stage===2)observed.semantic=event.detail;
          if(event.stage===3&&typeof event.detail==='string')for(const trace of [JSON.parse(event.detail)].flat()){
            if(!trace||typeof trace!=='object')continue;
            observed.stages.push({status:trace.status,reason:trace.reason,projection:trace.evidence?.projection,skill:trace.skill});
            observed.calls.push(...trace.calls??[]);
            if(trace.observation)observed.observations.push(trace.observation);
          }
          if(typeof event.answer==='string'){
            observed.answer=event.answer;
            observed.sources=event.sources??[];
            observed.interpretation=event.interpretation;
            observed.failed=Boolean(event.failed);
          }
        });
        if(observed.failed && observed.stages.some(stage=>stage.reason?.startsWith('Invalid semantic-goal circuit')))
          throw Error('Workspace fixture validation stopped '+test.id);
        rows.push({id:test.id,family:test.family,...score(test,observed,writes),observed});
      }finally{await session.close();}
    }
  }finally{
    await Promise.all([...resources.readers.values()].map(reader=>reader.close()));
    await resources.passageQA?.close();
    await resources.factualStore?.close();
  }
  parentPort.postMessage(rows);
}
