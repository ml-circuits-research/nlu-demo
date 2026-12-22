import assert from 'node:assert/strict'
import {test} from 'node:test'
import {readFile} from 'node:fs/promises'
import {gunzipSync} from 'node:zlib'
import {createHash} from 'node:crypto'
import {changed,compare} from './effects.mjs'

const read=name=>readFile(new URL('../../../cases/context/stories35/'+name,import.meta.url))
const lines=buf=>buf.toString().trimEnd().split('\n').map(JSON.parse)
const sha=x=>createHash('sha256').update(x).digest('hex')
const proof=lines(await read('proof.jsonl'))
const messages=lines(await read('messages.jsonl'))
const goal=lines(await read('goals.jsonl'))

test('frozen visitor messages, exclusions and separated pre-turn snapshots',async()=>{
  const info=JSON.parse(await read('check.json'))
  for(const [name,hash] of [['messages.jsonl',info.messageHash],['goals.jsonl',info.goals],
    ['proof.jsonl',info.proof],['readings.jsonl',info.readings]])assert.equal(sha(await read(name)),hash)
  const active=messages.flatMap(story=>story.turns)
  const withdrawn=lines(await read('draft.jsonl'))
  const hashes=[...active,...withdrawn].map(t=>sha(t.say.trim().toLowerCase())).sort()
  assert.equal(new Set(hashes).size,85)
  assert.deepEqual(JSON.parse(await read('exclude.json')),hashes)
  const ids=active.map(t=>t.id)
  assert.deepEqual(proof.map(g=>g.id),ids)
  for(const condition of ['input1','input4']){
    const bytes=await read(condition+'.jsonl.gz')
    assert.equal(sha(bytes),info.checks[condition].prefixes)
    const prefixes=lines(gunzipSync(bytes))
    assert.deepEqual(prefixes.map(p=>p.id),ids)
    for(const [i,p] of prefixes.entries()){
      assert.equal(p.transcript?.length??0,proof[i].before.index/2)
      assert.equal(p.history?.length??0,proof[i].before.index/2)
      assert.equal(p.decision.context.condition,condition)
      if(condition==='input1')assert.equal(p.decision.context.history,0)
      assert(Object.keys(p).every(k=>['id','sop','history','transcript','decision'].includes(k)))
    }
  }
})

test('all 299 requested edits need a change and reach the intended boards',()=>{
  let index=0,effects=0
  for(const story of goal){
    const placements=[]
    for(const [i,t] of story.turns.entries()){
      const row=proof[index++]
      assert.equal(t.id,row.id)
      if(i===0){
        assert.equal(row.before.scene.objects.length,0)
        assert(t.calls.length>=4&&t.calls.length<=10)
      }else assert(t.calls.length>=2&&t.calls.length<=5)
      assert.equal(t.calls.length,row.effects.length)
      for(const c of ['input1','input4']){
        assert.equal(row.targets[c].length,t.calls.length+1)
        assert.equal(row.targets[c].at(-1)[1],0)
      }
      for(const e of row.effects){
        assert(changed(e,row.before.scene,row.after.scene),row.id)
        assert(!changed(e,row.before.scene,row.before.scene),row.id)
        assert(!changed(e,row.after.scene,row.after.scene),row.id)
        if(e.type==='tool.draw-place')placements.push(e)
        effects++
      }
      assert(compare(row.after.scene,row.after.scene,placements).coordinates)
      assert(!compare(row.before.scene,row.after.scene,placements).semantic)
    }
  }
  assert.equal(index,84)
  assert.equal(effects,299)
})

test('semantic equality ignores identifiers and initial insertion coordinates only',()=>{
  const goal=proof[0].after.scene
  const actual=structuredClone(goal)
  const name=id=>id?'new.'+id:''
  for(const o of actual.objects){
    for(const k of ['id','start','end'])o[k]=name(o[k])
    o.members=o.members.map(name)
  }
  actual.layout.order=actual.layout.order.map(name)
  actual.objects.reverse()
  assert(compare(actual,goal,[]).coordinates)
  actual.objects.find(o=>o.kind==='node').x+=10
  assert(compare(actual,goal,[]).semantic)
  assert(!compare(actual,goal,[]).coordinates)
  const edge=actual.objects.find(o=>o.kind==='edge')
  edge.colour='blue'
  assert(!compare(actual,goal,[]).semantic)
  edge.colour='grey'
  actual.objects.push(structuredClone(edge))
  assert(!compare(actual,goal,[]).semantic)
  actual.objects.pop()
  const from=edge.start
  edge.start=edge.end
  edge.end=from
  assert(!compare(actual,goal,[]).semantic)
})

test('requested positions persist through a later rename',()=>{
  const place=proof.find(row=>row.id==='solar.4').effects.find(e=>e.type==='tool.draw-place')
  const goal=proof.find(row=>row.id==='solar.5').after.scene
  const actual=structuredClone(goal)
  const moved=actual.objects.find(o=>o.id===place.id)
  moved.y=0
  assert(compare(actual,goal,[]).semantic)
  assert(!compare(actual,goal,[place]).semantic)
})
