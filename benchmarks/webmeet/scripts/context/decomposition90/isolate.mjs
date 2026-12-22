// R91.4, visible development diagnostic. Run once per suite through pworker.
// A is the only continuing conversation. B, D and C never feed a later step.
import assert from 'node:assert/strict'
import {isDeepStrictEqual as same} from 'node:util'
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs'
import {gzipSync,gunzipSync} from 'node:zlib'
import {createHash} from 'node:crypto'
import {board,reference,grade} from './grade.mjs'
import {loadCandidate} from '../../../../../../wireVM-webmeet/tools/simulation/load.mjs'
import {sentences} from '../../../../../../wireVM-webmeet/models/common/training/translate.mjs'
import {start} from '../../../../../../wireVM-webmeet/wireVMTools/diagram/scene.mjs'
import {serialize} from '../../../../../../wireVM-webmeet/wireVMTools/common/wires.mjs'
import {close,readerId} from '../../../../../../wireVM-webmeet/tools/simulation/contrasts74/reader.mjs'

const [suite,run='isolation91']=process.argv.slice(2)
assert(['independent','dependent'].includes(suite))
assert(/^isolation91(?:-[a-z0-9]+)?$/.test(run))
const stage='order74',mode='wireVSS'
const root=new URL('../../../',import.meta.url)
const wire=new URL('../../../../../../wireVM-webmeet/',import.meta.url)
const base=new URL('results/context/decomposition90/',root)
const read=(name,dir=base)=>readFileSync(new URL(name,dir))
const hash=data=>createHash('sha256').update(data).digest('hex')
const signature=x=>hash(JSON.stringify(x))
const rows=data=>data.toString().trimEnd().split('\n').map(JSON.parse)
const out=new URL(stage+'/'+run+'/',base)
const dest=ext=>new URL(suite+ext,out)
assert(!existsSync(dest('.jsonl.gz'))&&!existsSync(dest('.json')))
const cases=read('cases/context/decomposition90/'+suite+'.jsonl',root)
const labels=rows(cases)
const inputs=gunzipSync(read('reader/'+suite+'.jsonl.gz'))
const slices=rows(inputs)
const reader=JSON.parse(read('reader/'+suite+'.json'))
const control=stage+'/oracle/'+suite
const meta=JSON.parse(read(control+'.json'))
const archived=gunzipSync(read(control+'.jsonl.gz'))
const oracle=rows(archived)
const archive=new URL('models/wireVSS/weights/candidates/mass38/wireVSS-mass38-'+stage+'-731.zip',wire)
assert.equal(hash(readFileSync(archive)),meta.weights)
assert.equal(meta.weights,JSON.parse(readFileSync(new URL(archive.href.replace(/\.zip$/,'.json')))).sha256)
assert.equal(reader.cases,hash(cases))
assert.equal(reader.raw,hash(inputs))
assert.deepEqual(reader.reader,readerId)
assert.deepEqual([meta.stage,meta.variant,meta.suite,meta.cases,meta.readings,meta.reader],
  [stage,'oracle',suite,reader.cases,reader.raw,readerId])
assert.equal(meta.grader,hash(read('grade.mjs',import.meta.url)))
assert.equal(meta.runner,hash(read('run.mjs',import.meta.url)))
assert.equal(meta.raw,hash(archived))
assert.equal(new Set(labels.map(q=>q.id)).size,100)
assert.equal(labels.length,100)
assert.equal(slices.length,labels.length)
assert.equal(oracle.length,labels.length)
for(const [i,q] of labels.entries()){
  assert.equal(q.id,slices[i].id)
  assert.equal(q.id,oracle[i].id)
  assert.deepEqual(q.effects,oracle[i].effects)
  assert.equal(q.parts.length,q.effects.length)
  assert.equal(q.parts.length,slices[i].slices.length)
}
const assets=['tools/simulation/load.mjs','tools/simulation/arms.mjs','models/common/exchanges.mjs',
  'models/common/editor-execution.mjs','models/common/network.mjs','wireVMTools/diagram/scene.mjs',
  'wireVMTools/diagram/draw.mjs','wireVMTools/common/vm.mjs','wireVMTools/common/inference.mjs']
