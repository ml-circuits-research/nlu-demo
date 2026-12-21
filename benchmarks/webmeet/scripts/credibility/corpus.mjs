// Align training text to the exact browser reading by digest and position.
// Multiple batches may be supplied for incremental formalization. Test data
// is read only for the overlap check and can never produce a training row.
import assert from 'node:assert/strict'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {join} from 'node:path'
const [work,reader,...batches]=process.argv.slice(2)
const v=new URL('../../../../../sop-llm-dataset/datasets/profiling/discovery/axes/',import.meta.url)
const lines=s=>s.trim().split('\n').map(JSON.parse)
const read=async path=>readFile(path,'utf8')
const sha=s=>createHash('sha256').update(s).digest('hex')
const origin=JSON.parse(await read(new URL('v2/manifest.json',v)))
const key=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()
const test=new Set()
for(const name of ['credibility/holdout.jsonl','axes/blind.jsonl','axes/fresh.jsonl',...['unseen','challenge','reserve','discovery','mixed'].map(n=>'conversations/'+n+'.jsonl')]){
  for(const c of lines(await read(new URL('../../cases/'+name,import.meta.url))))for(const t of c.turns)test.add(key(t.say))
}
const map=new Map()
for(const b of batches){
  const raw=await read(join(work,b+'.jsonl'))
  const [meta,...syntax]=lines(await read(join(work,'syntax',origin[reader],b+'.jsonl')))
  assert.equal(sha(raw),meta.caseSHA)
  for(const [i,c] of lines(raw).entries()){
    assert.equal(c.id,syntax[i].id)
    for(const [j,t] of c.turns.entries())map.set(t.say,syntax[i].turns[j])
  }
}
const before=lines(await read(new URL('v2/train.jsonl',v)))
const rows=before.map(({text,signals,source,id,...reads})=>({text,signals,source,id,[reader]:reads[reader]}))
const omit={missing:0,overlap:0}
for(const source of ['agent','worker']){
  for(const {text,signals} of lines(await read(new URL('v3/'+source+'.jsonl',v)))){
    assert.ok(map.has(text),'Incomplete syntax batches')
    if(!map.get(text)){omit.missing++;continue}
    if(test.has(key(text))){omit.overlap++;continue}
    rows.push({text,signals,source,id:rows.length+1,[reader]:map.get(text)})
  }
}
assert.equal(new Set(rows.map(r=>key(r.text))).size,rows.length)
const body=rows.map(r=>JSON.stringify(r)).join('\n')+'\n'
const folder=new URL('v3/'+reader+'/',v)
await mkdir(folder,{recursive:true})
const meta={version:'v3',rows:rows.length,sha256:sha(body),[reader]:origin[reader],labels:origin.labels,omit}
await writeFile(new URL('train.jsonl',folder),body)
await writeFile(new URL('manifest.json',folder),JSON.stringify(meta,null,2)+'\n')
console.log(reader,meta.rows,omit)
