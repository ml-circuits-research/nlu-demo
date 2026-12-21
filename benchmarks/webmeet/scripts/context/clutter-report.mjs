// Recount complete JSON lines from disjoint shards. No model imports.
import assert from 'node:assert/strict'
import {isDeepStrictEqual} from 'node:util'
import {readFileSync,writeFileSync} from 'node:fs'
import {cases,conditions,board} from './clutter.mjs'
import {key,sha,digest,ms,budget,reader,fixtures,checkFields,pickCases,pickConditions,statuses} from './clutter-meta.mjs'

const [out,...inputs]=process.argv.slice(2)
assert(out&&inputs.length,'Usage: node clutter-report.mjs SUMMARY.json SHARD.jsonl [...]')
const known=new Map(cases.map(c=>[c.id,c]))
const planned=new Map(conditions.map(c=>[key(c),c]))
const timings=['requestMs','predictMs','elapsedMs','gradeMs']
const files=[],arms=new Map(),readings=new Map(),boards=new Map()
let experiment

function addFile(file){
  const bytes=readFileSync(file)
  const lines=bytes.toString('utf8').trimEnd().split('\n')
  assert(lines.length&&lines[0],file+' is empty')
  const rows=lines.map(line=>JSON.parse(line))
  const first=rows[0]
  const {node,runnerSha256,helperSha256,cacheSha256,runtimeSha256,kernelSha256}=first
  const setup={...fixtures,...budget,...reader,node,runnerSha256,helperSha256,
    cacheSha256,runtimeSha256,kernelSha256,editorOps:66}
  experiment??=setup
  assert.deepEqual(setup,experiment,'Different runtimes, readers or harnesses')
  const {mode,dataset,weightsSha256,context,shard,selection,archive,job}=first
  assert(['toolVSS','wireVSS'].includes(mode))
  const identity={mode,dataset,weightsSha256,context}
  const armKey=mode+'-'+weightsSha256
  if(!arms.has(armKey))arms.set(armKey,{identity,byCondition:new Map(),scheduled:new Map()})
  const arm=arms.get(armKey)
  assert.deepEqual(arm.identity,identity)
  const selected=pickCases(shard)
  const levels=pickConditions(selection.join(','))
  assert.deepEqual(selection,levels.map(key))
  for(const k of selection){
    if(!arm.byCondition.has(k))arm.byCondition.set(k,new Map())
    if(!arm.scheduled.has(k))arm.scheduled.set(k,new Set())
    for(const c of selected)arm.scheduled.get(k).add(c.id)
  }
  const count=selected.length*levels.length
  assert(rows.length<=count,'Unexpected extra rows in '+file)
  for(const [i,row] of rows.entries()){
    const c=selected[i%selected.length]
    const condition=levels[Math.floor(i/selected.length)]
    const k=key(condition),group=arm.byCondition.get(k)
    checkFields(row,{...setup,...identity,shard,selection,archive,job,...condition,condition:k,
      id:c.id,caseSha256:digest(c),group:c.group,worldPositionFloor:condition.objectWires+2})
    assert(!group.has(row.id),'Duplicate '+armKey+' '+row.id+' '+k)
    assert(statuses.includes(row.stage))
    assert.equal(row.pass,row.stage==='pass')
    assert.equal(row.refusal,row.stage==='refusal')
    assert.equal(row.capacity,row.stage==='capacity')
    assert.equal(row.modelInvoked,row.decisions>0)
    assert(!row.pass||row.modelInvoked&&row.accepted&&!row.error)
    for(const field of timings)assert(row[field]===null||Number.isFinite(row[field])&&row[field]>=0)
    if(row.worldCount!==null)assert.equal(row.worldCount,row.worldPositionFloor)
    if(row.initialPositions!==null)assert(row.maxPositions>=row.initialPositions)
    if(row.modelInvoked)assert(row.predictMs!==null&&row.requestMs!==null)
    if(row.initialSceneSha256!==null){
      const slot=k+'/'+c.id
      if(!boards.has(slot))boards.set(slot,digest(board({id:c.id,labels:c.labels},condition)))
      assert.equal(row.initialSceneSha256,boards.get(slot),'Wrong board '+slot)
    }else assert(row.stage==='reader'||row.capacityKind==='world-lower-bound')
    const evidence=[row.syntaxSha256,row.readerError,row.readerMs]
    if(readings.has(c.id))assert.deepEqual(readings.get(c.id),evidence,'Reader changed for '+c.id)
    else readings.set(c.id,evidence)
    group.set(c.id,row)
  }
  files.push({file,sha256:sha(bytes),arm:armKey,archive,shard,selection,job,
    recorded:rows.length,scheduled:count,partial:rows.length!==count})
}
for(const input of inputs)addFile(input)

