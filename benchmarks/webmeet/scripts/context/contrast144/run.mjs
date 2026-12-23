// Candidate-only worker. Never imports an assignment, target or scorer.
// The browser loader, boundary projection, circuit execution and editor are
// shared. This loop only isolates messages and records returned decisions.
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {loadCandidate} from '../../../../../../wireVM-webmeet/tools/simulation/load.mjs'
import {configure} from '../../../../../../wireVM-webmeet/tools/simulation/shared93/variants.mjs'
import boundary from '../../../../../../wireVM-webmeet/tools/simulation/boundary92/project.mjs'
import {installCircuits} from '../../../../../../wireVM-webmeet/models/common/circuit-policy.mjs'
import {sentences} from '../../../../../../wireVM-webmeet/models/common/training/translate.mjs'
import {start} from '../../../../../../wireVM-webmeet/wireVMTools/diagram/scene.mjs'
import {readerId,close} from '../../../../../../wireVM-webmeet/tools/simulation/contrasts74/reader.mjs'
import {base,study,split,collection,schedules,projection,packets,own,pins,hash,json,load,
  header,store,assertInput,protocol,handover,menu,rules as expectedRules} from './io.mjs'

const [cache,out,stage,readyHash,...range]=process.argv.slice(2)
assert(cache&&out&&resolve(cache)!==resolve(out)&&range.length<=3)
const variant=projection.name
assert(Object.hasOwn(schedules,stage))
assert(process.env.WEBMEET_ARCHIVE_CONTROL!=='1')
const ready=handover(cache,readyHash)
assert.deepEqual(ready.reader,readerId)
const name='wireVSS-mass38-'+stage+'-731'
const stem=['models/wireVSS/weights/candidates/mass38','runs/mass38']
  .map(dir=>join(base,dir,name)).find(f=>existsSync(f+'.zip')&&existsSync(f+'.json'))
assert(stem,'Missing complete candidate '+name)
const weights=hash(stem+'.zip'),sidecar=hash(stem+'.json')
const info=json(stem+'.json'),params=info.params
assert.equal(info.name,name)
assert.equal(info.sha256,weights)
assert.equal(info.mode,'wireVSS')
assert.equal(params.relabel,schedules[stage])
assert.equal(params.inputCondition,'input4')
assert.equal(params.corpus,'mass38-'+stage)
assert.deepEqual(params.reader,readerId)
assert.equal(params.menu,menu)
assert(params.acknowledgement&&params.partialResults&&params.discussionFocus&&params.nominalSpans)
if(stage==='repair112'){
  assert.equal(weights,'850429283a01207bc0bfbac30364a723a9b910ab122e565f413335e5e8368a1b')
  assert.equal(sidecar,'55f38174e6ccb7391249859c3ea629cfc62c7ff2b026dbfcb8410e1270a65706')
}

function sourcePins(files){
  const source=[]
  for(const [path,names] of Object.entries({
    'tools/simulation':'load arms contrasts74/reader shared93/variants',
    models:'index wireVSS/inference wireVSS/attention',
    'models/common':'release archive network encoder propagation source-features binding space intents tensors training/translate circuit-policy circuit-link circuits editor-execution exchanges committed-replies',
    'wireVMTools/common':'wires state vm policy-contract inference source-order receipts',
    'wireVMTools/diagram':'draw scene lookup lookup-book reference-book',
    'wireVMTools/misc':'acknowledgement reply',
    'wireVMTools/diagram/parameters':'index arrow label book anaphora property references size name target scope connect reference-groups'
  }))for(const k of names.split(' '))source.push(path+'/'+k+'.mjs')
  return pins([...source,...files,'models/common/assets/kernels.wasm','models/common/assets/runtime.zip'])
}

let observed=0,regions=[]
const {model,runtime}=await loadCandidate('wireVSS',stem+'.zip',undefined,
  ()=>{observed++},{reusePrefix:false,circuits:false})

