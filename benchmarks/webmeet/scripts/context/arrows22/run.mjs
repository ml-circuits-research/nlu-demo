import assert from 'node:assert/strict'
import {readFile,open} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {cases,designHash,sha,results} from './design.mjs'
import {grade} from '../clutter.mjs'
import {sentences} from '../../../../../../wireVM-webmeet/models/common/training/translate.mjs'
import {start} from '../../../../../../wireVM-webmeet/wireVMTools/diagram/scene.mjs'
import {loadCandidate} from '../../../../../../wireVM-webmeet/tools/simulation/load.mjs'
const [mode,variant]=process.argv.slice(2)
const family=({interleaved:'interleaved-v1',gain100:'gain-100',wide16:'role-fit-v1',joint100:'joint-100'})[variant]
assert(family&&['toolVSS','wireVSS'].includes(mode))
const id=mode+'-'+variant+'-'+(mode==='wireVSS'?'copied':'sum')
const path=fileURLToPath(new URL('../../../../../../wireVM-webmeet/models/'+mode+'/weights/candidates/'+family+'/'+id,import.meta.url))
const weights=sha(await readFile(path+'.zip'))
assert.equal(weights,JSON.parse(await readFile(path+'.json')).sha256)
const raw=await readFile(new URL('reader.json',results))
const data=JSON.parse(raw)
assert.equal(data.designHash,designHash)
const readings=new Map(data.readings.map(r=>[r.say,r]))
const {runtime,model}=await loadCandidate(mode,path+'.zip',undefined,undefined,{reusePrefix:mode==='wireVSS'})
const log=await open(new URL(id+'.jsonl',results),'wx')
try{
  for(const {i,key,say,scene,source,dest,from,to} of cases){
    const {syntax,error}=readings.get(say)
    const row={id,i,key,say,from,to,scene,weights,readerFile:sha(raw),invoked:false,decisions:0,error:error??null,calls:[],pass:false}
    if(syntax){
      let result
      try{
        row.invoked=true
        result=await model.run(runtime,start(structuredClone(scene)),sentences(syntax))
      }catch(e){row.error=e.message}
      if(result){
        row.decisions=result.decisions
        row.calls=result.calls
        row.error=result.error??null
        const {matches,delta}=grade(runtime.host,scene,result.session.scene,[{op:'connect',target:source,value:dest}])
        row.delta=delta
        row.pass=!result.error&&matches&&!result.session.pending&&!result.session.interviewView?.observations.length&&!result.session.interviewView?.questions.length
      }
    }
    await log.writeFile(JSON.stringify(row)+'\n')
  }
}finally{await log.close();await runtime.lib.close()}
