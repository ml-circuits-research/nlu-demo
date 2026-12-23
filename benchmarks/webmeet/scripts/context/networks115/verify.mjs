// Reference-only preflight. Opens no policy, predictions or reader.
import assert from 'node:assert/strict'
import {packets,load,header,hash,sha,own} from './io.mjs'
import {editor,reference,dependencies,checkCache} from './reference.mjs'

const [cache]=process.argv.slice(2)
assert(cache,'Usage: node verify.mjs CACHE')
const host=await editor()
const ids=new Set(),families=new Set(),seen=new Set(),proof=[],counts={}
const bump=k=>counts[k]=(counts[k]??0)+1
for(const i of packets()){
  const input=load(cache,i,'input'),grade=load(cache,i,'grade')
  checkCache(input,grade)
  proof.push([hash(header(cache,i,'input')),hash(header(cache,i,'grade'))])
  for(const [j,q] of input.rows.entries()){
    const p=grade.rows[j]
    reference(host,q,p)
    assert(!ids.has(q.id)&&!seen.has(p.program))
    ids.add(q.id)
    seen.add(p.program)
    families.add(p.family)
    bump(p.kind)
    bump(p.via)
    bump(p.teacher.whole?'teacherOK':'teacherFailed')
  }
}
assert.equal(ids.size,2307)
assert.equal(families.size,69)
assert.equal(counts.teacherOK,2212)
console.log(JSON.stringify({assigned:ids.size,families:families.size,counts,dependencies,
  code:own('verify.mjs','reference.mjs'),evidence:sha(JSON.stringify(proof))},null,2))