async function predict({scene,focus,whole}){
  if(!whole||whole.error)return {invoked:false,clean:false,
    reason:whole?'readingError':'unavailable',error:whole?.error}
  observed=0
  regions=[]
  let entered=false
  const state={...start(structuredClone(scene)),focus}
  const startMs=performance.now()
  try{
    const syntax=sentences(whole.syntax,structuredClone(whole.sourceOrder))
    entered=true
    const result=await model.run(runtime,state,syntax)
    const active=result.error?state:result.session
    const steps=(result.circuits??[result]).map(s=>({
      calls:s.calls,receipts:s.receipts,decisions:s.decisions,observations:s.observations,
      partial:s.partial,interrupted:s.interrupted,error:s.error,response:s.response,
      interviewQuestion:s.interviewQuestion,turn:s.turn
    }))
    const complete=steps.length>0&&steps.every(s=>s.decisions>0)&&
      observed===steps.reduce((n,s)=>n+s.decisions,0)
    const clean=observed>0&&complete&&!result.cancelled&&
      [result,...steps].every(s=>!s.error&&!s.partial&&!s.interrupted)
    return {entered,invoked:observed>0,observed,complete,clean,steps,regions,
      scene:active.scene,focus:active.focus,profile:active.interviewView?.observations?.length??0,
      undo:active.back.length,turns:active.index/2,pending:!!active.pending,
      clarification:!!active.world?.clarification?.length,consent:result.consent,
      question:result.interviewQuestion,answer:result.presentation?.text,links:result.links,
      error:result.error,partial:result.partial,interrupted:result.interrupted,cancelled:result.cancelled,
      ms:performance.now()-startMs}
  }catch(e){
    return {entered,invoked:observed>0,observed,clean:false,failure:e.message,
      reason:entered?'runtimeFailure':'decodeFailure',regions,ms:performance.now()-startMs}
  }
}

try{
  assert(model.mode==='wireVSS'&&!model.circuitPolicy)
  assert.equal(runtime.inputCondition,'input4')
  assert.equal(runtime.lib.config.dataset,params.menu)
  const host=runtime.host
  assert(host.discussionFocus&&host.sourceOrder&&host.nominalSpans&&host.partialResults)
  assert(!host.segmentValues&&!host.endpointHints&&!host.targetHints&&!host.quantity&&!host.relation&&!host.connectHints)
  const {description,files,project}=await configure(variant,model,runtime)
  assert.deepEqual(description,{base:projection.base,lookup:projection.lookup})
  assert.equal(project,boundary)
  const rules=Object.keys(host.parameterRules).filter(k=>host.parameterRules[k]).sort()
  assert.deepEqual(rules,expectedRules)
  const sources=sourcePins(files)
  assert.equal(sources['tests/lineage/simulation/boundary92/weights.json'],projection.weights)
  assert.equal(sources['tools/simulation/boundary92/project.mjs'],projection.projector)
  installCircuits(model,input=>{
    const partition=project(input)
    regions=(partition.parts.length>1?partition.parts:[input]).map(g=>g.map(t=>t.sourceOrder??[]))
    return partition
  })
  const code=own('run.mjs')
  const policy={stage,variant,mode:model.mode,weights,sidecar,schedule:params.relabel,readyHash,protocol,
    dataset:params.menu,reader:readerId,condition:runtime.inputCondition,projection:description,
    code,sources,rules,circuits:model.circuitPolicy,actualPredictions:true,teacherForcing:false,
    reusePrefix:false,nominalSpans:host.nominalSpans,discussionFocus:host.discussionFocus,
    acknowledgement:params.acknowledgement,sourceOrder:host.sourceOrder,
    partialResults:host.partialResults,composeKnowledge:!!host.composeKnowledge}
  for(const i of packets(...range)){
    const input=hash(header(cache,i,'input'))
    assert.equal(input,ready.inputs[i])
    const {meta,rows}=load(cache,i,'input')
    assert(meta.study===study&&meta.split===split&&meta.collection===collection&&meta.protocol===protocol)
    assert.equal(sources['tools/simulation/contrasts74/reader.mjs'],meta.readerCode)
    assert.deepEqual(meta.reader,readerId)
    for(const q of rows)assertInput(q)
    if(existsSync(header(out,i,'actual'))){
      const prior=load(out,i,'actual')
      assert.equal(prior.meta.input,input)
      assert.deepEqual(prior.meta.policy,policy)
      assert.deepEqual(prior.rows.map(x=>x.id),rows.map(x=>x.id))
      continue
    }
    const records=[]
    for(const q of rows)records.push({id:q.id,whole:await predict(q)})
    assert.equal(input,hash(header(cache,i,'input')))
    store(out,i,'actual',{study,split,input,policy},records)
    const n=k=>records.filter(r=>r.whole[k]).length
    console.log(stage,i,records.length,'invoked',n('invoked'),'clean',n('clean'),'failed',n('failure'))
  }
  assert.equal(hash(stem+'.zip'),weights)
  assert.equal(hash(stem+'.json'),sidecar)
  assert.deepEqual(sourcePins(files),sources)
  assert.deepEqual(own('run.mjs'),code)
}finally{
  await model.close?.()
  await runtime.lib.close()
  await close()
}
