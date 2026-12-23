// Verify the published evidence with just this repo and Node. This checks
// arithmetic and hashes, not the authenticity of upstream runtime receipts.
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {gunzipSync} from 'node:zlib'
import {readFileSync} from 'node:fs'
import {record,paired,check} from './tables.mjs'
import {follow} from './follow.mjs'
import {report} from './report.mjs'
import {aggregate} from './delta.mjs'
import {hash,sha,json} from '../order108/io.mjs'

function read(path){
  const doc=json(join(path,'summary.json'))
  const raw=gunzipSync(readFileSync(join(path,'rows.jsonl.gz')))
  assert.equal(sha(raw),doc.raw.sha256)
  const lines=raw.toString().trimEnd().split('\n')
  assert.equal(lines.length,doc.raw.rows)
  return {doc,lines}
}
const [dir,...extras]=process.argv.slice(2)
assert(dir&&!extras.length,'Usage: node receipt.mjs TITLES')
const {doc,lines}=read(dir),digest=hash(join(dir,'summary.json'))
assert.equal(doc.study,'titles154')
assert.equal(doc.protocol,hash(new URL('PROTOCOL.md',import.meta.url)))
assert.equal(doc.population.assigned,2215)
assert.equal(doc.report,hash(join(dir,'report.md')))
assert.equal(doc.report,sha(report(doc)))
const names=doc.population.stages.map(s=>s.name)
const tables=Object.fromEntries(names.map(k=>[k,{follow:{}}]))
const pairs=doc.pairs.map(({before,after,difference})=>({before,after,difference}))
const rows=lines.map(JSON.parse)
assert.equal(rows.length,doc.population.assigned)
assert.equal(new Set(rows.map(r=>r.assignment.id)).size,rows.length)
for(const {assignment:a,outcomes:o} of rows){
  assert.deepEqual(Object.keys(o),names)
  for(const k of names){
    record(tables[k],a,o[k])
    follow(tables[k].follow,a,o[k])
  }
  for(const p of pairs)paired(p,a,o[p.before],o[p.after])
}
for(const table of Object.values(tables))check(table,doc.population)
assert.deepEqual(tables,doc.results)
assert.deepEqual(pairs,doc.pairs)
if(pairs.length){
  const delta=json(dir+'-delta.json')
  assert.equal(delta.source,digest)
  assert.deepEqual(delta.pairs,aggregate(doc,rows))
}
for(const suffix of ['queries','signals']){
  const data=read(dir+'-'+suffix)
  assert.equal(data.doc.study,'titles154-'+suffix)
  assert.equal(suffix==='queries'?data.doc.titles:data.doc.titles.summary,digest)
  assert.equal(data.lines.length,rows.length)
  for(const [i,line] of data.lines.entries()){
    const item=JSON.parse(line)
    assert.equal(item.id,rows[i].assignment.id)
    assert.deepEqual(Object.keys(item.arms??item.observations),names)
  }
}
console.log(JSON.stringify({dir,digest,names,observations:rows.length,pairs:pairs.length}))
