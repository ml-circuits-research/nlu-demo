// Weightless postprocessing. All comparisons use the raw committed scenes.
// node scripts/context/distance-recount.mjs --out NEW_DIR [--partial] RUN_DIR...
import assert from 'node:assert/strict'
import {isDeepStrictEqual as equal,parseArgs} from 'node:util'
import {createReadStream} from 'node:fs'
import {writeFile} from 'node:fs/promises'
import {createGunzip} from 'node:zlib'
import {createInterface} from 'node:readline'
import {join} from 'node:path'
import {grade} from './boards.mjs'
import {format,frozen,digest,sha,here,describe,newDirectory,conditions,select,shardSpec,readJson} from './distance-files.mjs'

const usage='node scripts/context/distance-recount.mjs --out NEW_REPORT_DIR [--partial] RUN_DIR...\n'+
  'Only use --partial to report a subset of complete shards. Shards must come from the same policy.'
const {values:args,positionals:directories}=parseArgs({allowPositionals:true,
  options:{out:{type:'string'},partial:{type:'boolean'},help:{type:'boolean'}}})
const hash=x=>sha(JSON.stringify(x))
const graph=({objects,bars,layout})=>({objects,bars,layout})
const count=(rows,test)=>rows.filter(test).length
const failureTypes=['setupReading','setupRejected','finalReading','visibility']
const outcomes=[...failureTypes,'inferenceFailure','refused','unchanged','wrong','exact']
const present=x=>x!==null && x!==undefined
const validTime=x=>Number.isFinite(x) && x>=0

async function headers(inputs){
  const seen=new Set(),runs=[]
  for(const dir of directories){
    const end=await readJson(join(dir,'complete.json'))
    const raw=join(dir,'probes.jsonl.gz')
    assert.equal(await digest(join(dir,'run.json')),end.run,'Run manifest hash mismatch')
    assert.equal(await digest(raw),end.raw,'Raw probes hash mismatch')
    const run=await readJson(join(dir,'run.json'))
    assert.equal(run.format,format)
    assert.deepEqual(run.inputs,inputs)
    const {index,total}=run.shard
    assert.deepEqual(shardSpec(index+'/'+total),run.shard)
    if(runs.length){
      const base=runs[0].run
      for(const field of ['policy','code','sceneConfig'])assert.deepEqual(run[field],base[field],'Mixed '+field)
      assert.equal(total,base.shard.total,'Incompatible shard counts')
    }
    assert(!seen.has(index),'Duplicate shard '+index)
    seen.add(index)
    runs.push({run,end,raw})
  }
  runs.sort((a,b)=>a.run.shard.index-b.run.shard.index)
  const missing=Array.from({length:runs[0].run.shard.total},(_,i)=>i+1).filter(i=>!seen.has(i))
  assert(args.partial||!missing.length,'Missing whole shards '+missing.join(',')+'. Use --partial to label an incomplete report.')
  return {runs,missing}
}

// Reconstruct the schedule independently of replay order or any outcome flag.
function validateSchedule(card,condition,a,cache,work){
  const [kind,n]=condition.split('-'),lag=n?Number(n):null
  const end=kind==='short'?2:51
  const cueTurn=lag?end-lag:null
  assert.equal(a.key,card.id+'-'+condition)
  assert.equal(a.id,card.id)
  assert.equal(a.pair,card.pair)
  assert.equal(a.requestedTurn,end)
  assert.equal(a.kind,kind)
  assert.equal(a.lag,lag)
  assert.equal(a.cueTurn,cueTurn)
  const say=kind==='direct'?card.direct:['immediate','repeated'].includes(kind)?card.cue+' '+card.say:card.say
  const final=cache.get(say)
  assert.equal(a.input,final.input)
  assert.equal(a.reading,final.index)
  assert.equal(a.readingError,final.error??null)
  const interrupted=['setupReading','setupRejected'].includes(a.failure)
  assert.equal(a.trace.length,a.setupCommitted+Number(interrupted))
  assert(a.trace.length>=1 && a.trace.length<end)
  if(!interrupted){
    assert.equal(a.setupCommitted,end-1)
    assert.equal(a.failure==='finalReading',!final.syntax)
  }
  let key=a.trace[0].before
  for(const [i,e] of a.trace.entries()){
    assert.equal(e.turn,i+1)
    assert.equal(e.before,key,'Broken setup graph chain')
    const reading=cache.get((i+1===cueTurn?card.cue+' ':'')+work[i].say)
    assert.equal(e.input,reading.input)
    assert.equal(e.reading,reading.index)
    if(i<a.setupCommitted){
      assert(reading.syntax && e.after && e.historyBlock && !e.error)
      key=e.after
    }else{
      assert(interrupted && e.error)
      assert.equal(a.failure==='setupReading',!reading.syntax)
    }
  }
  assert.equal(a.graph,key)
}

