// Additional development trial. Actual questions and saved readings in fresh sessions.
import {readFile,open,mkdir} from 'node:fs/promises'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {loadCandidate} from '../../../../../wireVM-webmeet/tools/simulation/load.mjs'
import {policyConfig} from '../../../../../wireVM-webmeet/models/profiling/interview/policy-config.mjs'
import {dataset} from '../../../../../wireVM-webmeet/models/common/release.mjs'
import {start,initial} from '../../../../../wireVM-webmeet/wireVMTools/diagram/scene.mjs'
import {sentences} from '../../../../../wireVM-webmeet/models/common/training/translate.mjs'
const [mode,arm]=process.argv.slice(2)
assert(['toolVSS','wireVSS'].includes(mode)&&['refit100','gain100'].includes(arm))
const name=[mode,arm,mode==='wireVSS'?'copied':'sum'].join('-')
const family=arm==='refit100'?'refit-100':'gain-100'
const archive=join(dataset,'../wireVM-webmeet/models',mode,'weights/candidates',family,name)
const hash=b=>createHash('sha256').update(b).digest('hex')
const weights=hash(await readFile(archive+'.zip'))
assert.equal(weights,JSON.parse(await readFile(archive+'.json')).sha256)
const parent=fileURLToPath(new URL('../../results/context/',import.meta.url))
const dir=join(parent,'isolated26')
const read=async (file,digest)=>{
  const data=await readFile(join(dataset,'datasets/profiling/interview-v6/development',file+'.jsonl'))
  assert.equal(hash(data),digest)
  return data.toString().trimEnd().split('\n').map(JSON.parse)
}
const schedule=await read('balanced','0bcce6eedd0b2c9804588daf4067870c4d0429fc52ee657b8102051ce3a38fe2')
const inputs=await read('readings/rvss','9e9d92e06b51ad492a6b672c9c6a271df92a6fb043853c5e923cb53fcabab90b')
const available=[],bank=new Map(policyConfig.bank.map(a=>[a.id,a]))
const {runtime,model}=await loadCandidate(mode,archive+'.zip',available,undefined,{reusePrefix:mode==='wireVSS'})
const tools=runtime.interview
await mkdir(dir,{recursive:true})
const file=await open(join(dir,name+'.jsonl'),'wx')
try{
  for(const [i,v] of schedule.entries()){
    const entries=v.turns.map(t=>bank.get(t.axis))
    for(const [j,entry] of entries.entries()){
      const {input,id,turn,syntax}=inputs[i*5+j]
      assert.equal(id,v.id)
      assert.equal(turn,j+1)
      available.splice(0,available.length,entry)
      const ask=tools.execute(tools.initial,0,[],[{type:'tool.profile-ask',args:{action:'action.continue'}}])
      assert.equal(ask.question,entry.question)
      const state={...start(initial([])),interview:ask.world,interviewView:tools.snapshot(ask.world)}
      const next=j<4?[entries[j+1]]:policyConfig.bank.filter(a=>!entries.includes(a))
      available.splice(0,available.length,...next)
      const row={id,turn,input,weights,question:entry.question,called:false,calls:[],decisions:0,
        observations:[],status:'readerFailure'}
      if(syntax){
        try{
          row.called=true
          const r=await model.run(runtime,state,sentences(syntax))
          row.calls=r.calls
          row.decisions=r.decisions
          if(r.error){row.status='rejected';row.error=r.error}
          else{
            row.status='committed'
            row.observations=r.session.interviewView.observations
          }
        }catch(e){
          row.status='inferenceFailure'
          row.error=e.message
        }
      }
      await file.writeFile(JSON.stringify(row)+'\n')
    }
    if((i+1)%36===0)console.log(name,i+1)
  }
}finally{
  await file.close()
  await runtime.lib.close()
}
