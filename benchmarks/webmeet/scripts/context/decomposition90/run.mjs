// One pinned policy and frozen rVSS input. No retry, best-of selection or
// rule choosing an operation. The oracle receives boundaries only.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs'
import {gzipSync,gunzipSync} from 'node:zlib'
import {createHash} from 'node:crypto'
import {board,reference,grade} from './grade.mjs'
import {loadCandidate} from '../../../../../../wireVM-webmeet/tools/simulation/load.mjs'
import {sentences} from '../../../../../../wireVM-webmeet/models/common/training/translate.mjs'
import {start} from '../../../../../../wireVM-webmeet/wireVMTools/diagram/scene.mjs'
import {serialize} from '../../../../../../wireVM-webmeet/wireVMTools/common/wires.mjs'
import {close,readerId} from '../../../../../../wireVM-webmeet/tools/simulation/contrasts74/reader.mjs'

const [stage,suite,variant]=process.argv.slice(2)
assert(['independent','dependent','controls'].includes(suite))
assert(/^[a-z]+[0-9]+$/.test(stage)&&/^[a-z]+[0-9]*$/.test(variant))
const root=new URL('../../../',import.meta.url)
const read=p=>readFileSync(new URL(p,root))
const sha=bytes=>createHash('sha256').update(bytes).digest('hex')
const file='results/context/decomposition90/reader/'+suite
const meta=JSON.parse(read(file+'.json'))
const cases=read('cases/context/decomposition90/'+suite+'.jsonl')
const data=gunzipSync(read(file+'.jsonl.gz'))
assert.equal(meta.cases,sha(cases))
assert.equal(meta.raw,sha(data))
assert.deepEqual(readerId,meta.reader)
const labels=cases.toString().trimEnd().split('\n').map(JSON.parse)
const inputs=data.toString().trimEnd().split('\n').map(JSON.parse)
assert.equal(labels.length,inputs.length)
const archive=new URL('../../../../../../wireVM-webmeet/models/wireVSS/weights/candidates/mass38/wireVSS-mass38-'+stage+'-731.zip',import.meta.url)
const weights=sha(readFileSync(archive))
assert.equal(weights,JSON.parse(readFileSync(new URL(archive.href.slice(0,-4)+'.json'))).sha256)
const out=new URL('results/context/decomposition90/'+stage+'/'+variant+'/',root)
const dest=ext=>new URL(suite+ext,out)
assert(!existsSync(dest('.jsonl.gz')))
const {model,runtime}=await loadCandidate('wireVSS',archive,undefined,undefined,{reusePrefix:false})
assert(runtime.host.sourceOrder&&runtime.host.discussionFocus&&runtime.host.partialResults)
const rules=Object.keys(runtime.host.parameterRules).filter(k=>runtime.host.parameterRules[k]).sort()
assert.deepEqual(rules,['arrow','name','property','size'])
const study={stage,suite,variant,weights,cases:meta.cases,reader:meta.reader,readings:meta.raw,rules,
  grader:sha(readFileSync(new URL('grade.mjs',import.meta.url))),runner:sha(readFileSync(import.meta.filename))}
const asRows=reading=>sentences(reading.syntax,reading.sourceOrder)
const method=variant==='whole'?async r=>[asRows(r.whole)]:
  variant==='oracle'?async r=>r.slices.map(asRows):
  (await import('./variants.mjs')).probe(variant,study,asRows)
const expected=labels.map(q=>{
  try{return reference(runtime.host,board(q.board),q.effects)}
  catch(error){throw Error(q.id+': '+error.message)}
})
function receipt(result){
  const {calls,decisions,error,partial,receipts,interrupted,response,interviewQuestion}=result
  return {calls,decisions,error,partial,receipts,interrupted,response,interviewQuestion,
    observations:result.observations?.map(serialize),profile:result.session.interviewView,focus:result.session.focus,
    scene:result.session.scene,turn:result.session.index/2}
}
const logs=[]
async function execute(scene,input){
  let state=start(scene)
  const steps=[]
  const before=performance.now()
  let failure
  try{
    const units=await method(input)
    assert(units.length)
    for(const unit of units){
      const r=await model.run(runtime,state,unit)
      steps.push(receipt(r))
      if(!r.error)state=r.session
    }
  }catch(err){failure=err.message}
  return {steps,scene:state.scene,undo:state.back.length,failure,ms:performance.now()-before}
}
try{
  for(const [i,{id,whole,slices}] of inputs.entries()){
    const q=labels[i]
    assert.equal(id,q.id)
    const scene=board(q.board)
    // Neither oracle part count nor any target is visible to the other variants.
    const result=await execute(structuredClone(scene),variant==='oracle'?{slices}:{whole})
    const report=grade(scene,result.scene,expected[i])
    const invoked=result.steps.length>0&&result.steps.every(t=>t.decisions>0)
    const clean=invoked&&!result.failure&&result.steps.every(t=>!t.error&&!t.partial&&!t.interrupted)
    logs.push({id,effects:q.effects,relation:q.relation,before:scene,expected:expected[i].target,
      ...result,...report,invoked,clean,success:report.exact&&clean,
      newProfile:result.steps.some(s=>s.profile?.observations.length>0)})
    if(logs.length%25===0)console.log(suite,variant,logs.length)
  }
}finally{await model.close?.();await runtime.lib.close();await close()}
const raw=logs.map(v=>JSON.stringify(v)+'\n').join('')
const n=test=>logs.filter(test).length
const summary={...study,raw:sha(raw),n:logs.length,exact:n(r=>r.exact&&r.invoked),success:n(r=>r.success),
  requested:logs.flatMap(r=>r.hits).length,achieved:logs.flatMap(r=>r.hits).filter(Boolean).length,
  unexpected:n(r=>r.unexpected.length),newProfile:n(r=>r.newProfile),readerOrRuntimeFailures:n(r=>r.failure),
  uninvoked:n(r=>!r.invoked),partial:n(r=>!r.clean),sameCount:n(r=>r.steps.length===Math.max(1,r.effects.length)),
  totalRuns:logs.reduce((n,r)=>n+r.steps.length,0)}
mkdirSync(out,{recursive:true})
writeFileSync(dest('.jsonl.gz'),gzipSync(raw),{flag:'wx'})
writeFileSync(dest('.json'),JSON.stringify(summary,null,2)+'\n',{flag:'wx'})
console.log(summary)
