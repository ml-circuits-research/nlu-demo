// Additional experiment only. The original interviews, grading and logs are unchanged.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFile,open,mkdir} from 'node:fs/promises'
import {join} from 'node:path'
import {resultDir} from '../paths.mjs'
import {loadCandidate} from '../../../../../wireVM-webmeet/tools/simulation/load.mjs'
import {policyConfig} from '../../../../../wireVM-webmeet/models/profiling/interview/policy-config.mjs'
import {dataset} from '../../../../../wireVM-webmeet/models/common/release.mjs'
import {sentences} from '../../../../../wireVM-webmeet/models/common/training/translate.mjs'
import {start,initial} from '../../../../../wireVM-webmeet/wireVMTools/diagram/scene.mjs'
import release from '../../../../docs/build/manifest.mjs'
const [mode,shard]=process.argv.slice(2)
const [index,n]=shard.split('/').map(Number)
assert(Number.isInteger(index)&&index>=0&&index<n&&108%n===0)
const name=mode+'-joint100-'+(mode==='wireVSS'?'copied':'sum')
const sha=b=>createHash('sha256').update(b).digest('hex')
const read=async(file,digest)=>{
  const data=await readFile(join(dataset,'datasets/profiling/interview-v6/development',file+'.jsonl'))
  assert.equal(sha(data),digest)
  return data.toString().trimEnd().split('\n').map(JSON.parse)
}
const schedule=await read('balanced','0bcce6eedd0b2c9804588daf4067870c4d0429fc52ee657b8102051ce3a38fe2')
const inputs=await read('readings/rvss','9e9d92e06b51ad492a6b672c9c6a271df92a6fb043853c5e923cb53fcabab90b')
const archive=join(dataset,'../wireVM-webmeet/models',mode,'weights/candidates/joint-100',name+'.zip')
const weights=sha(await readFile(archive))
assert.equal(weights,release.active[mode].sha256)
const available=[],bank=new Map(policyConfig.bank.map(q=>[q.id,q]))
const {runtime,model}=await loadCandidate(mode,archive,available)
const tools=runtime.interview
const dir=join(resultDir,'context/world22')
await mkdir(dir,{recursive:true})
const log=await open(join(dir,name+'-'+index+'-of-'+n+'.jsonl'),'wx')
try{
  for(const [i,v] of schedule.entries()){
    if(i%n!==index)continue
    const entries=v.turns.map(t=>bank.get(t.axis))
    available.splice(0,available.length,entries[0])
    const seed=tools.execute(tools.initial,0,[],[{type:'tool.profile-ask',args:{action:'action.continue'}}])
    let state={...start(initial([])),interview:seed.world,interviewView:tools.snapshot(seed.world)}
    const turns=[]
    let blocked=null
    for(const [j,entry] of entries.entries()){
      const {input,id,turn,syntax}=inputs[i*5+j]
      assert.equal(id,v.id)
      assert.equal(turn,j+1)
      const view=state.interviewView,q=view.questions.at(-1)
      if(q?.axis!==entry.id||q?.prompt!==entry.question||q?.status!==null)blocked??='mismatchedQuestion'
      const row={turn,input,question:blocked?null:q,blockedBy:blocked,status:'blocked',calls:[],decisions:0,observations:[]}
      turns.push(row)
      if(blocked)continue
      if(!syntax){row.status=blocked='readerFailure';continue}
      const used=new Set(view.questions.map(q=>q.axis))
      available.splice(0,available.length,...(j<4?[entries[j+1]]:policyConfig.bank.filter(a=>!used.has(a.id))))
      const before={...state,interviewHistory:[]}
      try{
        const result=await model.run(runtime,before,sentences(syntax))
        row.calls=result.calls
        row.decisions=result.decisions
        if(result.error){row.status=blocked='rejected';row.error=result.error;continue}
        state=result.session
        row.status='committed'
        row.observations=state.interviewView.observations.filter(o=>o.turn===turn)
        if(j<4&&state.interviewView.questions.length===view.questions.length)blocked='missingQuestion'
      }catch(e){row.status=blocked='inferenceFailure';row.error=e.message}
    }
    await log.writeFile(JSON.stringify({id:v.id,weights,turns,final:state.interviewView})+'\n')
  }
}finally{await log.close();await runtime.lib.close()}
