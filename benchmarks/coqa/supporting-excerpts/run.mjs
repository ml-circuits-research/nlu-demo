import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {Worker,isMainThread,workerData,parentPort} from 'node:worker_threads';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const sha=b=>createHash('sha256').update(b).digest('hex');
const [corpus,arm,toolkit,output,readingPath]=process.argv.slice(2);
if(!['ordinary','baseline','candidate','queued','default'].includes(arm)||!corpus||!toolkit||!output)
  throw Error('Pass CoQA development JSON, ordinary/baseline/candidate/queued/default, toolkit path, output path and optional prepared readings.');
if(isMainThread){
  const source=await readFile(corpus);
  if(sha(source)!=='dfa367a9733ce53222918d0231d9b3bedc2b8ee831a2845f62dfc70701f2540a')throw Error('Unexpected CoQA release.');
  const panels=JSON.parse(await readFile(new URL('../rounds.json',import.meta.url)));
  const panel=panels.rounds.find(r=>r.round===Number(process.env.SOP_COQA_ROUND??11));
  const byId=new Map(JSON.parse(source).data.map(({id,story,questions})=>[id,{id,text:story,questions:questions.map(q=>q.input_text)}]));
  if(sha(panel.ids.join('\n'))!==panel.sampleSha256)throw Error('Changed cohort.');
  const docs=panel.ids.map(id=>byId.get(id));
  const groups=Array.from({length:4},(_,idx)=>docs.filter((_,i)=>i%4===idx));
  const values=await Promise.all(groups.map((docs,idx)=>new Promise((res,rej)=>{
    const w=new Worker(new URL(import.meta.url),{workerData:{docs,idx},argv:process.argv.slice(2)});
    w.once('message',res);w.once('error',rej);w.on('exit',c=>{if(c)rej(Error('Exit '+c));});
  })));
  if(values.flat().some(row=>row.failed||typeof row.answer!=='string'))throw Error('Host error in inference run');
  const blob=JSON.stringify(values.flat());await writeFile(output,blob,{flag:'wx'});console.log(sha(blob));
}else{
  globalThis.fetch=async()=>{throw Error('Only local assets supported')};
  const {createWorkspacePipeline}=await import('../../../scripts/node-pipeline.mjs');
  const supplied=readingPath?JSON.parse(await readFile(readingPath)).stories:undefined;
  if(arm==='queued'&&readingPath) throw Error('Queued mode prepares its own source readings.');
  const toolkitRoot=pathToFileURL(resolve(toolkit)+'/');
  const {default:manifest}=await import('../../../docs/build/manifest.mjs');
  const queue=arm==='queued'?(await import('../../../scripts/source-preparation.mjs')).createSourcePreparationQueue({
    goalToToolRoot:toolkitRoot,readerRevision:manifest.nlu.revision,
    packageRevision:execFileSync('git',['-C',toolkit,'rev-parse','HEAD'],{encoding:'utf8'}).trim()
  }):undefined;
  const resources={readers:new Map()}, result=[];
  for(const story of workerData.docs){
    const sourceId='user-passage:sha256:'+sha(story.text);
    const session=createWorkspacePipeline({readingText:story.text,resources,goalToToolRoot:toolkitRoot,sourcePreparationQueue:queue,...(arm==='default'?{}:{corroboratePassages:arm!=='ordinary',supportingExcerpts:['candidate','queued'].includes(arm)}),corroborationReadings:supplied && (async active=>{const source=supplied.find(s=>s.source.text===active.text);if(!source)throw Error('Missing independent source readings');return source.assertions;})});
    try{
      for(const [i,text] of story.questions.entries()){
        let final,trace,semantic,syntax;
        const start=performance.now();
        await session.handleTurn({id:i+1,text,reader:'auto',spellingMode:'browser'},e=>{
          if(e.stage===1)syntax=e.detail;
          if(e.stage===2)semantic=e.detail;
          if(e.stage===3)trace=JSON.parse(e.detail);
          if(typeof e.answer==='string')final=e;
        });
        const execution=Array.isArray(trace)?trace.at(-1):trace;
        const spans=(final?.sources??[]).filter(c=>c.id===sourceId && c.sourceType==='user' &&
          Number.isInteger(c.start)&&Number.isInteger(c.end)&&c.start>=0&&c.end>c.start&&c.end<=story.text.length&&
          story.text.slice(c.start,c.end)===final.answer &&execution?.status==='solved'&&execution.observation?.complete===true&&
          execution.observation.epistemic==='observed'&&execution.calls?.some(call=>call.handler===execution.observation.tool));
        result.push({key:story.id+'/'+(i+1),id:story.id,text,turn:i+1,answer:final?.answer,
          sources:final?.sources?.map(({id,start,end,quote})=>({id,start,end,quote})),
          handlers:(Array.isArray(trace)?trace:[trace]).flatMap(t=>t?.calls??[]).map(c=>c.handler),corroboration:execution?.corroboration?.status??null,
          verified:spans.map(({id,start,end})=>({id,start,end})),failed:final?.failed??false,elapsedMs:performance.now()-start,
          traceStatus:execution?.status,traceEvidence:execution?.observation?.epistemic,syntax,semantic,interpretation:final?.interpretation?.path});
      }
    }finally{await session.close()}

  }
  await Promise.all([...resources.readers.values()].map(r=>r.close?.()));await resources.spellChecker?.close();await resources.passageQA?.close();
  await queue?.close();
  parentPort.postMessage(result);
}
