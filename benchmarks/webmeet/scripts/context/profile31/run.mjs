// Frozen visible evaluation. The model gets only the actual running state and SOP reading.
import {open} from 'node:fs/promises'
import {isDeepStrictEqual as equal} from 'node:util'
import {loadCandidate} from '../../../../../../wireVM-webmeet/tools/simulation/load.mjs'
import {policyConfig} from '../../../../../../wireVM-webmeet/models/profiling/interview/policy-config.mjs'
import {sentences} from '../../../../../../wireVM-webmeet/models/common/training/translate.mjs'
import {initial} from '../../../../../../wireVM-webmeet/wireVMTools/diagram/scene.mjs'
import {assert,workspace,audit,root,hash,digest,join,readFile,read} from '../../../../../../wireVM-webmeet/tools/simulation/profile31/common.mjs'
import {extendedModel,opened,activeGroup} from '../../../../../../wireVM-webmeet/tools/simulation/profile31/feature.mjs'
const [mode,...names]=process.argv.slice(2)
const dir=root('development')
const output=new URL('../../../results/context/profile31/',import.meta.url)
const {result}=await read(join(dir,'replies.json'))
const {records}=await read(join(dir,'syntax.json'))
assert.equal(result.length,168)
assert.equal(records.length,168)
const ctx=mode==='toolVSS'?'sum':'copied'
const parent=join(workspace,'wireVM-webmeet/models',mode,'weights/candidates/interleaved-v1',mode+'-interleaved-'+ctx)
const parentWeight=digest(await readFile(parent+'.zip'))
const transform=digest(await readFile(join(workspace,'wireVM-webmeet/tools/simulation/profile31/feature.mjs')))
const script=digest(await readFile(import.meta.filename))
const subset=names.length?names:['baseline',...[731,732,733].flatMap(seed=>
  ['directions','openings','abstention','group'].map(arm=>arm+'-'+seed))]
for(const variant of subset){
  const name=mode+'-'+variant
  const trained=variant!=='baseline'
  const meta=await read(trained?join(audit,name+'.json'):parent+'.json')
  const path=trained?join(workspace,'wireVM-webmeet/runs/profile31',name+'.zip'):parent+'.zip'
  assert.equal(digest(await readFile(path)),meta.sha256)
  if(trained){
    assert.equal(meta.params.transform,transform)
    assert.equal(meta.params.source,parentWeight)
    assert.equal(meta.params.groupValues,meta.params.fit==='group')
  }
  const available=[...policyConfig.bank]
  const {runtime,model}=await loadCandidate(mode,path,available)
  const policy=meta.params.groupValues?extendedModel(model):model
  const file=await open(new URL(name+'.jsonl',output),'wx')
  try{
    for(const [i,r] of result.entries()){
      const t=records[i]
      assert.equal(r.split,'development')
      assert.equal(r.writer,'sol')
      assert(r.key===t.key&&r.hash===t.input)
      const state=opened(runtime.interview,available,r)
      const before=hash([state.scene,state.interviewView])
      const rec={name,weights:meta.sha256,transform,script,key:r.key,input:r.hash,
        before,group:activeGroup(state),readerError:t.error}
      if(t.syntax){
        const prediction=await policy.run(runtime,state,sentences(t.syntax))
        assert.equal(hash([state.scene,state.interviewView]),before)
        const {session,calls,decisions,error,interviewQuestion}=prediction
        const profile=session.interviewView??runtime.interview.snapshot()
        const committed=decisions>0&&!error
        const valid=committed&&decisions<=20
        const draw=session.scene.objects
        const goal=r.category==='drawing'?initial([[r.nodeName,'grey']]).objects:null
        const changed=hash(state.scene)!==hash(session.scene)
        Object.assign(rec,{committed,valid,decisions,error,calls,question:interviewQuestion,
          response:prediction.response??'',observations:profile.observations,
          closed:!!profile.questions[0]?.status,boardChanged:changed,
          exactBoard:goal?valid&&equal(draw,goal)&&!session.pending&&!profile.questions.length&&
            !profile.observations.length&&!session.scene.bars.length:undefined,
          scene:changed||goal?session.scene:undefined})
      }
      await file.write(JSON.stringify(rec)+'\n')
      if((i+1)%56===0)console.log(name,i+1)
    }
  }finally{await file.close();await runtime.lib.close()}
}
