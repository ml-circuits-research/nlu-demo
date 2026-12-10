import {Worker,isMainThread,workerData,parentPort} from 'node:worker_threads';
import {readFile,writeFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';

const [baseline,candidate,output,panel,database,jobsArg='4']=process.argv.slice(2);
const jobs=Number(jobsArg);
if(!baseline||!candidate||!output||!panel||!database||!Number.isInteger(jobs)||jobs<1||jobs>6)
  throw Error('Usage: node replay.mjs BASELINE_TOOLKIT CANDIDATE_TOOLKIT OUTPUT PANEL DATABASE_DIRECTORY [WORKERS]');
const panelBytes=await readFile(panel);
const digest=createHash('sha256').update(panelBytes).digest('hex');
const cases=JSON.parse(panelBytes);
if(isMainThread) {
  const start=performance.now();
  const results=(await Promise.all(Array.from({length:jobs},(_,index)=>new Promise((yes,no)=>{
    const worker=new Worker(new URL(import.meta.url),{workerData:cases.filter((_,i)=>i%jobs===index),
      argv:[baseline,candidate,output,panel,database,jobsArg]});
    worker.once('message',yes);worker.once('error',no);
    worker.on('exit',code=>{if(code)no(Error('Worker stopped '+code));});
  })))).flat();
  if(results.length!==cases.length||new Set(results.map(row=>row.id)).size!==cases.length)throw Error('Incomplete pair');
  await writeFile(output,JSON.stringify({digest,elapsedMs:performance.now()-start,results},null,2)+'\n');
} else {
  const {createWorkspacePipeline}=await import('../../scripts/node-pipeline.mjs');
  globalThis.fetch=async()=>{throw Error('No remote source requests during the replay');};
  const roots=[baseline,candidate].map(path=>pathToFileURL(resolve(path)+'/'));
  const resources=roots.map(()=>({readers:new Map()}));
  const tools=await Promise.all(roots.map(root=>import(new URL('tools/index.mjs',root))));
  const writes=tools.map(packageTools=>new Set(packageTools.conversationToolDefinitions.filter(tool=>tool.kind==='write').map(tool=>tool.name)));
  const observed=[];
  try {
    for(const [index,test] of workerData.entries()) {
      const arms=[];
      for(const arm of index%2?[1,0]:[0,1]) {
        const pipeline=createWorkspacePipeline({goalToToolRoot:roots[arm],resources:resources[arm],
          catalogFactsDirectory:database});
        let answer,sources,failed,semantic,observations=[],calls=[],ground=[];
        try {
          await pipeline.handleTurn({id:1,text:test.text,reader:'auto',spellingMode:'off'},event=>{
            if(event.stage===2)semantic=event.detail;
            if(event.stage===3) {
              const records=[JSON.parse(event.detail)].flat();
              ground.push(...records.map(record=>({skill:record.skill,reason:record.reason,status:record.status,
                projection:record.evidence?.projection})));
              observations.push(...records.map(record=>record.observation).filter(Boolean));
              calls.push(...records.flatMap(record=>record.calls??[]).map(call=>call.handler??call.tool));
            }
            if(event.answer){answer=event.answer;sources=event.sources??[];failed=Boolean(event.failed);}
          });
        } finally {await pipeline.close();}
        if(!answer)throw Error('Missing visible result '+test.id);
        arms[arm]={answer,sources,failed,semantic,observations,calls,ground,writes:calls.filter(call=>writes[arm].has(call))};
      }
      observed.push({id:test.id,baseline:arms[0],candidate:arms[1]});
      if((index+1)%20===0)console.error('Paired cases',index+1,'of',workerData.length);
    }
  } finally {
    for(const shared of resources){
      await Promise.all([...shared.readers.values()].map(reader=>reader.close?.()));
      await (await shared.factualStore)?.close();
      await shared.passageQA?.close();
      for(const handle of (shared.catalogFactHandles?.values()??[]))(await handle)?.close();
    }
  }
  parentPort.postMessage(observed);
}
