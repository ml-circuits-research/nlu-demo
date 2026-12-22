// Annotation of already published development examples. Never read a VSS result here.
import assert from 'node:assert/strict'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {createHash} from 'node:crypto'
import {dataset} from '../../../../../wireVM-webmeet/models/common/release.mjs'
import {rate} from '../../../../../wireVM-webmeet/tools/simulation/tables/rate.mjs'
import {openCheck} from '../../../../../wireVM-webmeet/tools/simulation/tables/author-client.mjs'
import {prompt,parse} from '../../../../../wireVM-webmeet/tools/simulation/tables/check.mjs'
const dir=fileURLToPath(new URL('../../cases/context/verification/',import.meta.url))
const sha=b=>createHash('sha256').update(b).digest('hex')
const hash=v=>sha(JSON.stringify(v))
const plan=await readFile(new URL('../../results/context/visitors/preregistration.md',import.meta.url),'utf8')
assert.equal(sha(plan),'c296ad88baeb828e13e7e2a70b892e951f56364efed41ee387739a35c83e901f')
const pins=Object.fromEntries([...plan.matchAll(/^\| (.+?) \| ([a-f0-9]{64}) \|$/gm)].map(m=>[m[1],m[2]]))
async function source(name){
  const key='development/'+name+'.jsonl'
  const b=await readFile(join(dataset,'datasets/profiling/interview-v6',key))
  assert.equal(sha(b),pins[key])
  return b.toString().trimEnd().split('\n').map(JSON.parse)
}
const visitors=(await Promise.all(['dev-a','dev-b','dev-c'].map(source))).flat()
const questions=await source('balanced')
const inputs=[],index=[]
for(let turn=0;turn<5;turn++){
  const permutation=visitors.map((v,i)=>[hash([731,'dev-read',v.id]),i]).sort()
  for(const [,i] of permutation){
    const {axis:id,question}=questions[i].turns[turn]
    const reply=visitors[i].answers[turn]
    assert.equal(questions[i].id,visitors[i].id)
    index.push({visitor:visitors[i].id,turn:turn+1,axis:id,key:hash([question,reply]),input:sha(reply),
      words:reply.trim().split(/\s+/u).length})
    inputs.push({question,reply,id})
  }
}
assert.equal(inputs.length,540)
for(let i=0;i<540;i+=8){
  const block=index.slice(i,i+8)
  assert.equal(new Set(block.map(r=>r.visitor)).size,block.length)
}
const [mode]=process.argv.slice(2)
const body=index.map(r=>JSON.stringify(r)+'\n').join('')
const path=join(dir,'order.jsonl')
if(mode==='register')await writeFile(path,body,{flag:'wx'})
else assert.equal(await readFile(path,'utf8'),body)
if(mode==='sol')await rate(join(dir,'sol'),inputs)
else if(mode==='opus'){
  const dest=join(dir,'opus')
  await mkdir(dest)
  const cap=4000,options={output_config:{effort:'low'}},total=Math.ceil(inputs.length/8)
  const client=await openCheck(dest,total,cap,options)
  const meta={id:client.id,model:client.model,total,cap,options,inputs:hash(inputs),order:sha(body),code:sha(await readFile(import.meta.filename))}
  await writeFile(join(dest,'registration.json'),JSON.stringify(meta)+'\n',{flag:'wx'})
  console.log(client.id,total)
  let done=0,failed=0
  try{
    for(let start=0;start<inputs.length;start+=8){
      const block=inputs.slice(start,start+8).map(({id,question,reply},j)=>({
        i:start+j,key:index[start+j].key,axes:[id],question,reply}))
      const {request,codes}=prompt(block,start)
      const rec={start,codes,keys:block.map(r=>r.key)}
      try{
        rec.rows=parse(await client.complete(request,'block-'+start),block,codes)
        done++
      }catch(e){rec.error=e.message;failed++}
      await writeFile(join(dest,'results.jsonl'),JSON.stringify(rec)+'\n',{flag:'a'})
      await client.progress(done,failed)
      console.log(done,failed)
      if(rec.error?.startsWith('pworker 4'))throw Error(rec.error)
    }
  }finally{await client.finish(failed||done!==total?'failed':'completed')}
}else assert(['register','check'].includes(mode))
console.log('Development',inputs.length,sha(body))
