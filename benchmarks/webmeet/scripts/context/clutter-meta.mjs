// Offline development only. Keep the original fixtures and grading code frozen.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {cases,conditions,casesSha256} from './clutter.mjs'
import build from '../../../../docs/build/manifest.mjs'

export const sha=bytes=>createHash('sha256').update(bytes).digest('hex')
export const digest=record=>sha(JSON.stringify(record))
export const ms=duration=>Math.round(duration*1000)/1000
export const scriptHash=name=>sha(readFileSync(new URL(name,import.meta.url)))
export const budget={positions:4096,workingWires:8192,limit:4096}
export const fixtures={
  casesSha256,
  fixtureSha256:scriptHash('clutter.mjs'),
  deltaSha256:scriptHash('boards.mjs')
}
assert.equal(casesSha256,'9ca48d7ce1d48db94ae1842e7f5c8cf251303af142f4ee91dd75ec79e8b4be40')
assert.equal(fixtures.fixtureSha256,'a638b919913f8b2b0d3ea95d4dd73fa2721cc72c9a5a21a1f239a1207c7c32ef')
assert.equal(fixtures.deltaSha256,'d723299c61e30195e8c7d5f0e1d99b7e3d27895db521fa14a63c280e1e2a25c9')
assert.equal(cases.length,300)
assert.equal(new Set(cases.map(c=>c.id)).size,cases.length)
export const reader={
  reader:'rvss',readerVersion:build.versions.rvss,
  readerSha256:build.files['nlu/rvss.zip'].sha256,
  readerCodeSha256:build.files['nlu/soplang-nlu.mjs'].sha256,
  readerAssetsSha256:build.files['nlu/soplang-nlu-assets.zip'].sha256
}
export const key=c=>c.level==='short'?'short':c.level+'-'+c.placement
export const statuses=['pass','wrong-effect','refusal','clarification','capacity','reader','request','predict','grade']
export function checkFields(record,expected){
  for(const [k,v] of Object.entries(expected))assert.deepEqual(record[k],v,'Unexpected '+k)
}
export function pickCases(shard){
  assert(/^(0|[1-9]\d*)\/[1-9]\d*$/.test(shard),'Expected zero-based I/N')
  const [i,n]=shard.split('/').map(Number)
  assert(i<n&&n<=cases.length,'Invalid case shard')
  return cases.filter((_,j)=>j%n===i)
}
export function pickConditions(list){
  assert(list,'Supply --conditions short,256,1000-early,4000-late or similar')
  const selected=new Set()
  for(const token of list.split(',')){
    const matches=conditions.filter(c=>c.level===token||key(c)===token)
    assert(matches.length,'Unrecognised condition '+token)
    for(const c of matches){
      assert(!selected.has(c),'Overlapping selection for '+key(c))
      selected.add(c)
    }
  }
  return conditions.filter(c=>selected.has(c))
}
export function readCache(file,pin){
  const bytes=readFileSync(file)
  const cacheSha256=sha(bytes)
  if(pin)assert.equal(cacheSha256,pin,'Reader cache SHA-256 mismatch')
  const lines=bytes.toString('utf8').trimEnd().split('\n')
  assert.equal(lines.length,cases.length,'Incomplete reader cache')
  const rows=new Map()
  for(const [i,c] of cases.entries()){
    const row=JSON.parse(lines[i])
    checkFields(row,{...fixtures,...reader,id:c.id,caseSha256:digest(c),say:c.say})
    assert(Number.isFinite(row.readerMs)&&row.readerMs>=0)
    if(row.readerError!==null){
      assert(typeof row.readerError==='string'&&row.readerError)
      assert.equal(row.syntax,null)
      assert.equal(row.syntaxSha256,null)
    }else{
      assert(typeof row.syntax==='string'&&row.syntax.trim())
      assert.equal(sha(row.syntax),row.syntaxSha256)
    }
    rows.set(c.id,row)
  }
  return {rows,cacheSha256}
}
