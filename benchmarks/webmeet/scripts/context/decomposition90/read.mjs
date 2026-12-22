// Freeze identical rVSS readings for all decomposition variants. Keep the
// author-provided boundaries exclusively in this development diagnostic.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {gzipSync} from 'node:zlib'
import {aligned,readerId,close} from '../../../../../../wireVM-webmeet/tools/simulation/contrasts74/reader.mjs'
const suite=process.argv[2]
assert(['controls','independent','dependent'].includes(suite))
const root=new URL('../../../',import.meta.url)
const sha=b=>createHash('sha256').update(b).digest('hex')
const bytes=readFileSync(new URL('cases/context/decomposition90/'+suite+'.jsonl',root))
const rows=bytes.toString().trimEnd().split('\n').map(JSON.parse)
assert.equal(new Set(rows.map(q=>q.id)).size,100)
const out=new URL('results/context/decomposition90/reader/',root)
mkdirSync(out,{recursive:true})
const log=[]
async function read(text){
  try{return await aligned(text)}
  catch(err){return {error:err.message}}
}
try{
  for(const {id,parts} of rows){
    const whole=await read(parts.join(''))
    const slices=[]
    for(const part of parts)slices.push(await read(part))
    log.push({id,whole,slices})
  }
}finally{await close()}
const raw=log.map(r=>JSON.stringify(r)+'\n').join('')
const report={suite,reader:readerId,cases:sha(bytes),raw:sha(raw),messages:log.length,
  parts:log.reduce((n,t)=>n+t.slices.length,0),
  rejected:log.filter(t=>t.whole.error).length,rejectedParts:log.flatMap(t=>t.slices).filter(t=>t.error).length}
writeFileSync(new URL(suite+'.jsonl.gz',out),gzipSync(raw),{flag:'wx'})
writeFileSync(new URL(suite+'.json',out),JSON.stringify(report,null,2)+'\n',{flag:'wx'})
console.log(report)
