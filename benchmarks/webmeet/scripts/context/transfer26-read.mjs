// Run from pworker. Pin the deployed rVSS. Shards cover the archived replies once.
import {readFile,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {createHash} from 'node:crypto'
import release from '../../../../docs/build/manifest.mjs'
const digest=x=>createHash('sha256').update(x).digest('hex')
const folder=fileURLToPath(new URL('../../cases/context/transfer26/',import.meta.url))
const answers=new Map()
const read=async name=>(await readFile(join(folder,name+'.jsonl'),'utf8')).trimEnd().split('\n').map(JSON.parse)
for(const name of ['a','b','c'])for(const {reply} of await read(name))answers.set(digest(reply),reply)
const rows=(await read('order')).map(r=>({reply:answers.get(r.input)}))
assert(rows.length===216&&rows.every(r=>r.reply))
const [shard]=process.argv.slice(2)
const [part,total]=shard.split('/').map(Number)
assert(Number.isInteger(part)&&Number.isInteger(total)&&part>=0&&part<total)
const out=join(folder,'syntax-'+part+'-of-'+total+'.jsonl')
const docs=new URL('../../../../docs/',import.meta.url)
globalThis.fetch=async url=>{
  assert(new URL(url).href.startsWith(docs.href))
  return new Response(await readFile(new URL(url)))
}
const {createReader,rvss}=await import('../../../../nlu-demo/docs/build/nlu/soplang-nlu.mjs')
const bytes=await readFile(new URL('build/nlu/rvss.zip',docs))
const reader=digest(bytes)
assert.equal(reader,release.files['nlu/rvss.zip'].sha256)
const engine=await createReader({strategy:rvss,readings:1,modelUrl:Uint8Array.from(bytes).buffer})
let count=0,errors=0
try{
  await writeFile(out,'',{flag:'wx'})
  for(let i=part;i<rows.length;i+=total){
    const {reply}=rows[i]
    const record={i,reader,input:digest(reply),syntax:null}
    try{
      const response=await engine.propose(reply)
      record.syntax=response.candidates[0]?.sop??null
      if(!record.syntax)record.error=response.error??'Empty reading'
    }catch(e){record.error=e.message}
    if(!record.syntax)errors++
    await writeFile(out,JSON.stringify(record)+'\n',{flag:'a'})
    if(++count%50===0)console.log(shard,count,errors)
  }
}finally{await engine.close()}
console.log('Finished',shard,count,errors)