function distribution(values){
  if(!values.length)return {n:0}
  values.sort((a,b)=>a-b)
  const n=values.length,m=Math.floor(n/2)
  return {n,min:values[0],max:values[n-1],mean:ms(values.reduce((a,b)=>a+b,0)/n),
    median:ms(n%2?values[m]:(values[m-1]+values[m])/2),p95:values[Math.ceil(.95*n)-1]}
}
const supported=r=>['pass','refusal','clarification','wrong-effect'].includes(r.stage)&&r.modelInvoked
const rate=(n,d)=>d?ms(100*n/d):null
function observed(rows){
  const stages=Object.fromEntries(statuses.map(k=>[k,0]))
  const invoked=rows.filter(r=>r.modelInvoked)
  const available=rows.filter(supported)
  for(const row of rows)stages[row.stage]++
  const decisions=invoked.reduce((n,r)=>n+r.decisions,0)
  const prediction=invoked.reduce((n,r)=>n+r.predictMs,0)
  const measurements=Object.fromEntries([...timings,'initialPositions','maxPositions','worldCount'].map(k=>
    [k,distribution(rows.map(r=>r[k]).filter(Number.isFinite))]))
  return {attempted:rows.length,correct:stages.pass,correctPct:rate(stages.pass,rows.length),
    invoked:invoked.length,decisions,supported:available.length,correctPctSupported:rate(stages.pass,available.length),
    stages,measurements,predictMsPerDecision:decisions?ms(prediction/decisions):null}
}
function paired(left,right){
  const common=[]
  for(const [id,b] of right){
    const a=left.get(id)
    if(a)common.push([a,b])
  }
  function transitions(rows){
    const counts={pairs:rows.length,bothCorrect:0,gains:0,losses:0,bothFailed:0,sameCalls:0}
    for(const [a,b] of rows){
      const k=a.pass?(b.pass?'bothCorrect':'losses'):(b.pass?'gains':'bothFailed')
      counts[k]++
      if(isDeepStrictEqual(a.calls,b.calls))counts.sameCalls++
    }
    return {...counts,deltaPercentagePoints:rate(counts.gains-counts.losses,rows.length)}
  }
  return {onlyLeft:left.size-common.length,onlyRight:right.size-common.length,
    shared:transitions(common),jointlySupported:transitions(common.filter(([a,b])=>supported(a)&&supported(b))),
    gainIds:common.filter(([a,b])=>!a.pass&&b.pass).map(([a])=>a.id).sort(),
    lossIds:common.filter(([a,b])=>a.pass&&!b.pass).map(([a])=>a.id).sort()}
}
const report={experiment,files,
  interpretation:'Visible development. Count each placement separately. The same short reference is paired by ID. Jointly supported requires both policies to reach a prediction verdict. Times are in Node and exclude the reader.',
  distinctRequests:readings.size,readerFailures:[...readings.values()].filter(([,e])=>e).length,
  arms:{},comparisons:[]}
for(const [id,{identity,byCondition,scheduled}] of arms){
  const output={...identity,conditions:{}}
  const short=byCondition.get('short')
  for(const [k,c] of planned){
    if(!byCondition.has(k))continue
    const group=byCondition.get(k),rows=[...group.values()]
    const missingIds=[...scheduled.get(k)].filter(x=>!group.has(x)).sort()
    const byGroup={}
    for(const kind of new Set(rows.map(r=>r.group)))byGroup[kind]=observed(rows.filter(r=>r.group===kind))
    const entry={...observed(rows),scheduled:scheduled.get(k).size,missingIds,
      unscheduled:known.size-scheduled.get(k).size,byGroup}
    if(c.level!=='short'){
      entry.vsShort=short?paired(short,group):null
      const early=byCondition.get(c.level+'-early')
      if(c.placement!=='early')entry.vsEarly=early?paired(early,group):null
    }
    output.conditions[k]=entry
    console.log(identity.mode,identity.context,id.slice(-10),k,
      'correct',entry.correct+'/'+entry.attempted,'missing',missingIds.length,
      'refusals',entry.stages.refusal,'capacity',entry.stages.capacity,'median predict ms',entry.measurements.predictMs.median??null)
  }
  report.arms[id]=output
}
const ids=[...arms.keys()]
for(let i=0;i<ids.length;i++)for(let j=i+1;j<ids.length;j++){
  const left=arms.get(ids[i]).byCondition,right=arms.get(ids[j]).byCondition
  const perCondition={}
  for(const k of planned.keys())if(left.has(k)&&right.has(k))perCondition[k]=paired(left.get(k),right.get(k))
  report.comparisons.push({from:ids[i],to:ids[j],conditions:perCondition})
}
writeFileSync(out,JSON.stringify(report,null,2)+'\n',{flag:'wx'})
