// Reliability of the path that produced yesterday's and today's answers.
// Reference effects are evaluated only after the selected policy returns.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {gunzipSync,gzipSync} from 'node:zlib'
import {board,reference,grade} from '../decomposition90/grade.mjs'
import {installCircuits} from '../../../../../../wireVM-webmeet/models/common/circuit-policy.mjs'
import {sentences} from '../../../../../../wireVM-webmeet/models/common/training/translate.mjs'
import {start} from '../../../../../../wireVM-webmeet/wireVMTools/diagram/scene.mjs'
import {loadCandidate} from '../../../../../../wireVM-webmeet/tools/simulation/load.mjs'
import {close,readerId} from '../../../../../../wireVM-webmeet/tools/simulation/contrasts74/reader.mjs'

const [stage,suite,variant,group='all']=process.argv.slice(2)
assert(['independent','dependent','controls'].includes(suite))
assert(/^[a-z]+[0-9]+$/.test(stage))
assert(['boundary92','goals95'].includes(variant))
const trials=['original','rekey','rotate','aliases'].filter(t=>group==='all'||group===t)
assert(trials.length>0)
const vm=new URL('../../../../../../wireVM-webmeet/',import.meta.url)
const root=new URL('../../../',import.meta.url)
const read=path=>readFileSync(new URL(path,root))
const hash=b=>createHash('sha256').update(b).digest('hex')
const parse=s=>s.toString().trimEnd().split('\n').map(JSON.parse)
const inputs={}
for(const key of new Set(trials.map(t=>t==='aliases'?'stability97':'decomposition90'))){
  const cases=read('cases/context/'+key+'/'+suite+'.jsonl')
  const path='results/context/'+key+'/reader/'+suite
  const header=JSON.parse(read(path+'.json'))
  const body=gunzipSync(read(path+'.jsonl.gz'))
  assert.equal(hash(cases),header.cases)
  assert.equal(hash(body),header.raw)
  assert.deepEqual(header.reader,readerId)
  inputs[key]={cases:parse(cases),readings:parse(body),header}
  assert.equal(inputs[key].cases.length,100)
  assert.equal(inputs[key].readings.length,100)
}
const exportPath='models/wireVSS/weights/candidates/mass38/wireVSS-mass38-'+stage+'-731'
const archive=new URL(exportPath+'.zip',vm)
const weights=hash(readFileSync(archive))
assert.equal(weights,JSON.parse(readFileSync(new URL(exportPath+'.json',vm))).sha256)
const gate='tools/simulation/'+variant+'/project.mjs'
const projection=await import(new URL(gate,vm))
const project=projection.project
assert.equal(typeof project,'function')
const files=['models/common/circuit-policy.mjs','models/common/circuits.mjs','models/common/circuit-link.mjs',
  'models/common/training/translate.mjs','models/common/editor-execution.mjs','models/common/exchanges.mjs',
  'wireVMTools/diagram/parameters/target.mjs','wireVMTools/diagram/draw.mjs','wireVMTools/diagram/lookup.mjs',
  'tools/simulation/load.mjs',gate,...Object.keys(projection.sources)]
const sources=Object.fromEntries(files.map(k=>[k,hash(readFileSync(new URL(k,vm)))]))
const summary={stage,suite,variant,weights,sources,
  grader:hash(read('scripts/context/decomposition90/grade.mjs')),runner:hash(readFileSync(import.meta.filename))}
const out=new URL('results/context/stability97/'+stage+'/'+variant+'/',root)
mkdirSync(out,{recursive:true})
const path=(condition,ext)=>new URL(suite+'-'+condition+ext,out)
for(const t of trials)assert(!existsSync(path(t,'.json'))&&!existsSync(path(t,'.jsonl.gz')))
const {model,runtime}=await loadCandidate('wireVSS',archive,undefined,undefined,{reusePrefix:false,circuits:false})
assert(!model.circuitPolicy)
assert(runtime.host.sourceOrder&&runtime.host.discussionFocus&&runtime.host.partialResults)
summary.rules=Object.keys(runtime.host.parameterRules).filter(k=>runtime.host.parameterRules[k]).sort()
assert.deepEqual(summary.rules,['arrow','name','property','size'])
installCircuits(model,project)

function init(labels,condition){
  if(condition!=='rotate'&&condition!=='rekey')return board(labels)
  assert(labels.length>1&&new Set(labels).size===labels.length)
  const next=board([...labels.slice(1),labels[0]])
  if(condition==='rekey'){
    // Keep the exact visible geometry and layout order, independently
    // change the creation order, IDs and the order of stored objects.
    const prev=board(labels)
    const get=name=>next.objects.find(o=>o.label===name)
    for(const {label,x,y,id} of prev.objects){
      const obj=get(label)
      assert.notEqual(obj.id,id)
      Object.assign(obj,{x,y})
    }
    next.layout.order=labels.map(name=>get(name).id)
    const display=s=>s.layout.order.map(key=>{
      const {id,...item}=s.objects.find(o=>o.id===key)
      return item
    })
    assert.deepEqual(display(next),display(prev))
  }
  return next
}

async function visitor(scene,input){
  const state=start(structuredClone(scene))
  const before=performance.now()
  try{
    const {syntax,sourceOrder,error}=structuredClone(input)
    if(error)throw Error(error)
    const r=await model.run(runtime,state,sentences(syntax,sourceOrder))
    const active=r.error?state:r.session
    const steps=(r.circuits??[r]).map(({calls,decisions,receipts,partial,interrupted,error,response})=>
      ({calls,decisions,receipts,partial,interrupted,error,response}))
    const invoked=steps.length>0&&steps.every(t=>t.decisions>0)
    const clean=!!invoked&&!r.error&&steps.every(t=>!t.error&&!t.partial&&!t.interrupted)
    return {ms:performance.now()-before,steps,scene:active.scene,error:r.error,answer:r.presentation?.text,
      links:r.links,turn:active.index/2,focus:active.focus,undo:active.back.length,invoked,clean}
  }catch(e){
    return {failure:e.message,scene:state.scene,steps:[],invoked:false,clean:false}
  }
}
try{
  for(const condition of trials){
    const {cases,readings,header}=inputs[condition==='aliases'?'stability97':'decomposition90']
    const data=[]
    for(const [i,q] of cases.entries()){
      const {whole,id}=readings[i]
      assert.equal(q.id,id)
      const before=init(q.board,condition)
      const actual=await visitor(before,whole)
      const expected=reference(runtime.host,structuredClone(before),q.effects)
      const report=grade(before,actual.scene,expected)
      data.push({id,before,effects:q.effects,expected:expected.target,...actual,...report,
        success:actual.clean&&report.exact})
      if(data.length%25===0)console.log(variant,suite,condition,data.length)
    }
    const body=data.map(q=>JSON.stringify(q)+'\n').join('')
    const stats={...summary,condition,reader:readerId,cases:header.cases,readings:header.raw,raw:hash(body),
      n:data.length,success:data.filter(t=>t.success).length,notInvoked:data.filter(t=>!t.invoked).length,
      unexpected:data.filter(t=>t.unexpected.length).length}
    writeFileSync(path(condition,'.jsonl.gz'),gzipSync(body),{flag:'wx'})
    writeFileSync(path(condition,'.json'),JSON.stringify(stats,null,2)+'\n',{flag:'wx'})
    console.log(condition,stats.success,stats.notInvoked)
  }
}finally{await model.close?.();await runtime.lib.close();await close()}
