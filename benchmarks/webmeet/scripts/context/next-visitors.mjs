// Training split only. The policy receives no visitor sheet or target calls.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFile,mkdir,open} from 'node:fs/promises'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {dataset} from '../../../../../wireVM-webmeet/models/common/release.mjs'
import {policyConfig} from '../../../../../wireVM-webmeet/models/profiling/interview/policy-config.mjs'
import {interviewTools} from '../../../../../wireVM-webmeet/wireVMTools/profiling/interview.mjs'
import {start,initial} from '../../../../../wireVM-webmeet/wireVMTools/diagram/scene.mjs'
import {sentences} from '../../../../../wireVM-webmeet/models/common/training/translate.mjs'
import {loadCandidate} from '../../../../../wireVM-webmeet/tools/simulation/load.mjs'

const [mode,family,arm]=process.argv.slice(2)
assert(['toolVSS','wireVSS'].includes(mode))
assert.equal(family,({interleaved:'interleaved-v1',control16:'abstain-v1',abstain16:'abstain-v1',refit16:'refit-v1'})[arm])
const id=[mode,arm,mode==='toolVSS'?'sum':'copied'].join('-')
const archive=join(dataset,'../wireVM-webmeet/models',mode,'weights/candidates',family,id)
const root=join(dataset,'datasets/common/simulation')
const sha=v=>createHash('sha256').update(v).digest('hex')
const weights=sha(await readFile(archive+'.zip'))
const meta=JSON.parse(await readFile(archive+'.json'))
assert.equal(weights,meta.sha256)
assert.equal(meta.params.corpus,arm)
assert.deepEqual(Object.keys(meta.params.tableShas).sort(),['008','016'])
for(const [suffix,h] of Object.entries(meta.params.tableShas))
  assert.equal(h,sha(await readFile(join(root,'batches/tables-v1-'+suffix,'records.jsonl.gz'))))
const input=await readFile(join(root,'tables/tables-v1/group-036/verified.jsonl'))
const source=sha(input)
assert.equal(source,'1353c098f5cc05b59cc7b20a26f40410f7d8fbe63b43caee8f635c358f394295')

const group=input.toString().trim().split('\n').map(s=>JSON.parse(s))
const questions=new Map(policyConfig.bank.map(q=>[q.id,q]))
const out=fileURLToPath(new URL('../../results/context/next-visitors/',import.meta.url))
assert.equal(group.length,20)
await mkdir(out,{recursive:true})
const {runtime,model}=await loadCandidate(mode,archive+'.zip')
const handle=await open(join(out,id+'.jsonl'),'wx')
try{
  for(const {visitor,answers} of group){
    assert.deepEqual(new Set(answers.map(a=>a.id)),new Set(questions.keys()))
    assert.equal(answers.length,54)
    for(const {id:axis,question,syntax,reply} of answers){
      const q=questions.get(axis)
      assert.equal(q.question,question)
      const tool=interviewTools(policyConfig,[q])
      const opening=tool.execute(tool.initial,0,[],[{type:'tool.profile-ask',args:{action:'action.continue'}}])
      assert.equal(opening.question,question)
      const state={...start(initial([])),interview:opening.world,interviewView:tool.snapshot(opening.world)}
      const row={split:'train',visitor,axis,source,mode,weights,input:sha(reply),syntax:syntax?sha(syntax):null,
        called:false,calls:[],decisions:0,error:null,observations:[],followUp:null,closed:null}
      if(!syntax)row.error={stage:'reader'}
      else{
        try{
          const wires=sentences(syntax)
          row.called=true
          const result=await model.run(runtime,state,wires)
          row.calls=result.calls
          row.decisions=result.decisions
          if(result.error)row.error={stage:'transaction',message:result.error}
          else{
            const view=runtime.interview.snapshot(result.session.interview)
            row.observations=view.observations
            row.followUp=result.interviewQuestion??null
            row.closed=view.questions[0].status
          }
        }catch(e){row.error={stage:'run',message:e.message}}
      }
      await handle.writeFile(JSON.stringify(row)+'\n')
    }
    console.log(id,visitor,answers.length)
  }
  assert.equal(weights,sha(await readFile(archive+'.zip')))
}finally{
  await handle.close()
  await runtime.lib.close()
}
