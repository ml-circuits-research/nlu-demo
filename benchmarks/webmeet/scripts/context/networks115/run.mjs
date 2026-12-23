// Candidate-only process. Packet metadata stays outside inference. No grade
// records, calls or plans are loaded. Each request starts an empty transcript.
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {loadCandidate} from '../../../../../../wireVM-webmeet/tools/simulation/load.mjs'
import {configure} from '../../../../../../wireVM-webmeet/tools/simulation/shared93/variants.mjs'
import {installCircuits} from '../../../../../../wireVM-webmeet/models/common/circuit-policy.mjs'
import {sentences} from '../../../../../../wireVM-webmeet/models/common/training/translate.mjs'
import {start} from '../../../../../../wireVM-webmeet/wireVMTools/diagram/scene.mjs'
import {readerId,close} from '../../../../../../wireVM-webmeet/tools/simulation/contrasts74/reader.mjs'
import {base,study,split,collection,packets,own,pins,hash,json,load,store,header} from './io.mjs'

const [cache,output,stage,variant,...span]=process.argv.slice(2)
assert(cache&&output&&resolve(cache)!==resolve(output)&&span.length<=3)
assert(/^[A-Za-z][a-zA-Z0-9_-]+$/.test(stage)&&/^[a-z][a-z0-9]+$/.test(variant))
const parts=packets(...span)
const stem='wireVSS-mass38-'+stage+'-731'
const path=['models/wireVSS/weights/candidates/mass38','runs/mass38'].map(k=>join(base,k,stem))
  .find(k=>existsSync(k+'.zip')&&existsSync(k+'.json'))
assert(path,'Missing candidate and sidecar for '+stage)
const weights=hash(path+'.zip')
const info=json(path+'.json')
assert.equal(info.name,stem)
assert.equal(info.mode,'wireVSS')
assert.equal(weights,info.sha256)
assert.equal(info.params.inputCondition,'input4')
assert.deepEqual(info.params.reader,readerId)
const deps=[
  ...['tools/simulation/load','tools/simulation/arms','tools/simulation/shared93/variants',
    'tools/simulation/contrasts74/reader','models/index','models/wireVSS/inference','models/wireVSS/attention',
    ...['network','encoder','propagation','source-features','binding','space','intents','tensors','release',
      'circuit-policy','circuit-link','circuits','editor-execution','exchanges','committed-replies',
      'training/translate'].map(s=>'models/common/'+s),
    ...['wires','state','vm','policy-contract','inference','source-order','receipts'].map(s=>'wireVMTools/common/'+s),
    ...['draw','lookup','lookup-book','scene','parameters/index','parameters/arrow','parameters/label',
      'parameters/book','parameters/anaphora','parameters/property','parameters/references','parameters/size',
      'parameters/name','parameters/target','parameters/scope'].map(s=>'wireVMTools/diagram/'+s)]
    .map(s=>s+'.mjs'),
  'models/common/assets/kernels.wasm','models/common/assets/runtime.zip']
const code=own('run.mjs')
if(info.params.relationMenu){
  const menu='tests/lineage/simulation/relation107/menu.json'
  assert.equal(hash(join(base,menu)),info.params.relationMenu)
  deps.push(menu,'tools/simulation/relation107/runtime.mjs','tools/simulation/relation107/relation.mjs')
}
if(info.params.quantityMenu){
  const menu='tests/lineage/simulation/quantity100/menu.json'
  assert.equal(hash(join(base,menu)),info.params.quantityMenu)
  deps.push(menu,'tools/simulation/quantity100/runtime.mjs','tools/simulation/quantity100/sources.mjs')
}
let observed=0,regions=[]
const trace=()=>{observed++}
const {model,runtime}=await loadCandidate('wireVSS',path+'.zip',undefined,trace,{reusePrefix:false,circuits:false})