const study={stage,mode,suite,run,weights:meta.weights,cases:meta.cases,readings:meta.readings,
  reader:readerId,oracle:meta.raw,oracleRunner:meta.runner,rules:meta.rules,grader:meta.grader,
  runner:hash(readFileSync(import.meta.filename)),assets:Object.fromEntries(assets.map(k=>[k,hash(read(k,wire))]))}
const {model,runtime}=await loadCandidate(mode,archive,undefined,undefined,{reusePrefix:false})
assert.equal(model.mode,mode)
assert(runtime.host.sourceOrder&&runtime.host.discussionFocus&&runtime.host.partialResults)
assert(!runtime.host.connectHints&&!runtime.host.endpointHints&&!runtime.host.segmentValues)
assert.deepEqual(Object.keys(runtime.host.parameterRules).filter(k=>runtime.host.parameterRules[k]).sort(),meta.rules)

// Preserve the established receipt format for a direct replay comparison.
function receipt(r){
  const {calls,decisions,error,partial,receipts,interrupted,response,interviewQuestion}=r
  return {calls,decisions,error,partial,receipts,interrupted,response,interviewQuestion,
    observations:r.observations?.map(serialize),profile:r.session.interviewView,
    focus:r.session.focus,scene:r.session.scene,turn:r.session.index/2}
}

// Observe, never replace, the real invocation. A reader rejection while
// adding an assistant reply must not commit a new state or earn a hit.
const remember=runtime.remember
let pending
runtime.remember=async result=>{
  pending=result
  return remember(result)
}
async function invoke(state,unit){
  let input
  pending=undefined
  const projection={...runtime.projection,encode(tx){
    const enc=runtime.projection.encode(tx)
    const n=enc.worldCount,k=runtime.lib.config.public.length+n
    input={...enc.context,request:signature(tx.inputs),count:enc.features.length,
      worldHash:signature([enc.features.slice(0,n),enc.handles.slice(0,k),enc.types.slice(0,k)]),
      encoded:signature([enc.features,enc.handles,enc.types])}
    return enc
  }}
  const begin=performance.now()
  let r
  try{
    r=await model.run({...runtime,projection},state,unit)
  }catch(error){
    return {state,log:{input,ms:performance.now()-begin,failure:error.message,
      phase:pending?'remember':input?'predict':'encode',uncommitted:pending&&receipt(pending)}}
  }
  assert.equal(input.condition,'input4')
  return {state:r.error?state:r.session,log:{input,ms:performance.now()-begin,
    step:receipt(r),replySyntax:r.replySyntax,displayed:r.presentation?.text}}
}

const fresh=(scene,focus)=>({...start(structuredClone(scene)),focus})
const clean=t=>!!t&&t.decisions>0&&!t.error&&!t.partial&&!t.interrupted
const shape=s=>({scene:s.scene,focus:s.focus})
const raw=x=>JSON.parse(JSON.stringify(x))

// This function sees only one frozen visitor reading and prior states.
// All later-turn conditions run even if a prediction returned an error.
async function matched(live,prior,unit,first){
  const A=await invoke(live,unit)
  if(first||A.log.failure)return {A}
  const B=await invoke({...live,transcript:[]},unit)
  const D=await invoke(fresh(live.scene,live.focus),unit)
  const C=await invoke(fresh(prior.scene,prior.focus),unit)
  return {A,B,D,C}
}

// Use the unchanged development grader. Only a previous requested edit can
// advance the intended world. The new arrow itself takes focus on creation.
function advance(prior,effect){
  const {target,wanted:[item]}=reference(runtime.host,prior.scene,[effect])
  let focus=item.id
  if(item.kind==='arrow'){
    const fresh=target.objects.filter(o=>!prior.scene.objects.some(p=>p.id===o.id))
    assert.equal(fresh.length,1)
    assert.equal(fresh[0].kind,'edge')
    assert.deepEqual([fresh[0].start,fresh[0].end],[item.id,item.to])
    focus=fresh[0].id
  }
  return {scene:target,focus}
}

// Prefix hits use the original board and identities. A separate local exact
// comparison starts with the board this invocation actually received.
function score(initial,prior,after,prefix,effect,log){
  const before=grade(initial,prior,prefix).hits.at(-1)
  const report=grade(initial,after,prefix)
  const hit=report.hits.at(-1)
  const previous=report.hits.slice(0,-1)
  let local,unavailable
  try{local=reference(runtime.host,prior,[effect])}
  catch(error){unavailable=error.message.split('\n')[0]}
  return {before,hit,acquired:hit&&!before,clean:clean(log.step),prefixExact:report.exact,
    previous,local:local&&grade(prior,after,local),unavailable}
}

