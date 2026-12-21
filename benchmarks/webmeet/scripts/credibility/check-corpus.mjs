// Check both signed training sets, the UI gallery and the frozen profile stories.
// This audit requires the two adjacent source repositories for training data.
import {readFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const read=f=>readFile(new URL(f,import.meta.url),'utf8')
const lines=s=>s.trim().split('\n').map(JSON.parse)
const key=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()
const input='../../../../../sop-llm-dataset/datasets/profiling/discovery/axes/v3/'
const dict=JSON.parse(await read(input+'cues.json'))
const names=Object.keys(dict)
const cues=Object.values(dict).flatMap(d=>[...d.high,...d.low])
assert.equal(names.length,54)
assert.equal(cues.length,2246)
assert.equal(new Set(cues).size,cues.length)
const stories=lines(await read('../../cases/credibility/holdout.jsonl'))
const held=stories.flatMap(r=>r.turns)
assert.ok(stories.length===24&&stories.every(r=>r.turns.length===5))
assert.equal(new Set(held.flatMap(t=>t.signals).map(s=>s.replace(/^-/,''))).size,54)
const training=new Set()
for(const reader of ['rvss','brainvss']){
  const raw=await read(input+reader+'/train.jsonl')
  const meta=JSON.parse(await read(input+reader+'/manifest.json'))
  assert.equal(meta.sha256,createHash('sha256').update(raw).digest('hex'))
  const rows=lines(raw)
  assert.equal(rows.length,meta.rows)
  assert.equal(rows.length,new Set(rows.map(r=>key(r.text))).size)
  for(const row of rows){
    assert.ok(row[reader])
    assert.ok(Object.entries(row.signals).every(([id,dir])=>names.includes(id)&&[1,-1].includes(dir)))
    training.add(key(row.text))
  }
  console.log(reader,rows.length,'verified readings')
}
const gallery=JSON.parse(await read('../../../../docs/examples.json'))
for(const text of [...gallery.map(t=>t.text),...held.map(t=>t.say)])assert.ok(!training.has(key(text)))
console.log(held.length,'profile turns,',gallery.length,'gallery entries, zero normalized matches in v3')