function score(raw,card,condition,config,cache,work){
  const {audit:a,before,result:r}=raw
  validateSchedule(card,condition,a,cache,work)
  const v=a.visible
  const row={id:card.id,pair:card.pair,key:a.key,op:card.expected.op,condition,kind:a.kind,lag:a.lag,
    graph:a.graph,setupCommitted:a.setupCommitted,setupFailureTurn:a.failure?.startsWith('setup')?a.trace.at(-1).turn:null,
    finalReadingFailed:!!a.readingError,inputs:v?.featuresSha256??null,retention:v?.status??null,
    bothNamesRetained:v?.cards.every(c=>c.inHistory.length>0)??false,
    bothNamesCurrent:v?.cards.every(c=>c.inCurrent.length>0)??false,
    runCalled:!!r,modelInvoked:!!r?.times.length,elapsedMs:r?.elapsedMs??null,
    rss:r?Math.max(r.rssBefore,r.rssAfter):null,times:r?.times??[],
    calls:r?hash(r.calls):null,after:r?.after?hash(graph(r.after.scene)):null,
    error:a.error??r?.error??null,otherWrites:[],outcome:null}
  if(a.failure){
    assert(failureTypes.includes(a.failure) && !before && !r && row.error)
    row.outcome=a.failure
    return row
  }
  assert(v && r && before)
  assert.equal(before.index,2*(a.requestedTurn-1))
  assert.equal(before.scene.objects.find(o=>o.id===card.targetId)?.label,card.expected.target)
  assert.equal(before.scene.objects.find(o=>o.id===card.foilId)?.label,card.foil)
  assert.equal(r.firstInput,r.times.length?v.featuresSha256:null)
  assert(validTime(r.elapsedMs) && r.times.every(t=>validTime(t.ms) && Number.isInteger(t.positions)))
  assert(Array.isArray(r.calls) && r.calls.length<=r.times.length)
  if(r.times.length)assert.equal(r.times[0].positions,v.positions)
  if(r.status==='inferenceFailure'){
    assert(!r.after && typeof r.error==='string')
    row.outcome=r.status
  }else if(r.status==='refused'){
    assert.equal(typeof r.error,'string')
    assert.deepEqual(before,r.after,'Rejected transaction changed session')
    row.outcome='refused'
  }else{
    assert.equal(r.status,'committed')
    assert(row.modelInvoked && r.times.at(-1).stop && !r.error)
    assert.equal(r.times.length,r.calls.length+1)
    assert.equal(r.after.index,before.index+2)
    row.otherWrites=['memory','profile','pending'].filter(k=>!equal(before[k],r.after[k]))
    const actual=r.after.scene
    const {matches}=grade(config,before.scene,actual,card.expected)
    row.outcome=matches?'exact':equal(graph(before.scene),graph(actual))?'unchanged':'wrong'
  }
  return row
}

async function collect({run,raw},data){
  const cards=select(data.cases,run.shard)
  assert.equal(cards[0].pair,run.first)
  assert.equal(cards.at(-1).pair,run.last)
  assert.equal(cards.length*conditions.length,run.probes)
  const stream=createReadStream(raw)
  const gunzip=createGunzip()
  stream.on('error',error=>gunzip.destroy(error))
  const lines=createInterface({input:stream.pipe(gunzip),crlfDelay:Infinity})
  const rows=[]
  for await(const line of lines){
    assert(rows.length<run.probes,'Unexpected extra record')
    const card=cards[Math.floor(rows.length/conditions.length)]
    const condition=conditions[rows.length%conditions.length]
    rows.push(score(JSON.parse(line),card,condition,run.sceneConfig,data.cache,data.work))
  }
  assert.equal(rows.length,run.probes,'Truncated evidence')
  return rows
}

