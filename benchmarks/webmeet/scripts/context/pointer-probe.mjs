// Development only. Numeric readout after a known prefix. No observation is executed.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFile,open,mkdir} from 'node:fs/promises'
import {dirname,join} from 'node:path'
import {dataset} from '../../../../../wireVM-webmeet/models/common/release.mjs'
import {request} from '../../../../../wireVM-webmeet/wireVMTools/common/inference.mjs'
import {start,initial} from '../../../../../wireVM-webmeet/wireVMTools/diagram/scene.mjs'
import {sentences} from '../../../../../wireVM-webmeet/models/common/training/translate.mjs'
import {policyConfig} from '../../../../../wireVM-webmeet/models/profiling/interview/policy-config.mjs'
import {loadCandidate} from '../../../../../wireVM-webmeet/tools/simulation/load.mjs'

const [mode,path,out]=process.argv.slice(2)
const sha=x=>createHash('sha256').update(x).digest('hex')
const weights=sha(await readFile(path))
const code=sha(await readFile(import.meta.filename))
const bank=policyConfig.bank
const dev=join(dataset,'datasets/profiling/interview-v6/development')
async function data(path,digest){
  const bytes=await readFile(path)
  assert.equal(sha(bytes),digest)
  return bytes.toString().trimEnd().split('\n').map(JSON.parse)
}
const first=await data(join(dev,'balanced.jsonl'),'0bcce6eedd0b2c9804588daf4067870c4d0429fc52ee657b8102051ce3a38fe2')
const readings=await data(join(dev,'readings/rvss.jsonl'),'9e9d92e06b51ad492a6b672c9c6a271df92a6fb043853c5e923cb53fcabab90b')
const pairs=await data(new URL('../../cases/context/lengths/paired.jsonl',import.meta.url),'37c7dde241be134dbcab89533cdb42b803b9f229e84a49ffab743d94e3cb86e2')
const texts=await data(new URL('../../results/context/lengths/pairs/readings.jsonl',import.meta.url),'2621a8a86060ff02788b3e7d1a8fb2ca7c430311219665121c2ff536c90a4a3e')
const trials=first.map(({id,turns},i)=>{
  const row=readings[5*i]
  assert(row.id===id&&row.turn===1)
  return {id,kind:'scheduled',...turns[0],reading:row}
})
for(const [i,{id,axis,direction,question,...text}] of pairs.entries()){
  for(const [j,kind] of ['short','long'].entries()){
    const reading=texts[2*i+j]
    assert(reading.id===id&&reading.kind===kind&&reading.input===sha(text[kind]))
    trials.push({id,kind,axis,direction,question,reading})
  }
}
assert.equal(trials.length,324)
const heads=['tool.profile-observe','tool.profile-infer']
const available=[]
let inspect,actual
function trace({scores}){actual=scores}
trace.inspect=read=>{inspect=read}
const {runtime,model}=await loadCandidate(mode,path,available,trace)
const tools=runtime.interview
const info={mode,weights,code}
const ask={type:'tool.profile-ask',args:{action:'action.continue'}}
await mkdir(dirname(out),{recursive:true})
const file=await open(out,'wx')
try{
  for(const {id,kind,axis,direction,question,reading} of trials){
    const k=bank.findIndex(q=>q.id===axis)
    assert.equal(bank[k].question,question)
    const other=bank[(k+1)%bank.length].id
    assert.notEqual(axis,other)
    const row={...info,id,kind,input:reading.input,axis,other,expected:direction}
    if(!reading.syntax)row.unavailable='reader'
    else{
      available.splice(0,available.length,bank[k])
      const {world}=tools.execute(tools.initial,0,[],[ask])
      const view=tools.snapshot(world)
      const state={...start(initial([])),interview:world,interviewView:view}
      assert.equal(view.questions[0].prompt,question)
      const tx=request(runtime,state,sentences(reading.syntax))
      await tx.step({type:'tool.profile-close',args:{question:view.questions[0].id,status:'status.answered'}})
      inspect=actual=null
      try{row.proposal=model.begin()(tx.enc)??null}
      catch(e){row.error=e.message}
      assert(inspect&&actual)
      row.probes={}
      for(const head of heads){
        const logits=selection=>inspect(head,'score','axis.'+selection)
        const right=logits(axis),alternate=logits(other)
        assert.deepEqual(Object.keys(right).sort(),['score.1','score.2','score.3','score.4','score.5'])
        assert([...Object.values(right),...Object.values(alternate)].every(Number.isFinite))
        if(row.proposal?.type===head){
          const selected=inspect(head,'score',row.proposal.args.axis)
          assert.deepEqual(selected,actual[1])
          assert.equal(selected[row.proposal.args.score],Math.max(...Object.values(selected)))
          row.parity=true
        }
        row.probes[head]={right,alternate}
      }
      inspect=actual=null
    }
    await file.writeFile(JSON.stringify(row)+'\n')
  }
  console.log(out,trials.length)
}finally{
  await file.close()
  await runtime.lib.close()
}
