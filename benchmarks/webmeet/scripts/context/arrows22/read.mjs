import assert from 'node:assert/strict'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {cases,designHash,sha,results} from './design.mjs'
import release from '../../../../../docs/build/manifest.mjs'
const docs=new URL('../../../../../docs/',import.meta.url)
globalThis.fetch=async url=>{
  assert(new URL(url).href.startsWith(docs.href))
  return new Response(await readFile(new URL(url)))
}
const {createReader,rvss}=await import('../../../../../docs/build/nlu/soplang-nlu.mjs')
const bytes=await readFile(new URL('build/nlu/rvss.zip',docs))
assert.equal(sha(bytes),release.files['nlu/rvss.zip'].sha256)
const engine=await createReader({strategy:rvss,readings:1,modelUrl:Uint8Array.from(bytes).buffer})
const readings=[]
try{
  for(const say of new Set(cases.map(c=>c.say))){
    const r=await engine.propose(say)
    readings.push({say,syntax:r.candidates[0]?.sop??null,error:r.error??null})
  }
  await mkdir(results,{recursive:true})
  await writeFile(new URL('reader.json',results),JSON.stringify({designHash,reader:sha(bytes),readings},null,2)+'\n',{flag:'wx'})
  console.log(readings.length,'queries',readings.filter(r=>!r.syntax).length,'failures')
}finally{await engine.close()}
