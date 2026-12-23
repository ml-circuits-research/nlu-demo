// Candidate-only process. No grader, writer metadata, expected calls, cells,
// delimiter or answer key are loaded. Each request starts an empty transcript.
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {loadCandidate} from '../../../../../../wireVM-webmeet/tools/simulation/load.mjs'
import {configure} from '../../../../../../wireVM-webmeet/tools/simulation/shared93/variants.mjs'
import {installCircuits} from '../../../../../../wireVM-webmeet/models/common/circuit-policy.mjs'
import {sentences} from '../../../../../../wireVM-webmeet/models/common/training/translate.mjs'
import {start} from '../../../../../../wireVM-webmeet/wireVMTools/diagram/scene.mjs'
import {readerId,close} from '../../../../../../wireVM-webmeet/tools/simulation/contrasts74/reader.mjs'
import {base,range,own,pins,hash,json,load,store,header} from './io.mjs'

const [cache,output,stage,variant,...span]=process.argv.slice(2)
assert(cache&&output&&resolve(cache)!==resolve(output)&&span.length<=3)
assert(/^[A-Za-z][a-zA-Z0-9_-]+$/.test(stage)&&/^[a-z][a-z0-9]+$/.test(variant))
const parts=range(...span)
const stem='wireVSS-mass38-'+stage+'-731'
const path=['models/wireVSS/weights/candidates/mass38','runs/mass38'].map(k=>join(base,k,stem))
  .find(k=>existsSync(k+'.zip')&&existsSync(k+'.json'))
assert(path,'Missing candidate and sidecar for '+stage)
const weights=hash(path+'.zip')
assert.equal(weights,json(path+'.json').sha256)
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
const code=own(['run.mjs','io.mjs'])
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
      answer:r.presentation?.text,links:r.links}
  }catch(error){
    return {entered,invoked:observed>0,observed,clean:false,failure:error.message,
      ms:performance.now()-startTime,regions,reason:entered?'runtimeFailure':'decodeFailure'}
  }
}

try{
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
    actualPredictions:true,teacherForcing:false,reusePrefix:false}
  for(const index of parts){
    if(!existsSync(header(cache,index,'input'))){console.log('Pending',index);continue}
    const {meta,rows}=load(cache,index,'input')
    assert.equal(meta.split,'development')
    assert.equal(meta.study,'order108')
    assert.deepEqual(meta.reader,readerId)
    const input=hash(header(cache,index,'input'))
    if(existsSync(header(output,index,'actual'))){
      const prior=load(output,index,'actual')
      assert.equal(prior.meta.input,input)
      assert.deepEqual(prior.meta.policy,policy)
      continue
    }
    const answers=[]
    for(const row of rows){
      assert.deepEqual(Object.keys(row).sort(),['bare','focus','id','scene','whole'])
      const {id,scene,focus,whole,bare}=row
      answers.push({id,whole:await execute(scene,focus,whole),bare:bare?await execute(scene,focus,bare):null})
    }
    assert.equal(input,hash(header(cache,index,'input')))
    const n=a=>answers.filter(t=>a(t.whole)).length
    store(output,index,'actual',{input,policy},answers)
    console.log(stage,variant,index,answers.length,'invoked',n(r=>r.invoked),'clean',n(r=>r.clean),
      'failed',n(r=>r.failure),'bare',answers.filter(r=>r.bare?.invoked).length)
  }
}finally{await model.close?.();await runtime.lib.close();await close()}
