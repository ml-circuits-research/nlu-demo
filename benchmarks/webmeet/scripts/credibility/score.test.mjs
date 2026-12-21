import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {score} from './score.mjs'

test('signed profile scores penalize the opposite direction and do not count duplicates',()=>{
  const inputs=[{id:'one',turns:[{signals:['team','-order']},{signals:['team']},{signals:[]}]}]
  const output=[{id:'one',turns:[{actual:{team:1,order:1}},{actual:{team:1}},{actual:{},missing:true}]}]
  const {summary}=score(inputs,output)
  assert.equal(summary.f1,.5)
  assert.equal(summary.wrong,1)
  assert.equal(summary.hits,2)
  assert.equal(summary.extra,1)
  assert.equal(summary.exact,1)
  assert.equal(summary.silent,0)
  assert.equal(summary.missing,1)
  assert.equal(summary.complete,0)
})
test('story scores use five turns and count both directions when the speaker changes position',()=>{
  const inputs=[{id:'one',turns:[{signals:['team']},{signals:['-team']},{signals:[]},{signals:[]},{signals:[]}]}]
  const output=[{id:'one',turns:[{actual:{team:1}},{actual:{team:-1}},{actual:{}},{actual:{}},{actual:{}}]}]
  assert.equal(score(inputs,output).summary.f1,1)
  assert.throws(()=>score(inputs,[]))
  assert.throws(()=>score(inputs,[{...output[0],id:'wrong'}]))
})
test('anonymous dialogue scores have complete paired coverage',async()=>{
  const read=async p=>JSON.parse(await readFile(new URL(p,import.meta.url)))
  for(const version of ['before','after','follow']){
    const {rows,ledger}=await read('../../results/credibility/dialogue/'+version+'/ratings.json')
    assert.equal(rows.length,120)
    assert.equal(new Set(ledger.map(r=>r.id+'/'+r.round)).size,240)
    for(const row of rows)for(const order of [row.first,row.second]){
      assert.equal(Object.keys(order).length,8)
      for(const marks of Object.values(order))assert.ok(marks.length===4&&marks.every(n=>Number.isInteger(n)&&n>=0&&n<=4))
    }
  }
})
