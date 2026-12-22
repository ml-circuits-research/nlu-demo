// A supplied close and observation axis are a measurement, never an executable prediction.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFile,open,mkdir} from 'node:fs/promises'
import {join} from 'node:path'
import {request} from '../../../../../wireVM-webmeet/wireVMTools/common/inference.mjs'
import {start,initial} from '../../../../../wireVM-webmeet/wireVMTools/diagram/scene.mjs'
import {sentences} from '../../../../../wireVM-webmeet/models/common/training/translate.mjs'
import {policyConfig} from '../../../../../wireVM-webmeet/models/profiling/interview/policy-config.mjs'
import {loadCandidate} from '../../../../../wireVM-webmeet/tools/simulation/load.mjs'
import {dataset} from '../../../../../wireVM-webmeet/models/common/release.mjs'

const [mode,arm]=process.argv.slice(2)
assert(['target','values','pointer'].includes(arm)&&['toolVSS','wireVSS'].includes(mode))
const family=arm==='target'?'consensus-v1':'input-v1'
const name=[mode,arm,mode==='wireVSS'?'copied':'sum'].join('-')
const archive=join(dataset,'../wireVM-webmeet/models',mode,'weights/candidates',family,name+'.zip')
const digest=value=>createHash('sha256').update(value).digest('hex')
const hash=value=>digest(JSON.stringify(value))
const folder=new URL('../../results/context/history-direction/',import.meta.url)
const info={mode,arm,name,code:digest(await readFile(import.meta.filename)),weights:digest(await readFile(archive))}
const lines=data=>data.toString().trim().split('\n').map(JSON.parse)
const development=join(dataset,'datasets/profiling/interview-v6/development')
const visitors=await readFile(join(development,'balanced.jsonl'))
const readings=await readFile(join(development,'readings/rvss.jsonl'))
assert.equal(digest(visitors),'0bcce6eedd0b2c9804588daf4067870c4d0429fc52ee657b8102051ce3a38fe2')
assert.equal(digest(readings),'9e9d92e06b51ad492a6b672c9c6a271df92a6fb043853c5e923cb53fcabab90b')
const rows=lines(readings)
const people=lines(visitors).map(({id,turns},i)=>{
  const {syntax,input,turn,id:who}=rows[5*i]
  assert(turn===1&&id===who)
  const q=policyConfig.bank.find(a=>a.id===turns[0].axis)
  assert.equal(q.question,turns[0].question)
  return {id,syntax,input,q}
})
assert.equal(people.length,108)
function earlier(item){
  const order=people.filter(r=>r.syntax&&r.q.id!==item.q.id).map(r=>[hash([731,item.id,r.id]),r]).sort()
  return [...new Map(order.map(([,r])=>[r.q.id,r])).values()].slice(0,5)
}
const ask={type:'tool.profile-ask',args:{action:'action.continue'}}
const close=q=>({type:'tool.profile-close',args:{question:q.id,status:'status.answered'}})
const available=[]
let focus,logits
function trace(){}
trace.inspect=get=>{
  logits=['tool.profile-observe','tool.profile-infer'].map(head=>get(head,'score','axis.'+focus))
}
const {runtime,model}=await loadCandidate(mode,archive,available,trace)
const tools=runtime.interview
async function prepare(path){
  available.splice(0,available.length,path[0].q)
  const {world}=tools.execute(tools.initial,0,[],[ask])
  let state={...start(initial([])),interview:world,interviewView:tools.snapshot(world)}
  for(const [i,past] of path.slice(0,-1).entries()){
    available.splice(0,available.length,path[i+1].q)
    const q=state.interviewView.questions.at(-1)
    assert(q.prompt===past.q.question&&q.status===null)
    const tx=request(runtime,state,sentences(past.syntax))
    await tx.step(close(q))
    await tx.step(ask)
    state=tx.finish().session
  }
  assert.equal(state.interviewView.questions.length,path.length)
  assert.equal(state.interviewHistory?.length??0,path.length-1)
  return state
}
async function inspect(item,state){
  if(!item.syntax)return null
  const q=state.interviewView.questions.at(-1)
  assert(q.prompt===item.q.question&&q.status===null)
  const tx=request(runtime,state,sentences(item.syntax))
  const record={question:q.id,world:hash(tx.stateWires),reading:hash(tx.inputWires),
    positions:tx.enc.features.length,markers:hash(tx.markers)}
  await tx.step(close(q))
  focus=item.q.id
  logits=null
  try{model.begin()(tx.enc)}catch(e){record.error=e.message}
  assert(logits||record.error)
  return {...record,logits}
}
await mkdir(folder,{recursive:true})
const file=await open(new URL(name+'.jsonl',folder),'wx')
try{
  for(const [i,item] of people.entries()){
    const past=earlier(item)
    const fresh=await inspect(item,await prepare([item]))
    const s=await prepare([...past,item])
    const omitted=await inspect(item,{...s,interviewHistory:[]})
    const intact=await inspect(item,s)
    const reversed=await inspect(item,{...s,interviewHistory:s.interviewHistory.toReversed()})
    if(item.syntax){
      for(const k of ['world','reading','question']){
        assert.equal(omitted[k],intact[k])
        assert.equal(reversed[k],intact[k])
      }
      assert.equal(reversed.positions,intact.positions)
      assert.notEqual(reversed.markers,intact.markers)
    }
    await file.writeFile(JSON.stringify({...info,id:item.id,input:item.input,axis:item.q.id,
      earlier:past.map(r=>r.id),fresh,omitted,intact,reversed})+'\n')
    if(!(i%10))console.log(name,i)
  }
}finally{await file.close();await runtime.lib.close()}