function distribution(numbers){
  if(!numbers.length)return {n:0}
  const sorted=numbers.toSorted((a,b)=>a-b)
  const total=sorted.reduce((n,x)=>n+x,0)
  const q=p=>sorted[Math.ceil(p*sorted.length)-1]
  return {n:numbers.length,total,mean:total/numbers.length,min:sorted[0],median:q(.5),p95:q(.95),max:sorted.at(-1)}
}

function summarize(rows){
  const result=Object.fromEntries(outcomes.map(k=>[k,count(rows,r=>r.outcome===k)]))
  assert.equal(Object.values(result).reduce((n,x)=>n+x,0),rows.length)
  const timed=rows.filter(r=>r.modelInvoked)
  const times=timed.flatMap(r=>r.times)
  const elapsed=distribution(timed.map(r=>r.elapsedMs))
  const reasons=new Map()
  for(const r of rows)if(r.error){
    const key=r.outcome+' '+r.error
    reasons.set(key,(reasons.get(key)??0)+1)
  }
  return {scheduled:rows.length,...result,exactRate:rows.length?result.exact/rows.length:null,
    exactWithoutOtherWrites:count(rows,r=>r.outcome==='exact' && !r.otherWrites.length),
    otherWrites:count(rows,r=>r.otherWrites.length),committed:result.exact+result.wrong+result.unchanged,
    runCalled:count(rows,r=>r.runCalled),modelInvoked:timed.length,
    setupFailures:result.setupReading+result.setupRejected,failedFinalReadingsIncludingBlocked:count(rows,r=>r.finalReadingFailed),
    errors:Object.fromEntries(reasons),packed:count(rows,r=>r.retention==='packed'),
    bothNamesRetained:count(rows,r=>r.bothNamesRetained),bothNamesCurrent:count(rows,r=>r.bothNamesCurrent),
    requestMs:elapsed,decisionMs:distribution(times.map(t=>t.ms)),
    requestMsPerDecision:times.length?elapsed.total/times.length:null,
    positions:distribution(times.map(t=>t.positions)),maxSampledRssBytes:distribution(timed.map(r=>r.rss)).max??null}
}

function pairRows(rows){
  const prior=new Map(),twins=[]
  for(const r of rows){
    const key=r.pair+'-'+r.condition
    if(!prior.has(key)){prior.set(key,r);continue}
    const a=prior.get(key)
    prior.delete(key)
    assert(a.id.endsWith('-a') && r.id.endsWith('-b'))
    if(a.inputs && r.inputs)assert.equal(a.graph,r.graph,'Twin setup mismatch')
    const same=k=>present(a[k]) && present(r[k])?a[k]===r[k]:null
    twins.push({key,pair:r.pair,condition:r.condition,a:a.outcome,b:r.outcome,
      successes:Number(a.outcome==='exact')+Number(r.outcome==='exact'),
      bothInvoked:a.modelInvoked && r.modelInvoked,identicalInputs:same('inputs'),
      sameCalls:same('calls'),sameFinalGraph:same('after'),bothPacked:a.retention==='packed' && r.retention==='packed'})
  }
  assert.equal(prior.size,0)
  return twins
}

function summarizeTwins(twins){
  return {pairs:twins.length,bothExact:count(twins,t=>t.successes===2),oneExact:count(twins,t=>t.successes===1),
    neitherExact:count(twins,t=>!t.successes),bothInvoked:count(twins,t=>t.bothInvoked),
    bothPacked:count(twins,t=>t.bothPacked),comparableInputs:count(twins,t=>present(t.identicalInputs)),
    identicalInputs:count(twins,t=>t.identicalInputs),sameCalls:count(twins,t=>t.bothInvoked && t.sameCalls),
    sameFinalGraph:count(twins,t=>t.bothInvoked && t.sameFinalGraph)}
}

function compare(reference,rows){
  const byId=new Map(reference.map(r=>[r.id,r]))
  const delta={neither:0,referenceOnly:0,lagOnly:0,both:0}
  const times=[]
  for(const row of rows){
    const before=byId.get(row.id)
    assert(before)
    const a=before.outcome==='exact',b=row.outcome==='exact'
    delta[a?b?'both':'referenceOnly':b?'lagOnly':'neither']++
    if(before.modelInvoked && row.modelInvoked)times.push(row.elapsedMs-before.elapsedMs)
  }
  return {...delta,pairedRequestMsDifference:distribution(times)}
}

