// Run unchanged benchmark questions against the shipped JavaScript workbench.
// The worker receives only prompt text. Scoring and answer keys stay in the parent.
import {createHash} from 'node:crypto';
import {availableParallelism} from 'node:os';
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads';
import {readFile,writeFile} from 'node:fs/promises';
import {parseArgs} from 'node:util';
import {createNodePipeline} from '../../scripts/node-pipeline.mjs';
import {verifiedPassageReceipt} from '../evidence/metrics.mjs';
import {exactMatch,factualReceiptAnswer,retrievedReceipt} from './scoring.mjs';
import {auditTrainingOverlap,exactTrainingMatch,loadTrainingReference,verifyRetrievedReceipt} from './nq-reference.mjs';

const {values:options}=parseArgs({options:{
  reader:{type:'string'},offset:{type:'string'},limit:{type:'string'},jobs:{type:'string'},output:{type:'string'},
  suite:{type:'string'},'nq-training':{type:'string'},'audit-only':{type:'boolean'}
}});
const suites={
  addition:{name:'Two-digit addition',file:'two_digit_addition',baseline:76.9},
  subtraction:{name:'Two-digit subtraction',file:'two_digit_subtraction',baseline:58.0},
  multiplication:{name:'Two-digit multiplication',file:'two_digit_multiplication',baseline:19.8},
  nq:{name:'Natural Questions Open',baseline:14.6}
};
const hash=s=>createHash('sha256').update(s).digest('hex');
async function evaluate({index,text,reader},resources){
  let answer='',trace=[],sources=[],failed=false,cleanText=text;
  const session=createNodePipeline({resources});
  try{
    await session.handleTurn({id:1,text,reader,spell:true},event=>{
      if(event.stage===0&&typeof event.detail==='string')cleanText=event.detail;
      if(event.stage===3)trace=JSON.parse(event.detail);
      if('answer' in event){answer=event.answer;sources=event.sources??[];failed=Boolean(event.failed)}
    });
  }finally{await session.close()}
  const calls=Array.isArray(trace)?trace.flatMap(p=>(p.calls??[]).map(c=>c.handler??c.tool)): [];
  const receipt=Array.isArray(trace) && trace.at(-1)?.observation?.value;
  const exact=receipt?.exact;
  return {index,answer,exact,calls,cleanText,receiptAnswer:failed?null:factualReceiptAnswer(trace,answer),
    passage:failed?null:verifiedPassageReceipt(trace,answer,sources)?.answer??null,
    retrieved:failed?null:retrievedReceipt(trace,answer),
    status:failed?'error':Array.isArray(trace)?trace.at(-1)?.status??'empty':trace.status??'unmatched'};
}
if(!isMainThread){
  const resources={readers:new Map()};
  for(const item of workerData)parentPort.postMessage(await evaluate(item,resources));
  await Promise.all([...resources.readers.values()].map(r=>r.close()));
  await resources.spellChecker?.close();
  await resources.passageQA?.close();
}else{
  await run();
}

