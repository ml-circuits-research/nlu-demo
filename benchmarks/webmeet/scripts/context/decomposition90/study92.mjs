// R92. Same archive, author-blind readings, grading and JSON records as
// assembly.mjs. Load only the optional projection explicitly requested.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs'
import {gunzipSync,gzipSync} from 'node:zlib'
import {createHash} from 'node:crypto'
import {board,reference,grade} from './grade.mjs'
import {installCircuits} from '../../../../../../wireVM-webmeet/models/common/circuit-policy.mjs'
import {syntaxCircuits} from '../../../../../../wireVM-webmeet/models/common/circuits.mjs'
import {loadCandidate} from '../../../../../../wireVM-webmeet/tools/simulation/load.mjs'
import {sentences} from '../../../../../../wireVM-webmeet/models/common/training/translate.mjs'
import {start} from '../../../../../../wireVM-webmeet/wireVMTools/diagram/scene.mjs'
import {serialize} from '../../../../../../wireVM-webmeet/wireVMTools/common/wires.mjs'
import {close,readerId} from '../../../../../../wireVM-webmeet/tools/simulation/contrasts74/reader.mjs'

const [stage,suite,variant]=process.argv.slice(2)
assert(['independent','dependent','controls'].includes(suite))
assert(/^[a-z]+[0-9]+$/.test(stage))
assert(['intact92','components92','lookup92','intactlookup92','boundary92','nominal92','parallel92'].includes(variant))
const root=new URL('../../../',import.meta.url)
const wire=new URL('../../../../../../wireVM-webmeet/',import.meta.url)
const folder='results/context/decomposition90/'
const file=folder+'reader/'+suite
const read=p=>readFileSync(new URL(p,root))
const sha=b=>createHash('sha256').update(b).digest('hex')
const meta=JSON.parse(read(file+'.json'))
const cases=read('cases/context/decomposition90/'+suite+'.jsonl')
const raw=gunzipSync(read(file+'.jsonl.gz'))
assert.equal(meta.cases,sha(cases))
assert.equal(meta.raw,sha(raw))
assert.deepEqual(meta.reader,readerId)
const rows=b=>b.toString().trimEnd().split('\n').map(JSON.parse)
const questions=rows(cases),inputs=rows(raw).map(({id,whole})=>({id,whole}))
assert.equal(inputs.length,questions.length)
assert.equal(inputs.length,100)
assert.equal(new Set(inputs.map(r=>r.id)).size,100)
const archive=new URL('models/wireVSS/weights/candidates/mass38/wireVSS-mass38-'+stage+'-731.zip',wire)
const weights=sha(readFileSync(archive))
assert.equal(weights,JSON.parse(readFileSync(new URL(archive.href.slice(0,-4)+'.json'))).sha256)
const out=new URL(folder+stage+'/'+variant+'/',root)
const path=ext=>new URL(suite+ext,out)
assert(!existsSync(path('.jsonl.gz'))&&!existsSync(path('.json')))
const intact=variant==='intact92'||variant==='intactlookup92'
const lookup=variant==='lookup92'||variant==='intactlookup92'
const assets=['models/common/circuits.mjs','models/common/circuit-policy.mjs','models/common/circuit-link.mjs',
  'models/common/editor-execution.mjs','models/common/exchanges.mjs','models/common/training/translate.mjs',
  'wireVMTools/diagram/parameters/anaphora.mjs','wireVMTools/diagram/parameters/references.mjs',
  'wireVMTools/diagram/parameters/scope.mjs','wireVMTools/diagram/parameters/book.mjs',
  'wireVMTools/diagram/draw.mjs','wireVMTools/diagram/lookup.mjs','tools/simulation/load.mjs']
