// Pointer-only diagnostic. No predicted operation is executed or counted as a finished turn.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {join,dirname} from 'node:path'
import {request} from '../../../../../wireVM-webmeet/wireVMTools/common/inference.mjs'
import {start,initial} from '../../../../../wireVM-webmeet/wireVMTools/diagram/scene.mjs'
import {sentences} from '../../../../../wireVM-webmeet/models/common/training/translate.mjs'
import {policyConfig} from '../../../../../wireVM-webmeet/models/profiling/interview/policy-config.mjs'
import {loadCandidate} from '../../../../../wireVM-webmeet/tools/simulation/load.mjs'
import {openModel,dataset} from '../../../../../wireVM-webmeet/models/common/release.mjs'
import {policy} from '../../../../../wireVM-webmeet/tools/simulation/arms.mjs'

const sha=x=>createHash('sha256').update(x).digest('hex')
const hash=x=>sha(JSON.stringify(x))
const plan=await readFile(new URL('../../results/context/visitors/preregistration.md',import.meta.url),'utf8')
assert.equal(sha(plan),'c296ad88baeb828e13e7e2a70b892e951f56364efed41ee387739a35c83e901f')
const hashes=Object.fromEntries([...plan.matchAll(/^\| (.+?) \| ([a-f0-9]{64}) \|$/gm)].map(m=>[m[1],m[2]]))
async function data(id){
  const key='development/'+id+'.jsonl'
  const raw=await readFile(join(dataset,'datasets/profiling/interview-v6',key))
  assert.equal(sha(raw),hashes[key])
  return raw.toString().trim().split('\n').map(JSON.parse)
}
const bank=policyConfig.bank,people=await data('balanced'),readings=await data('readings/rvss')
const inputs=people.map(({id,turns},i)=>{
  const row=readings[5*i]
  assert(row.id===id&&row.turn===1)
  const q=bank.find(a=>a.id===turns[0].axis)
  assert.equal(turns[0].question,q.question)
  return {id,q,syntax:row.syntax,key:row.input}
})
assert.equal(inputs.length,108)
for(const q of bank)assert.equal(inputs.filter(r=>r.q.id===q.id).length,2)
const ask={type:'tool.profile-ask',args:{action:'action.continue'}}
const depths=[0,4,5,9,14]
function priorRows(item){
  const order=inputs.filter(r=>r.syntax&&r.q.id!==item.q.id).map(r=>[hash([731,item.id,r.id]),r]).sort()
  const unique=new Map(order.map(([,r])=>[r.q.id,r]))
  return [...unique.values()].slice(0,depths.at(-1))
}
async function setup(runtime,available,item,depth){
  const earlier=priorRows(item).slice(0,depth)
  const path=[...earlier,item]
  const tools=runtime.interview
  available.splice(0,available.length,path[0].q)
  const {world}=tools.execute(tools.initial,0,[],[ask])
  let state={...start(initial([])),interview:world,interviewView:tools.snapshot(world)}
  for(const [i,prev] of earlier.entries()){
    const open=state.interviewView.questions.at(-1)
    assert(open.status===null&&open.prompt===prev.q.question)
    available.splice(0,available.length,path[i+1].q)
    const tx=request(runtime,state,sentences(prev.syntax))
    await tx.step({type:'tool.profile-close',args:{question:open.id,status:'status.answered'}})
    await tx.step(ask)
    state=tx.finish().session
  }
  assert.equal(state.interviewView.questions.length,depth+1)
  assert.equal(state.interviewView.questions.at(-1).prompt,item.q.question)
  assert.equal(state.interviewHistory?.length??0,depth)
  return {state,earlier:earlier.map(r=>r.id)}
}

const [mode,archive,output,shard='0/1']=process.argv.slice(2)
const dry=mode==='check'
const [part,n]=shard.split('/').map(Number)
assert(Number.isInteger(part)&&part>=0&&Number.isInteger(n)&&n>part)
const available=[]
if(!dry)assert(['toolVSS','wireVSS'].includes(mode)&&output.endsWith('.jsonl'))
async function open(){
  if(!dry)return loadCandidate(mode,archive,available)
  const {runtime}=await openModel('wireVSS',{weights:false,observer:'typed'})
  return {runtime:await policy(runtime,'frozen',available)}
}
const {runtime,model}=await open()
const weights=dry?null:sha(await readFile(archive))
const code=sha(await readFile(import.meta.filename))
let rows=0,maxPositions=0
try{
  if(!dry){
    await mkdir(dirname(output),{recursive:true})
    await writeFile(output,'',{flag:'wx'})
  }
  for(const [i,item] of inputs.entries()){
    if(i%n!==part)continue
    for(const depth of depths){
      const {state,earlier}=await setup(runtime,available,item,depth)
      const q=state.interviewView.questions.at(-1)
      const variants={intact:state}
      if(depth===5){
        variants.withoutHistory={...state,interviewHistory:[]}
        variants.reversed={...state,interviewHistory:state.interviewHistory.toReversed()}
      }
      let positions
      for(const [variant,s] of Object.entries(variants)){
        const row={id:item.id,input:item.key,axis:item.q.id,depth,earlier,variant,open:q.id,mode,weights,code,shard}
        if(!item.syntax)row.outcome='readerFailure'
        else{
          const tx=request(runtime,s,sentences(item.syntax))
          row.positions=tx.enc.features.length
          if(variant==='intact')positions=row.positions
          if(variant==='reversed')assert.equal(positions,row.positions)
          maxPositions=Math.max(maxPositions,row.positions)
          if(!dry){
            const t=performance.now()
            try{
              row.first=model.begin()(tx.enc)??null
              const first=row.first
              row.outcome=!first?'stop':first.type!=='tool.profile-close'?'other':
                first.args.question===q.id?'open':s.interviewView.questions.some(x=>x.id===first.args.question)?'old':'invalid'
            }catch(e){row.outcome='failed';row.error=e.message}
            row.ms=performance.now()-t
          }
        }
        rows++
        if(!dry)await writeFile(output,JSON.stringify(row)+'\n',{flag:'a'})
      }
    }
  }
  if(!dry)assert.equal(sha(await readFile(archive)),weights)
  console.log({shard,mode,weights,rows,maxPositions})
}finally{await runtime.lib.close()}
