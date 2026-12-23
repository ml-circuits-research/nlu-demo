import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync,mkdirSync,writeFileSync,existsSync} from 'node:fs'
import {dirname,join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {gunzipSync,gzipSync} from 'node:zlib'

export const base=fileURLToPath(new URL('../../../../../../wireVM-webmeet/',import.meta.url))
export const total=120
export const sha=data=>createHash('sha256').update(data).digest('hex')
export const hash=file=>sha(readFileSync(file))
export const json=file=>JSON.parse(readFileSync(file))
export const own=names=>Object.fromEntries(names.map(k=>[k,hash(new URL(k,import.meta.url))]))
export const pins=paths=>Object.fromEntries([...new Set(paths)].map(p=>[p,hash(join(base,p))]))
export const name=(dir,index,kind)=>join(dir,'part-'+index+'.'+kind)
export const header=(...a)=>name(...a)+'.json'
const payload=(...a)=>name(...a)+'.jsonl.gz'
export function range(first=0,stride=1,stop=total){
  assert([+first,+stride,+stop].every(Number.isInteger)&&+first>=0&&+first<+stop&&+stride>0&&+stop<=total)
  const parts=[]
  for(let i=+first;i<+stop;i+=+stride)parts.push(i)
  return parts
}
export function save(file,bytes){
  mkdirSync(dirname(file),{recursive:true})
  if(existsSync(file))assert.equal(hash(file),sha(bytes),file)
  else writeFileSync(file,bytes,{flag:'wx'})
  return sha(bytes)
}
export function document(file,obj){
  return save(file,JSON.stringify(obj,null,2)+'\n')
}
export function store(dir,index,kind,meta,rows){
  const raw=rows.map(r=>JSON.stringify(r)+'\n').join('')
  const compressed=save(payload(dir,index,kind),gzipSync(raw))
  const record={...meta,index,kind,n:rows.length,raw:sha(raw),compressed}
  document(header(dir,index,kind),record)
  return record
}
export function load(dir,index,kind){
  const meta=json(header(dir,index,kind))
  assert.equal(meta.index,index)
  assert.equal(meta.kind,kind)
  const bytes=readFileSync(payload(dir,index,kind))
  assert.equal(meta.compressed,sha(bytes))
  const raw=gunzipSync(bytes)
  assert.equal(meta.raw,sha(raw))
  const rows=raw.length?raw.toString().trimEnd().split('\n').map(JSON.parse):[]
  assert.equal(meta.n,rows.length)
  assert.equal(new Set(rows.map(q=>q.id)).size,rows.length)
  return {meta,rows}
}
