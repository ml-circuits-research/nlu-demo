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
const dir=fileURLToPath(new URL('../../cases/context/transfer26/',import.meta.url))
const sha=b=>createHash('sha256').update(b).digest('hex')
const hash=v=>sha(JSON.stringify(v))
const read=async file=>(await readFile(join(dir,file+'.jsonl'),'utf8')).trimEnd().split('\n').map(JSON.parse)
const bank=new Map(JSON.parse(await readFile(join(dataset,'worlds/profiling/discovery/axes.json'))).flatMap(g=>g.axes).map(a=>[a.id,a.question]))
const visitors=new Map(), unique=new Set()
for(const part of ['a','b','c']){
  const rows=await read(part),plan=await read(part+'.plan')
  assert.equal(rows.length,72)
  for(const [i,{visitor,axis,reply}] of rows.entries()){
    const p=plan[i]
    assert.deepEqual([visitor,axis,bank.get(axis)],[p.visitor,p.axis,p.question])
    assert.equal(typeof reply,'string')
    assert(reply.trim()&&!unique.has(sha(reply)))
    unique.add(sha(reply))
    if(!visitors.has(visitor))visitors.set(visitor,[])
    visitors.get(visitor).push({id:axis,question:p.question,reply})
  }
}
assert.equal(visitors.size,12)
const inputs=[],index=[]
const order=[...visitors.keys()].sort((a,b)=>hash([731,a]).localeCompare(hash([731,b])))
for(const list of visitors.values()){
  assert.equal(list.length,18)
  list.sort((a,b)=>hash([731,a.reply]).localeCompare(hash([731,b.reply])))
}
for(let n=0;n<18;n++)for(const visitor of order){
  const item=visitors.get(visitor)[n],{id:axis,question,reply}=item
  index.push({visitor,axis,key:hash([question,reply]),input:sha(reply)})
  inputs.push(item)
}
assert.equal(inputs.length,216)
for(let i=0;i<inputs.length;i+=8)assert.equal(new Set(index.slice(i,i+8).map(r=>r.visitor)).size,8)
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
