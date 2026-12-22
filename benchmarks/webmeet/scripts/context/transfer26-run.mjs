// Transfer26 development only. The policy receives no visitor sheet or target calls.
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

const [mode,arm='refit100']=process.argv.slice(2)
const family=({refit100:'refit-100',gain100:'gain-100',joint100:'joint-100'})[arm]
assert(['toolVSS','wireVSS'].includes(mode)&&family)
const id=[mode,arm,mode==='toolVSS'?'sum':'copied'].join('-')
const archive=join(dataset,'../wireVM-webmeet/models',mode,'weights/candidates',family,id)
const root=join(dataset,'datasets/common/simulation')
const sha=v=>createHash('sha256').update(v).digest('hex')
const weights=sha(await readFile(archive+'.zip'))
const meta=JSON.parse(await readFile(archive+'.json'))
assert.equal(weights,meta.sha256)
assert.equal(meta.params.corpus,arm)
const dir=fileURLToPath(new URL('../../cases/context/transfer26/',import.meta.url))
const read=async name=>(await readFile(join(dir,name+'.jsonl'),'utf8')).trimEnd().split('\n').map(JSON.parse)
const inputs=await read('order')
const readings=(await Promise.all([0,1].map(n=>read('syntax-'+n+'-of-2')))).flat().sort((a,b)=>a.i-b.i)
assert.equal(readings.length,216)
const source=sha(JSON.stringify(readings))
const questions=new Map(policyConfig.bank.map(q=>[q.id,q]))
const out=fileURLToPath(new URL('../../results/context/transfer26/',import.meta.url))
const group=[]
for(const part of ['a','b','c'])for(const r of await read(part)){
  const i=inputs.findIndex(x=>x.visitor===r.visitor&&x.axis===r.axis)
  assert.equal(readings[i].i,i)
  assert.equal(readings[i].input,sha(r.reply))
  assert.equal(inputs[i].input,sha(r.reply))
  const question=questions.get(r.axis).question
  assert.equal(sha(JSON.stringify([question,r.reply])),inputs[i].key)
  group.push({visitor:r.visitor,answers:[{...r,id:r.axis,question,syntax:readings[i].syntax}]})
}
assert.equal(group.length,216)
await mkdir(out,{recursive:true})
const {runtime,model}=await loadCandidate(mode,archive+'.zip',undefined,undefined,{reusePrefix:mode==='wireVSS'})
const handle=await open(join(out,id+'.jsonl'),'wx')
try{
  for(const {visitor,answers} of group){


    for(const {id:axis,question,syntax,reply} of answers){
      const q=questions.get(axis)
      assert.equal(q.question,question)
      const tool=interviewTools(policyConfig,[q])
      const opening=tool.execute(tool.initial,0,[],[{type:'tool.profile-ask',args:{action:'action.continue'}}])
      assert.equal(opening.question,question)
      const state={...start(initial([])),interview:opening.world,interviewView:tool.snapshot(opening.world)}
      const row={split:'development',visitor,axis,source,mode,weights,input:sha(reply),syntax:syntax?sha(syntax):null,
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

  }
  assert.equal(weights,sha(await readFile(archive+'.zip')))
}finally{
  await handle.close()
  await runtime.lib.close()
}
