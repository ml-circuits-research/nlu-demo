// Additional development panel for the joint 71-operation policies. Uses the
// existing short fixtures, readings and effect grader without editing them.
import assert from 'node:assert/strict'
import {open,readFile,mkdir} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
import {board,grade} from './clutter.mjs'
import {sha,digest,fixtures,pickCases,pickConditions,readCache} from './clutter-meta.mjs'
import {sentences} from '../../../../../wireVM-webmeet/models/common/training/translate.mjs'
import {start} from '../../../../../wireVM-webmeet/wireVMTools/diagram/scene.mjs'
import {loadCandidate} from '../../../../../wireVM-webmeet/tools/simulation/load.mjs'
const [mode,family,id]=process.argv.slice(2)
assert(['wireVSS','toolVSS'].includes(mode))
const folder=fileURLToPath(new URL('../../results/context/clutter/',import.meta.url))
const weights=fileURLToPath(new URL('../../../../../wireVM-webmeet/models/',import.meta.url))
const archive=join(weights,mode,'weights/candidates',family,id)
const meta=JSON.parse(await readFile(archive+'.json'))
assert.equal(id,[mode,meta.params.corpus,meta.params.context].join('-'))
assert.equal(meta.sha256,sha(await readFile(archive+'.zip')))
const {rows,cacheSha256}=readCache(join(folder,'reader.jsonl'),'c07ae536d564995e7ea2d3d155fa6f271d511e70a4fb9b71026d63ee25ef4bcf')
const [condition]=pickConditions('short')
const cases=pickCases('0/1')
assert.equal(cases.length,300)
const directory=join(folder,'joint-v1')
await mkdir(directory,{recursive:true})
const {runtime,model}=await loadCandidate(mode,archive+'.zip',undefined,undefined,
  {reusePrefix:mode==='wireVSS'})
assert.equal(runtime.lib.config.ops.length,72)
const provenance={mode,family,candidate:id,weights:meta.sha256,cacheSha256,...fixtures,
  script:sha(await readFile(fileURLToPath(import.meta.url))),reusePrefix:mode==='wireVSS'}
const log=await open(join(directory,id+'.jsonl'),'wx')
try{
  for(const c of cases){
    const input=rows.get(c.id)
    const scene=board({id:c.id,labels:c.labels},condition)
    const state=start(scene)
    const before=digest(scene)
    const row={...provenance,id:c.id,group:c.group,caseSha256:digest(c),syntax:input.syntaxSha256,before,
      invoked:false,error:input.readerError,decisions:0,calls:[],accepted:false,effect:false,pass:false}
    if(!input.readerError){
      const reading=sentences(input.syntax)
      const began=performance.now()
      let result
      try{
        row.invoked=true
        result=await model.run(runtime,state,reading)
      }catch(e){row.error=e.message;row.threw=true}
      row.ms=performance.now()-began
      assert.equal(digest(scene),before)
      if(result){
        row.calls=result.calls
        row.decisions=result.decisions
        row.error=result.error??null
        row.accepted=!result.error
        row.after=digest(result.session.scene)
        row.profileChanged=digest(result.session.interviewView??runtime.interview.snapshot())!==digest(runtime.interview.snapshot())
        row.pending=!!result.session.pending
        const {matches,delta}=grade(runtime.host,scene,result.session.scene,c.expected)
        row.delta=delta
        row.effect=row.accepted&&matches
        row.pass=row.effect&&!row.profileChanged&&!row.pending&&row.decisions<=20
      }
    }
    await log.writeFile(JSON.stringify(row)+'\n')
  }
}finally{
  await log.close()
  await runtime.lib.close()
}
