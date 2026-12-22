// Capture numeric snapshots only. Predictions are never replaced or corrected.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFile,open,mkdir} from 'node:fs/promises'
import {join,dirname} from 'node:path'
import {gunzipSync} from 'node:zlib'
import {dataset} from '../../../../../wireVM-webmeet/models/common/release.mjs'
import {request} from '../../../../../wireVM-webmeet/wireVMTools/common/inference.mjs'
import {start,initial} from '../../../../../wireVM-webmeet/wireVMTools/diagram/scene.mjs'
import {sentences} from '../../../../../wireVM-webmeet/models/common/training/translate.mjs'
import {policyConfig} from '../../../../../wireVM-webmeet/models/profiling/interview/policy-config.mjs'
import {loadCandidate} from '../../../../../wireVM-webmeet/tools/simulation/load.mjs'

const [name,archive,source,shard,out]=process.argv.slice(2)
const mode=name.split('-')[0],sha=x=>createHash('sha256').update(x).digest('hex')
const lines=bytes=>bytes.toString().trimEnd().split('\n').map(JSON.parse)
const [part,total]=shard.split('/').map(Number)
assert(Number.isInteger(part)&&Number.isInteger(total)&&part>=0&&part<total)
assert(['train','development'].includes(source))
const folder=new URL('../../results/context/consensus-v1/visitors/',import.meta.url)
const prior=await readFile(new URL(name+'.jsonl',folder))
const manifest=JSON.parse(await readFile(new URL(name+'.summary.json',folder)))
assert.equal(sha(prior),manifest.results)
assert.equal(sha(await readFile(archive)),manifest.weights)
const dir=join(dataset,'datasets/common/simulation/batches/consensus-v1')
const raw=gunzipSync(await readFile(join(dir,'records.jsonl.gz')))
assert.equal(sha(raw),JSON.parse(await readFile(join(dir,'manifest.json'))).sha256)
const train=lines(raw)
const dev=join(dataset,'datasets/profiling/interview-v6/development')
const plan=await readFile(join(dev,'balanced.jsonl'))
const readings=await readFile(join(dev,'readings/rvss.jsonl'))
assert.equal(sha(plan),'0bcce6eedd0b2c9804588daf4067870c4d0429fc52ee657b8102051ce3a38fe2')
assert.equal(sha(readings),'9e9d92e06b51ad492a6b672c9c6a271df92a6fb043853c5e923cb53fcabab90b')
const cases=lines(plan),saved=lines(prior),inputs=lines(readings)
const bank=policyConfig.bank,byAxis=new Map(bank.map(q=>[q.id,q]))
const byPrompt=new Map(bank.map(q=>[q.question,q]))
const available=[],snapshots=[]
const heads=['tool.profile-observe','tool.profile-infer']
const observed=(c,q)=>heads.includes(c.type)&&c.args.axis==='axis.'+q.id
const ask={type:'tool.profile-ask',args:{action:'action.continue'}}
const close=q=>({type:'tool.profile-close',args:{question:q.id,status:'status.answered'}})
let probe,inspect
function trace(){}
trace.snapshot=row=>{
  assert(row.length===192&&row.every(Number.isFinite))
  snapshots.push(Buffer.from(row.buffer,row.byteOffset,row.byteLength).toString('base64'))
}
trace.inspect=get=>{
  if(probe)inspect=heads.map(head=>get(head,'score','axis.'+probe))
}
const {runtime,model}=await loadCandidate(mode,archive,available,trace)
const tools=runtime.interview
const metadata={mode,name,weights:manifest.weights,source,shard,code:sha(await readFile(import.meta.filename))}
await mkdir(dirname(out),{recursive:true})
const file=await open(out,'wx')
const put=item=>file.writeFile(JSON.stringify({...metadata,...item})+'\n')
function first(q){
  available.splice(0,available.length,q)
  const {world,question}=tools.execute(tools.initial,0,[],[ask])
  assert.equal(question,q.question)
  return {...start(initial([])),interview:world,interviewView:tools.snapshot(world)}
}
function snapshot(tx,q){
  snapshots.length=0
  probe=q.id
  inspect=null
  let issue=null
  try{model.begin()(tx.enc)}catch(e){issue=e.message}
  probe=null
  assert(inspect&&snapshots.length===1,issue)
  return {state:snapshots[0],logits:inspect,issue}
}
async function standard(q,syntax){
  const state=first(q)
  const tx=request(runtime,state,sentences(syntax))
  await tx.step(close(state.interviewView.questions[0]))
  return snapshot(tx,q)
}
async function fitRows(s,i){
  assert(s.accepted&&s.split==='train')
  let state=first(byPrompt.get(s.turns[0].open.prompt))
  for(const [j,t] of s.turns.entries()){
    const q=byPrompt.get(t.open.prompt)
    assert.equal(state.interviewView.questions.at(-1).prompt,q.question)
    const tx=request(runtime,state,sentences(t.syntax))
    available.splice(0,available.length,byPrompt.get(t.response))
    let sample
    for(const [k,{call}] of t.steps.entries()){
      if(observed(call,q)){
        assert(!sample)
        const expected=Math.sign(Number(call.args.score.slice(6))-3)
        if(expected)sample={i,j,input:sha(t.say),axis:q.id,expected,position:k,context:snapshot(tx,q)}
      }
      await tx.step(call)
    }
    const result=tx.finish()
    assert.equal(result.response,t.response)
    state=result.session
    if(sample)await put({...sample,standard:await standard(q,t.syntax)})
  }
  assert.equal(state.interview.toSOP(),s.final.profile)
}
async function evaluate(v,i){
  const r=saved[i]
  assert.equal(r.id,v.id)
  const entries=v.turns.map(x=>byAxis.get(x.axis))
  let state=first(entries[0]),blocked=false
  for(const [j,q] of entries.entries()){
    const row=inputs[5*i+j]
    const rec={i,j,input:row.input,axis:q.id,standard:null,context:null}
    assert(row.id===v.id&&row.turn===j+1)
    let status='blocked'
    if(!blocked&&!row.syntax){blocked=true;status='readerFailure'}
    if(!blocked){
      assert.equal(state.interviewView.questions.at(-1).prompt,q.question)
      const used=new Set(state.interviewView.questions.map(x=>x.axis))
      available.splice(0,available.length,...(j<4?[entries[j+1]]:bank.filter(x=>!used.has(x.id))))
      snapshots.length=0
      const result=await model.run(runtime,state,sentences(row.syntax))
      // Compare with archived predictions only after the new policy decision.
      assert.deepEqual(result.calls,r.turns[j].calls)
      if(result.error){status='rejected';blocked=true}
      else{
        status='committed'
        state=result.session
        assert.deepEqual(state.interviewView.axes,r.turns[j].axes)
        const k=result.calls.findIndex(c=>observed(c,q))
        if(k>=0){
          assert(snapshots[k])
          rec.context={state:snapshots[k]}
          rec.position=k
          rec.score=Number(result.calls[k].args.score.slice(6))
          assert.equal(rec.score,r.turns[j].score)
        }
        if(!result.interviewQuestion)blocked=true
      }
    }
    assert.equal(status,r.turns[j].status)
    if(row.syntax)rec.standard=await standard(q,row.syntax)
    await put({...rec,status,expected:v.turns[j].direction})
  }
}
try{
  const list=source==='train'?train:cases
  let count=0
  for(const [i,row] of list.entries())if(i%total===part){
    if(source==='train')await fitRows(row,i)
    else await evaluate(row,i)
    if(++count%10===0)console.log(name,source,shard,count)
  }
  console.log(name,source,shard,'completed',count)
}finally{await file.close();await runtime.lib.close()}
