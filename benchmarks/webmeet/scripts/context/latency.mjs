// Live tool questions and autonomous transitions. Timing only, on visible training-side visitors.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFile,mkdir,open} from 'node:fs/promises'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {dataset} from '../../../../../wireVM-webmeet/models/common/release.mjs'
import {policyConfig} from '../../../../../wireVM-webmeet/models/profiling/interview/policy-config.mjs'
import {start,initial} from '../../../../../wireVM-webmeet/wireVMTools/diagram/scene.mjs'
import {sentences} from '../../../../../wireVM-webmeet/models/common/training/translate.mjs'
import {loadCandidate} from '../../../../../wireVM-webmeet/tools/simulation/load.mjs'

const [family,id,setting]=process.argv.slice(2)
assert(['default','reuse','cold'].includes(setting))
const mode=id.split('-')[0]
assert(['wireVSS','toolVSS'].includes(mode))
const archive=join(dataset,'../wireVM-webmeet/models',mode,'weights/candidates',family,id)
const sha=x=>createHash('sha256').update(x).digest('hex')
const weights=sha(await readFile(archive+'.zip'))
const meta=JSON.parse(await readFile(archive+'.json'))
assert.equal(weights,meta.sha256)
assert.equal(id,[mode,meta.params.corpus,meta.params.context].join('-'))
const input=await readFile(join(dataset,'datasets/common/simulation/tables/tables-v1/group-036/verified.jsonl'))
const source=sha(input)
assert.equal(source,'1353c098f5cc05b59cc7b20a26f40410f7d8fbe63b43caee8f635c358f394295')
const group=input.toString().trim().split('\n').map(s=>JSON.parse(s))
assert.equal(group.length,20)
const out=fileURLToPath(new URL('../../results/context/latency/',import.meta.url))
await mkdir(out,{recursive:true})
const handle=await open(join(out,id+'-'+setting+'.jsonl'),'wx')
const costs=[]
const {runtime,model}=await loadCandidate(mode,archive+'.zip',undefined,undefined,{
  reusePrefix:setting==='default'?undefined:setting==='reuse',profileCost:c=>costs.push(c)
})
try{
  const tools=runtime.interview
  for(const {visitor,answers} of group){
    const opening=tools.execute(tools.initial,0,[],[{type:'tool.profile-ask',args:{action:'action.continue'}}])
    assert.equal(opening.question,policyConfig.bank[0].question)
    let state={...start(initial([])),interview:opening.world,interviewView:tools.snapshot(opening.world)}
    const used=new Set()
    const turns=[]
    let stopped=null
    for(let turn=1;turn<=10;turn++){
      const q=state.interviewView.questions.at(-1)
      if(!q||q.status!==null||used.has(q.axis)){stopped='no new open question';break}
      const answer=answers.find(a=>a.id===q.axis)
      assert.equal(q.prompt,answer.question)
      if(!answer.syntax){stopped='reading unavailable';break}
      used.add(q.axis)
      const wires=sentences(answer.syntax)
      const row={turn,question:q,reading:sha(answer.syntax)}
      turns.push(row)
      costs.length=0
      const before=performance.now()
      try{
        const result=await model.run(runtime,state,wires)
        row.ms=performance.now()-before
        row.calls=result.calls
        row.decisions=result.decisions
        if(result.error){stopped=result.error;break}
        state=result.session
        row.next=state.interviewView.questions.at(-1)
        row.status=state.interviewView.questions.find(a=>a.id===q.id)?.status
        row.state=sha(JSON.stringify(state.interviewView))
      }catch(e){
        row.ms=performance.now()-before
        stopped=e.message
        row.threw=true
        break
      }finally{
        row.steps=costs.map(({positions,reused,started,end})=>({positions,reused,ms:end-started}))
      }
    }
    console.log(id,setting,visitor,turns.length,stopped)
    await handle.writeFile(JSON.stringify({id,family,weights,source,setting,node:process.version,visitor,turns,stopped})+'\n')
  }
  assert.equal(weights,sha(await readFile(archive+'.zip')))
}finally{
  await handle.close()
  await runtime.lib.close()
}