const disclosures=[
  'Visible development, 160 authored requests with two role assignments each. Repeated conditions are dependent.',
  'Only the final turn is scored. Setup calls are fixed uncredited VM fixtures, using the published rVSS file. Setup and reading failures remain in every scheduled denominator.',
  'History lags use an identical 50-turn board preparation. Lag 1 is the matched reference. The two-turn short condition also changes board complexity. Direct uses the card name. Immediate supplies the cue only in the final message. Repeated supplies it earlier and again in the final message.',
  'The unmodified visibility audit gets both cue names in board order. Only the session and current reading go to the selected policy. Neither name occurrence nor retention demonstrates correct interpretation.',
  'Exact requires a committed transaction and equality of every ordered scene object and its fields, bars and layout. Revision, serial allocator, undo stack, clock and focus are excluded. The stricter measure additionally excludes changes to facts, profile or pending drawing question.',
  'Refused means the transaction returned an error, including invalid calls and empty plans. A thrown run is an inference failure. A committed result leaving the graph unchanged is counted separately.',
  'Timing uses Node performance.now, with no warmup omitted. Request time includes model.run and the executor. Decision time isolates native choose including STOP and throwing decisions. Request time per decision divides the sum of timed requests by all their decisions. Timings include refusals when the policy was invoked and exclude setup, syntax, visibility, I/O and grading.',
  'Timing quantiles use nearest rank. Memory is the largest Node process RSS sampled immediately before and after a timed request. Browser timings, transient peaks and model-only memory are unmeasured.',
  'Twins require both sides correct. Reference comparisons count all scheduled sides. Paired time differences use only rows where both invocations ran and subtract the reference from the history condition.'
]
async function main(){
  if(args.help)return console.log(usage)
  assert(args.out && directories.length,usage)
  const data=await frozen()
  const {runs,missing}=await headers(data.inputs)
  const rows=[]
  for(const run of runs)rows.push(...await collect(run,data))
  assert.equal(new Set(rows.map(r=>r.key)).size,rows.length)
  const twins=pairRows(rows)
  const byCondition=Object.fromEntries(conditions.map(condition=>[condition,rows.filter(r=>r.condition===condition)]))
  const groups=Object.fromEntries(conditions.map(condition=>[condition,{
    ...summarize(byCondition[condition]),twins:summarizeTwins(twins.filter(t=>t.condition===condition))}]))
  const historyByLag={}
  const plan=await readJson(here('../../cases/context/distance/registration.json'))
  for(const lag of plan.lags){
    const condition='history-'+lag
    const references=['history-1','short-1','direct','immediate','repeated-'+lag].filter(c=>c!==condition)
    historyByLag[lag]={...groups[condition],vs:Object.fromEntries(references.map(ref=>[ref,
      compare(byCondition[ref],byCondition[condition])]))}
  }
  const {policy,code}=runs[0].run
  const report={format,complete:!missing.length,missingShards:missing,disclosures,
    policy,inputs:data.inputs,code,recount:await digest(here('distance-recount.mjs')),
    runs:runs.map(({run,end})=>({shard:run.shard,first:run.first,last:run.last,job:run.job,host:run.host,
      started:run.started,...end})),
    allConditions:{...summarize(rows),twins:summarizeTwins(twins)},
    historyByLag,controls:Object.fromEntries(Object.entries(groups).filter(([k])=>!k.startsWith('history-')))}
  const out=await newDirectory(args.out)
  for(const [name,items] of [['sides',rows],['twins',twins]]){
    await writeFile(join(out,name+'.jsonl'),items.map(r=>JSON.stringify(r)+'\n').join(''),{flag:'wx'})
  }
  await writeFile(join(out,'summary.json'),describe(report),{flag:'wx'})
  console.log(report.complete?'All shards':'Partial shards',policy.mode,policy.simulation.arm,out)
  console.table(Object.fromEntries(conditions.map(k=>{
    const s=groups[k]
    return [k,{scheduled:s.scheduled,exact:s.exact,refused:s.refused,unchanged:s.unchanged,wrong:s.wrong,
      setupFailure:s.setupFailures,finalReading:s.finalReading,otherFailure:s.inferenceFailure+s.visibility,
      bothExact:s.twins.bothExact,pairs:s.twins.pairs,requestMs:s.requestMs.mean,decisionMs:s.decisionMs.mean}]
  })))
}
await main()
