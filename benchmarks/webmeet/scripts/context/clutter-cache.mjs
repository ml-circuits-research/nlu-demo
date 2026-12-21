// Reader-only job. One independent public rVSS reading per frozen request.
import assert from 'node:assert/strict'
import {open,mkdir,readFile} from 'node:fs/promises'
import {dirname} from 'node:path'
import {cases} from './clutter.mjs'
import {fixtures,reader,sha,digest,ms,readCache,scriptHash} from './clutter-meta.mjs'
import {sentences} from '../../../../../wireVM-webmeet/models/common/training/translate.mjs'

const [file]=process.argv.slice(2)
assert(file&&process.argv.length===3,'Usage: node clutter-cache.mjs READER.jsonl')
const site=new URL('../../../../docs/build/nlu/',import.meta.url)
async function verified(name,expected){
  const bytes=await readFile(new URL(name,site))
  assert.equal(sha(bytes),expected,'Changed reader asset '+name)
  return bytes
}
const weights=await verified('rvss.zip',reader.readerSha256)
await verified('soplang-nlu.mjs',reader.readerCodeSha256)
const assets=await verified('soplang-nlu-assets.zip',reader.readerAssetsSha256)
const cacheScriptSha256=scriptHash('clutter-cache.mjs')
const originalFetch=globalThis.fetch
await mkdir(dirname(file),{recursive:true})
const output=await open(file,'wx')
let failed=0
try{
  globalThis.fetch=async url=>{
    assert.equal(new URL(url).href,new URL('soplang-nlu-assets.zip',site).href)
    return new Response(assets)
  }
  const {createReader,rvss}=await import(new URL('soplang-nlu.mjs',site))
  const engine=await createReader({strategy:rvss,readings:1,modelUrl:Uint8Array.from(weights).buffer})
  try{
    for(const c of cases){
      const {id,say}=c
      const record={...fixtures,...reader,cacheScriptSha256,id,caseSha256:digest(c),say,
        syntax:null,syntaxSha256:null,readerError:null}
      const t=performance.now()
      try{
        const result=await engine.propose(say)
        const syntax=result.candidates[0]?.sop
        if(!syntax?.trim())throw Error(result.error||'No rVSS reading')
        sentences(syntax)
        record.syntax=syntax
        record.syntaxSha256=sha(syntax)
      }catch(e){
        record.readerError=e.message||String(e)
        failed++
      }
      record.readerMs=ms(performance.now()-t)
      await output.writeFile(JSON.stringify(record)+'\n')
    }
  }finally{await engine.close()}
}finally{
  globalThis.fetch=originalFetch
  await output.close()
}
const {cacheSha256}=readCache(file)
console.log(JSON.stringify({file,cacheSha256,requests:cases.length,failed,...reader}))