let projector=syntaxCircuits,source='models/common/circuits.mjs',extra={}
if(variant==='boundary92'){
  source='tools/simulation/boundary92/project.mjs'
  const module=await import(new URL(source,wire))
  projector=module.default
  extra=module.sources??{}
}else if(variant==='nominal92'||variant==='parallel92'){
  source='tools/simulation/partitions92/project.mjs'
  projector=(await import(new URL(source,wire)))[variant]
}
assert.equal(typeof projector,'function')
const sources=Object.fromEntries([...new Set([...assets,source])].map(k=>[k,sha(readFileSync(new URL(k,wire)))]))
const {model,runtime}=await loadCandidate('wireVSS',archive,undefined,undefined,{reusePrefix:false,circuits:false})
assert(runtime.host.sourceOrder&&runtime.host.discussionFocus&&runtime.host.partialResults)
assert(!model.circuitPolicy)
const activeRules=()=>Object.keys(runtime.host.parameterRules).filter(k=>runtime.host.parameterRules[k]).sort()
assert.deepEqual(activeRules(),['arrow','name','property','size'])
if(lookup)runtime.host.parameterRules.lookup=true
if(!intact)installCircuits(model,projector)
const rules=activeRules()
assert.deepEqual(rules,lookup?['arrow','lookup','name','property','size']:['arrow','name','property','size'])
const study={stage,suite,variant,weights,cases:meta.cases,reader:meta.reader,readings:meta.raw,rules,
  grader:sha(readFileSync(new URL('grade.mjs',import.meta.url))),runner:sha(readFileSync(import.meta.filename)),
  assembly:sha(readFileSync(new URL('assembly.mjs',import.meta.url))),sources,
  projector:intact?null:{source,digest:sources[source],extra},mode:model.mode,condition:runtime.inputCondition,
  nominalSpans:!!runtime.host.nominalSpans,segmentValues:!!runtime.host.segmentValues,
  endpointHints:!!runtime.host.endpointHints,connectHints:!!runtime.host.connectHints}
const receipt=({calls,decisions,error,partial,receipts,interrupted,response,observations,interviewQuestion,turn})=>
  ({calls,decisions,error,partial,receipts,interrupted,response,observations:observations.map(serialize),interviewQuestion,turn})
async function execute(scene,whole){
  const before=performance.now(),state=start(scene)
  try{
    const r=await model.run(runtime,state,sentences(whole.syntax,whole.sourceOrder))
    const active=r.error?state:r.session
    return {ms:performance.now()-before,steps:(r.circuits??[r]).map(receipt),scene:active.scene,
      profile:active.interviewView,turn:active.index/2,focus:active.focus,undo:active.back.length,
      error:r.error,answer:r.presentation?.text,links:r.links,receipts:r.receipts}
  }catch(err){
    return {ms:performance.now()-before,steps:[],scene:state.scene,failure:err.message}
  }
}
const logs=[]
try{
  for(const [i,{id,whole}] of inputs.entries()){
    const q=questions[i]
    assert.equal(q.id,id)
    const scene=board(q.board)
    const expected=reference(runtime.host,structuredClone(scene),q.effects)
    const result=await execute(structuredClone(scene),whole)
    const report=grade(scene,result.scene,expected)
    const invoked=result.steps.length>0&&result.steps.every(t=>t.decisions>0)
    const clean=invoked&&!result.failure&&!result.error&&result.steps.every(t=>!t.error&&!t.partial&&!t.interrupted)
    logs.push({id,effects:q.effects,relation:q.relation,before:scene,expected:expected.target,
      ...result,...report,invoked,clean,success:report.exact&&clean,newProfile:!!result.profile?.observations.length})
    if(logs.length%25===0)console.log(stage,suite,variant,logs.length)
  }
}finally{await model.close?.();await runtime.lib.close();await close()}
const data=logs.map(v=>JSON.stringify(v)+'\n').join('')
const n=test=>logs.filter(test).length
const summary={...study,raw:sha(data),n:logs.length,exact:n(r=>r.exact&&r.invoked),success:n(r=>r.success),
  requested:logs.flatMap(r=>r.hits).length,achieved:logs.flatMap(r=>r.hits).filter(Boolean).length,
  unexpected:n(r=>r.unexpected.length),newProfile:n(r=>r.newProfile),readerOrRuntimeFailures:n(r=>r.failure),
  uninvoked:n(r=>!r.invoked),partial:n(r=>!r.clean),sameCount:n(r=>r.steps.length===Math.max(1,r.effects.length)),
  totalRuns:logs.reduce((n,r)=>n+r.steps.length,0)}
mkdirSync(out,{recursive:true})
writeFileSync(path('.jsonl.gz'),gzipSync(data),{flag:'wx'})
writeFileSync(path('.json'),JSON.stringify(summary,null,2)+'\n',{flag:'wx'})
console.log(summary)