async function run(){
  const reader=options.reader??'brainvss',limit=Number(options.limit??32);
  const jobs=Number(options.jobs??Math.min(4,availableParallelism()));
  if(!['brainvss','rvss'].includes(reader)||![limit,jobs].every(v=>Number.isSafeInteger(v)&&v>0))throw Error('Invalid reader, limit or worker count');
  const offset=Number(options.offset??0);
  if(!Number.isSafeInteger(offset)||offset<0)throw Error('Offset must be a nonnegative integer');
  const started=performance.now(),items=[],groups={};
  const auditOnly=Boolean(options['audit-only']);
  const suiteFilter=options.suite??(auditOnly?'nq':null);
  if(suiteFilter&&!Object.hasOwn(suites,suiteFilter))throw Error('Unknown benchmark suite: '+suiteFilter);
  if(auditOnly&&suiteFilter!=='nq')throw Error('Overlap audit applies to the NQ suite');
  let training;
  for(const [id,suite] of Object.entries(suites)){
    if(suiteFilter&&id!==suiteFilter)continue;
    const url=id==='nq'?'https://raw.githubusercontent.com/google-research-datasets/natural-questions/fb26a3073b1fe636c97302890a27b491d6530130/nq_open/NQ-open.dev.jsonl':
      'https://raw.githubusercontent.com/openai/gpt-3/d7a9bb505df6f630f9bab3b30c889e52f22eb9ea/data/'+suite.file+'.jsonl';
    const response=await fetch(url);
    if(!response.ok)throw Error('Dataset unavailable: '+url);
    const source=await response.text();
    const rows=source.trim().split('\n').map((line,i)=>({i,...JSON.parse(line)}));
    const sample=rows.map(row=>({row,key:hash('circuit-chat-v1/'+id+'/'+row.i)})).sort((a,b)=>a.key.localeCompare(b.key)).slice(offset,offset+limit);
    if(!sample.length)throw Error('Offset outside suite: '+id);
    groups[id]={name:suite.name,url,sourceSha256:hash(source),population:rows.length,publishedZeroShotPercent:suite.baseline,correct:0,total:sample.length,statuses:{},...(id==='nq'&&{receiptEligible:0,receiptCorrect:0})};
    if(id==='nq'){
      const trainingSource=options['nq-training']??
        new URL('../../../goal-to-tool/skills/qa-retrieval/source/NQ-open.train.jsonl.gz',import.meta.url);
      try{
        training=await loadTrainingReference(trainingSource);
      }catch(error){
        if(error.code!=='ENOENT'||options['nq-training']||auditOnly)throw error;
      }
      const overlap=training?auditTrainingOverlap(training,rows,sample.map(({row})=>row)):null;
      groups.nq.exactTrainingOverlap=overlap;
      groups.nq.retrievalReceipts={exact:0,paraphrase:0,unverified:0};
      if(overlap){
        const blank=total=>({total,correct:0,receiptEligible:0,receiptCorrect:0});
        groups.nq.byExactTrainingMatch={
          overlap:blank(overlap.sample.exactTrainingRows),
          noExactTrainingMatch:blank(overlap.sample.noExactTrainingMatch)
        };
      }
      console.error('NQ exact normalized training overlap before evaluation: '+(
        overlap?JSON.stringify(overlap):'training reference unavailable; overlap splits and retrieved receipt credit unavailable'));
      if(auditOnly){
        const audit={suite:'nq',sourceSha256:groups.nq.sourceSha256,exactTrainingOverlap:overlap};
        if(options.output)await writeFile(options.output,JSON.stringify(audit,null,2)+'\n');
        console.log(JSON.stringify(audit,null,2));
        return;
      }
    }
    for(const {row} of sample){
      const text=row.question??row.context.trim().replace(/^Q:\s*/,'').replace(/\s*A:$/,'');
      items.push({index:items.length,text,reader,id,row:row.i,gold:row.answer??[row.completion.trim()]});
    }
  }
  const manifest=await readFile(new URL('../../docs/build/manifest.mjs',import.meta.url));
  const sources=await Promise.all(['agent.mjs','pipeline.mjs','language.mjs'].map(file=>readFile(new URL('../../docs/'+file,import.meta.url))));
  const outputs=[];
  await Promise.all(Array.from({length:Math.min(jobs,items.length)},(_,j)=>new Promise((resolve,reject)=>{
    const batch=items.filter((_,i)=>i%jobs===j).map(({index,text,reader})=>({index,text,reader}));
    const worker=new Worker(new URL(import.meta.url),{workerData:batch});
    worker.on('message',r=>outputs.push(r));worker.once('error',reject);
    worker.once('exit',code=>code?reject(Error('Benchmark worker exited '+code)):resolve());
  })));
  if(outputs.length!==items.length)throw Error('Incomplete run');
  const cases=outputs.sort((a,b)=>a.index-b.index).map(result=>{
    const {id,row,gold,text}=items[result.index],suite=groups[id];
    const correct=id==='nq'?result.status==='solved' && exactMatch(result.answer,gold):
      result.status==='solved' && result.calls.includes('math.rational.evaluate') && result.exact===gold[0] &&
      result.answer.trim()==='The exact result is '+gold[0]+'.';
    suite.correct+=Number(correct);suite.statuses[result.status]=(suite.statuses[result.status]??0)+1;
    if(id!=='nq')return {suite:id,row,correct,status:result.status,calls:result.calls};
    const verified=Boolean(training&&verifyRetrievedReceipt(training,text,result.retrieved,result.cleanText));
    if(result.retrieved)suite.retrievalReceipts[verified?result.retrieved.match:'unverified']++;
    const receiptAnswer=verified?result.retrieved.answer:result.passage??result.receiptAnswer;
    const receiptEligible=result.status==='solved'&&receiptAnswer!==null;
    const receiptCorrect=receiptEligible&&exactMatch(receiptAnswer,gold);
    const exactTrainingOverlap=training?exactTrainingMatch(training,text):null;
    for(const group of [
      suite,
      ...(training?[suite.byExactTrainingMatch[exactTrainingOverlap?'overlap':'noExactTrainingMatch']]:[])
    ]){
      if(group!==suite)group.correct+=Number(correct);
      group.receiptEligible+=Number(receiptEligible);
      group.receiptCorrect+=Number(receiptCorrect);
    }
    return {suite:id,row,correct,status:result.status,calls:result.calls,receiptEligible,receiptCorrect,
      exactTrainingOverlap,receiptKind:verified?result.retrieved.match:result.passage?'passage':receiptEligible?'factual':null};
  });
  const report={reader,offset,limit,jobs,node:process.version,wallSeconds:Math.round((performance.now()-started)/1000),
    manifestSha256:hash(manifest),pipelineSha256:hash(Buffer.concat(sources)),groups,cases};
  if(options.output)await writeFile(options.output,JSON.stringify(report,null,2)+'\n');
  console.table(Object.values(groups).map(s=>({suite:s.name,correct:s.correct,total:s.total,percent:100*s.correct/s.total,receiptPercent:s.receiptCorrect===undefined?undefined:100*s.receiptCorrect/s.total,gpt3:s.publishedZeroShotPercent})));
  if(groups.nq?.byExactTrainingMatch)console.table(groups.nq.byExactTrainingMatch);
}
