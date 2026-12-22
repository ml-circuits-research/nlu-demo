// Run through pworker. The policy sees a state and rVSS input. Only grade sees the goals.
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
import {board,rubric,grade} from './grade.mjs'
import {loadCandidate} from '../../../../../../../wireVM-webmeet/tools/simulation/load.mjs'
import {sentences} from '../../../../../../../wireVM-webmeet/models/common/training/translate.mjs'
import {request} from '../../../../../../../wireVM-webmeet/wireVMTools/common/inference.mjs'
import {start} from '../../../../../../../wireVM-webmeet/wireVMTools/diagram/scene.mjs'
import {get} from '../../../../../../../wireVM-webmeet/wireVMTools/common/wires.mjs'
import {aligned,close,readerId} from '../../../../../../../wireVM-webmeet/tools/simulation/contrasts74/reader.mjs'
const [stage,suite,setting='off']=process.argv.slice(2)
const fixtures={size:'d92139c48da34677ff263e18ea76965389f75c734b6700c7692315e3ac1f8a11',
  arrow:'d03711493301c45048729092ea6f47d4d3edc3e0550964fbc4224a44caf04d5e',
  properties:'f0da15baab05f51f201e9cae94fd929baec3c75328dc2fc2f44303f45b8c859f'}
assert(Object.hasOwn(fixtures,suite)&&/^[a-z]+[0-9]+$/.test(stage))
const rules=setting==='off'?[]:setting.split('-')
assert(rules.every(k=>['size','property','name','arrow','lookup'].includes(k)))
const base=new URL('../../../',import.meta.url)
const hash=bytes=>createHash('sha256').update(bytes).digest('hex')
const bytes=readFileSync(new URL('cases/context/parameters79/'+suite+'.jsonl',base))
assert.equal(hash(bytes),fixtures[suite])
const items=bytes.toString().trim().split('\n').map(JSON.parse)
assert.equal(new Set(items.map(r=>r.id)).size,100)
const out=new URL('results/context/parameters79/'+stage+'/'+setting+'/',base)
const target=ext=>new URL(suite+ext,out)
assert(!existsSync(target('.jsonl.gz')))
const archive=new URL('../../../../../../../wireVM-webmeet/models/wireVSS/weights/candidates/mass38/wireVSS-mass38-'+stage+'-731.zip',import.meta.url)
const weights=hash(readFileSync(archive))
const meta=JSON.parse(readFileSync(new URL(archive.href.slice(0,-4)+'.json')))
assert.equal(meta.sha256,weights)
const {runtime,model}=await loadCandidate('wireVSS',archive,undefined,undefined,
  {reusePrefix:false,acknowledgement:true,partialResults:true,discussionFocus:true})
runtime.host.parameterRules=Object.fromEntries(rules.map(k=>[k,true]))
const log=[]
async function predict(scene,focus,say){
  const state=start(scene)
  if(focus!==null)state.focus=scene.objects[focus].id
  const begin=performance.now()
  let reading
  try{reading=await aligned(say)}
  catch(e){return {answer:{session:state,calls:[],error:e.message,decisions:0},readerError:e.message}}
  const ready=performance.now()
  const tx=request(runtime,state,sentences(reading.syntax,reading.sourceOrder))
  const input=hash(JSON.stringify([tx.enc.features,tx.enc.handles]))
  const values=new Map(tx.inputWires.filter(w=>w.type==='vm.value').map(w=>[w.id,get(w,'text')]))
  const answer=await tx.predict(model)
  const elapsed=performance.now()-begin
  const hints=answer.calls.map(c=>Object.fromEntries(Object.entries(c.args).map(([k,v])=>[k,values.get(v)??v])))
  return {input,hints,answer,reading,elapsed,readMs:ready-begin}
}
try{
  const boards=items.map(r=>board(r.objects))
  const expected=items.map((r,i)=>{
    try{return rubric(runtime.host,boards[i],r.goals)}catch(e){throw new Error(r.id+': '+e.message,{cause:e})}
  })
  for(const [i,row] of items.entries()){
    const before=boards[i]
    const orig=hash(JSON.stringify(before))
    const {answer,...record}=await predict(before,row.focus,row.text)
    assert.equal(hash(JSON.stringify(before)),orig)
    const {id,category,goals,ambiguous}=row
    const {session,decisions,calls,error,receipts,response,interrupted}=answer
    const result=grade(before,answer,expected[i],ambiguous)
    log.push({id,category,actions:goals.map(g=>g.action),ambiguous:!!ambiguous,orig,...record,
      decisions,calls,error,receipts,response,interrupted,after:session.scene,pending:session.pending,
      result})
    if(log.length%25===0)console.log(stage,suite,setting,log.length)
  }
}finally{await runtime.lib.close();await close()}
const raw=log.map(r=>JSON.stringify(r)+'\n').join('')
const flags=log.map(r=>r.result)
const count=p=>flags.filter(p).length
const metaOut={mode:'wireVSS',stage,weights,suite,setting,readerId,
  script:hash(readFileSync(new URL(import.meta.url))),grader:hash(readFileSync(new URL('grade.mjs',import.meta.url))),
  fixtures:hash(bytes),raw:hash(raw),options:{sourceOrder:!!runtime.host.sourceOrder,discussionFocus:true,partialResults:true},
  invoked:log.filter(x=>x.decisions>0).length,messages:count(r=>r.hits.length),exact:count(r=>r.exact),
  requested:flags.reduce((n,r)=>n+r.hits.length,0),succeeded:flags.reduce((n,r)=>n+r.hits.filter(Boolean).length,0),
  unrequested:count(r=>r.extra.length),wrong:count(r=>r.wrong.length),
  changedWithoutRequest:count(r=>!r.hits.length&&r.changed),asked:count(r=>r.asked),
  ambiguous:log.filter(x=>x.ambiguous).length,clarified:count(r=>r.clarified),refused:count(r=>r.refused)}
mkdirSync(out,{recursive:true})
writeFileSync(target('.jsonl.gz'),gzipSync(raw),{flag:'wx'})
writeFileSync(target('.json'),JSON.stringify(metaOut,null,2)+'\n',{flag:'wx'})
console.log(metaOut)
