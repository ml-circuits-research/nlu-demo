import {readFile,readdir,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import assert from 'node:assert/strict'
const dir=process.argv[2]
const data=new URL('../../../../../sop-llm-dataset/datasets/profiling/discovery/axes/v3/',import.meta.url)
const read=async path=>(await readFile(path,'utf8')).trim().split('\n').map(JSON.parse)
const key=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()
const old=await read(new URL('../v2/train.jsonl',data))
const training=await read(new URL('agent.jsonl',data))
const seen=new Set([...old,...training].map(o=>key(o.text)))
const saved=process.argv.includes('--saved')
const generated=saved?await read(new URL('worker.jsonl',data)):[]
for(const path of saved?[]:(await readdir(join(dir,'candidates'))).sort()){
  if(!path.endsWith('.json'))continue
  const {model,job,seed,signals,lines}=JSON.parse(await readFile(join(dir,'candidates',path)))
  for(const raw of lines){
    const text=raw.trim()
    if(seen.has(key(text))||text.length<10||text.length>240||/[<>@]|https?:|\p{Cc}/u.test(text))continue
    seen.add(key(text))
    generated.push({text,signals,model,job,seed})
  }
}
const lines=rows=>rows.map(r=>JSON.stringify(r)).join('\n')+'\n'
if(!saved)await writeFile(new URL('worker.jsonl',data),lines(generated))
const rows=[...training,...generated]
const previous=new Set(!saved&&process.argv.slice(3).length?(await Promise.all(process.argv.slice(3).map(name=>read(join(dir,name+'.jsonl'))))).flat().map(c=>c.turns[0].say):[])
const fresh=rows.filter(r=>!previous.has(r.text))
assert.ok(rows.length===new Set(rows.map(r=>r.text)).size)
await writeFile(join(dir,'new.jsonl'),lines(fresh.map(({text},id)=>({id:String(id),turns:[{say:text}]}))))
console.log({agents:training.length,pworker:generated.length,toRead:fresh.length})