async function evaluate(q,readings){
  const initial=board(q.board)
  let live=start(structuredClone(initial)),prior=shape(start(structuredClone(initial)))
  const units=readings.map(r=>sentences(r.syntax,r.sourceOrder))
  const parts=[],steps=[],past=[]
  let failure
  for(const [i,unit] of units.entries()){
    if(failure){
      parts.push({position:i+1,blocked:'Earlier oracle failure'})
      continue
    }
    const part={position:i+1,reading:signature(readings[i]),actual:shape(live),intended:prior,
      turn:live.index/2,undo:live.back.length,redo:live.forward.length,last:live.last,pending:live.pending,
      transcript:(live.transcript??[]).map(t=>[t.request.length,t.reply.length])}
    if(!i)assert.deepEqual(part.actual,part.intended)
    const trials=await matched(live,prior,unit,i===0)
    // Fetch this step's requested effect only after all predictions for it.
    const effect=q.effects[i]
    past.push(effect)
    const prefix=reference(runtime.host,initial,past)
    const next=advance(prior,effect)
    assert.deepEqual(prefix.target,next.scene)
    for(const [key,{state,log}] of Object.entries(trials)){
      const source=key==='C'?prior.scene:live.scene
      part[key]={...log,score:score(initial,source,state.scene,prefix,effect,log)}
    }
    parts.push(part)
    if(trials.A.log.failure){
      failure=trials.A.log.failure
      continue
    }
    live=trials.A.state
    prior=next
    steps.push(trials.A.log.step)
  }
  const expected=reference(runtime.host,initial,q.effects)
  const report=grade(initial,live.scene,expected)
  const invoked=steps.length>0&&steps.every(t=>t.decisions>0)
  const ok=invoked&&!failure&&steps.every(clean)
  const control={id:q.id,effects:q.effects,relation:q.relation,before:initial,expected:expected.target,
    steps,scene:live.scene,undo:live.back.length,failure,...report,invoked,clean:ok,success:report.exact&&ok,
    newProfile:steps.some(s=>s.profile?.observations.length>0)}
  return {parts,control:raw(control)}
}

const logs=[]
try{
  for(const [i,q] of labels.entries()){
    const {control,parts}=await evaluate(q,slices[i].slices)
    const {ms,...baseline}=oracle[i]
    const differences=Array.from(new Set([...Object.keys(control),...Object.keys(baseline)]))
      .filter(key=>!same(control[key],baseline[key]))
    logs.push({id:q.id,relation:q.relation??suite,effects:q.effects,parts,differences,
      replay:signature(control),original:signature(baseline),failure:control.failure,
      hits:control.hits,success:control.success,exact:control.exact,clean:control.clean,
      unexpected:control.unexpected,wrongValues:control.wrongValues})
    if(logs.length%25===0)console.log(suite,run,logs.length)
  }
}finally{
  await model.close?.()
  await runtime.lib.close()
  await close()
}
const serialized=logs.map(row=>JSON.stringify(row)+'\n').join('')
const parts=logs.flatMap(row=>row.parts)
const keys=['A','B','D','C']
const summary={...study,raw:hash(serialized),messages:logs.length,requested:parts.length,
  mismatches:logs.filter(row=>row.differences.length).map(row=>[row.id,row.differences]),
  invocations:Object.fromEntries(keys.map(k=>[k,parts.filter(t=>t[k]).length])),
  exceptions:logs.flatMap(row=>row.parts.flatMap(t=>keys.filter(k=>t[k]?.failure)
    .map(k=>[row.id,t.position,k,t[k].phase,t[k].failure]))),
  blocked:parts.filter(t=>t.blocked).length}
mkdirSync(out,{recursive:true})
writeFileSync(dest('.jsonl.gz'),gzipSync(serialized),{flag:'wx'})
writeFileSync(dest('.json'),JSON.stringify(summary,null,2)+'\n',{flag:'wx'})
console.log(JSON.stringify(summary))
assert.deepEqual(summary.mismatches,[],'Oracle control changed. Retain logs and investigate before reporting comparisons.')