async function execute(scene,focus,reading){
  if(!reading||reading.error)return {invoked:false,clean:false,
    reason:reading?'readingError':'unavailable',error:reading?.error}
  assert.deepEqual(Object.keys(reading).sort(),['sourceOrder','syntax'])
  const state={...start(structuredClone(scene)),focus}
  const startTime=performance.now()
  observed=0
  regions=[]
  let entered=false
  try{
    const input=sentences(reading.syntax,structuredClone(reading.sourceOrder))
    entered=true
    const r=await model.run(runtime,state,input)
    const active=r.error?state:r.session
    const steps=(r.circuits??[r]).map(({calls,decisions,error,partial,receipts,interrupted,response,
      observations,interviewQuestion,turn})=>({calls,decisions,error,partial,receipts,interrupted,
      response,observations,interviewQuestion,turn}))
    const invoked=observed>0
    const complete=steps.length>0&&steps.every(t=>t.decisions>0)&&
      steps.reduce((n,t)=>n+t.decisions,0)===observed
    const clean=invoked&&complete&&!r.error&&!r.cancelled&&!r.partial&&!r.interrupted&&
      steps.every(t=>!t.error&&!t.partial&&!t.interrupted)
    return {entered,invoked,observed,complete,clean,ms:performance.now()-startTime,steps,regions,
      scene:active.scene,focus:active.focus,undo:active.back.length,turns:active.index/2,
      profile:active.interviewView?.observations?.length??0,error:r.error,partial:r.partial,
      interrupted:r.interrupted,cancelled:r.cancelled,pending:!!active.pending,consent:r.consent,
      answer:r.presentation?.text,links:r.links,question:r.interviewQuestion,clarification:!!active.world?.clarification?.length}
  }catch(error){
    return {entered,invoked:observed>0,observed,clean:false,failure:error.message,
      ms:performance.now()-startTime,regions,reason:entered?'runtimeFailure':'decodeFailure'}
  }
}

try{
  assert.equal(!!runtime.host.relation,!!info.params.relationMenu)
  assert.equal(!!runtime.host.quantity,!!info.params.quantityMenu)
  if(stage==='relation107')assert(runtime.host.relation,'The requested relation menu is unavailable')
  assert(!model.circuitPolicy&&model.mode==='wireVSS')
  assert(runtime.host.sourceOrder&&runtime.host.discussionFocus&&runtime.host.partialResults)
  const config=await configure(variant,model,runtime)
  const files=[...deps,...config.files]
  const sources=pins(files)
  if(config.project)installCircuits(model,input=>{
    const projection=config.project(input)
    const parts=projection.parts.length>1?projection.parts:[input]
    regions=parts.map(group=>group.map(r=>r.sourceOrder??[]))
    return projection
  })
  const rules=Object.keys(runtime.host.parameterRules).filter(k=>runtime.host.parameterRules[k]).sort()
  const policy={stage,variant,mode:model.mode,weights,sidecar:hash(path+'.json'),
    dataset:runtime.lib.config.dataset,reader:readerId,code,sources,rules,
    projection:config.description,condition:runtime.inputCondition,circuits:!!config.project,
    nominalSpans:!!runtime.host.nominalSpans,segmentValues:!!runtime.host.segmentValues,
    endpointHints:!!runtime.host.endpointHints,targetHints:!!runtime.host.targetHints,
    relation:!!runtime.host.relation,quantity:!!runtime.host.quantity,referenceSearch:runtime.host.referenceSearch,
    relationMenu:info.params.relationMenu,relationOverlay:info.params.relationOverlay,
    quantityMenu:info.params.quantityMenu,quantityOverlay:info.params.quantityOverlay,
    actualPredictions:true,teacherForcing:false,reusePrefix:false}
  for(const index of parts){
    if(!existsSync(header(cache,index,'input'))){console.log('Pending',index);continue}
    const {meta,rows}=load(cache,index,'input')
    assert.equal(meta.split,split)
    assert.equal(meta.study,study)
    assert.equal(meta.collection,collection)
    assert.deepEqual(meta.reader,readerId)
    const input=hash(header(cache,index,'input'))
    if(existsSync(header(output,index,'actual'))){
      const prior=load(output,index,'actual')
      assert.equal(prior.meta.input,input)
      assert.equal(prior.meta.study,study)
      assert.deepEqual(prior.rows.map(r=>r.id),rows.map(r=>r.id))
      assert.deepEqual(prior.meta.policy,JSON.parse(JSON.stringify(policy)))
      continue
    }
    const answers=[]
    for(const row of rows){
      assert.deepEqual(Object.keys(row).sort(),['focus','id','scene','whole'])
      const {id,scene,focus,whole}=row
      answers.push({id,whole:await execute(scene,focus,whole)})
    }
    assert.equal(input,hash(header(cache,index,'input')))
    const n=a=>answers.filter(t=>a(t.whole)).length
    store(output,index,'actual',{study,split,input,policy},answers)
    console.log(stage,variant,index,answers.length,'invoked',n(r=>r.invoked),'clean',n(r=>r.clean),
      'failed',n(r=>r.failure),'unavailable',n(r=>r.reason==='unavailable'))
  }
}finally{await model.close?.();await runtime.lib.close();await close()}
