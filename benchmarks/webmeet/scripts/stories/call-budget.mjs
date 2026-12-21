// Paired editor-only diagnostic on visible story prompts. No expected graph enters inference.
import assert from 'node:assert/strict'
import {readFile,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {join} from 'node:path'
import {examples} from './sources.mjs'
import {openModel,manifest} from '../../../../../wireVM-webmeet/models/common/release.mjs'
import {initial,start} from '../../../../../wireVM-webmeet/wireVMTools/diagram/scene.mjs'
import {request} from '../../../../../wireVM-webmeet/wireVMTools/common/inference.mjs'
import {sentences} from '../../../../../wireVM-webmeet/models/common/training/translate.mjs'
import build from '../../../../docs/build/manifest.mjs'
const root=new URL('../../../../docs/',import.meta.url)
globalThis.fetch=async url=>{
  assert(new URL(url).href.startsWith(root.href))
  return new Response(await readFile(new URL(url)))
}
const {createReader,rvss}=await import('../../../../docs/build/nlu/soplang-nlu.mjs')
const weights=await readFile(new URL('build/nlu/rvss.zip',root))
const reader=createHash('sha256').update(weights).digest('hex')
assert.equal(reader,build.files['nlu/rvss.zip'].sha256)
const engine=await createReader({strategy:rvss,readings:1,modelUrl:Uint8Array.from(weights).buffer})
const rows=[]
try{
  for(const {id,say} of await examples('diagram')){
    const result=await engine.propose(say)
    rows.push({id,syntax:result.candidates[0]?.sop??null,error:result.error})
  }
}finally{await engine.close()}
for(const mode of ['toolVSS','wireVSS']){
  const {model,runtime}=await openModel(mode)
  const {host,lib}=runtime
  const {positions,limit}=lib.config
  try{
    const trials=[]
    for(const {id,syntax,error} of rows){
      if(!syntax){trials.push({id,readerError:error??'No reading'});continue}
      const reading=sentences(syntax)
      const runs=[]
      for(const budget of [limit,100]){
        host.limit=lib.config.limit=budget
        const tx=request(runtime,start(initial([])),reading)
        const sizes=[tx.enc.features.length]
        const choose=model.begin()
        const result=await tx.predict({begin:()=>enc=>{
          if(enc.features.length!==sizes.at(-1))sizes.push(enc.features.length)
          return choose(enc)
        }})
        runs.push({budget,sizes,calls:result.calls,error:result.error,decisions:result.decisions})
      }
      const [a,b]=runs
      assert.deepEqual(a.calls.slice(0,limit),b.calls.slice(0,limit))
      assert.deepEqual(a.sizes.slice(0,limit+1),b.sizes.slice(0,limit+1))
      trials.push({id,runs})
      if(trials.length%12===0)console.log(mode,trials.length)
    }
    const report={mode,weights:manifest.files[manifest.active[mode].name+'.zip'],reader,positions,limit,trials}
    await writeFile(join(process.argv[2],mode+'.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'})
  }finally{host.limit=lib.config.limit=limit;await lib.close()}
}
