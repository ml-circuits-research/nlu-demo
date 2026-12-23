// Run once without any candidate before measuring either stage. Optionally
// inspect a complete prefix of the emitted candidate packets, without changing
// the protocol, the cache, a recorded decision, or any training material.
import assert from 'node:assert/strict'
import {editor} from '../networks115/reference.mjs'
import {effects as initialEffects} from '../networks115/measure.mjs'
import {archive} from './archive.mjs'
import {effects} from './effects.mjs'
import {measure} from './measure.mjs'
import {exposure} from './exposure.mjs'
import {empty} from './session.mjs'
import {packets,total,schedules} from './io.mjs'

const [cache,run,stage,stop=total,...more]=process.argv.slice(2)
assert(cache&&!more.length&&(!run||Object.hasOwn(schedules,stage)),
  'Usage: node verify.mjs CACHE [RUN STAGE [exclusivePacketEnd]]')
const {batch,actual}=archive(cache)
const index=exposure(),host=await editor()
const seen=new Set(),openings=new Set()
const counts={conversations:0,turns:0,edits:0,readable:0,shared:0,prefixes:0,observed:0,returned:0,
  failures:0,actualShared:0}
const problems=[]
for(const i of packets(0,1,stop)){
  const records=batch(i)
  const forecast=run?actual(run,stage,records).rows:null
  for(const [j,label] of records.labels.entries()){
    const q=records.input[j]
    assert(!seen.has(q.id)&&!openings.has(q.opening))
    seen.add(q.id)
    openings.add(q.opening)
    counts.conversations++
    counts.turns+=3
    counts.shared+=Number(label.shared)
    counts.readable+=q.turns.filter(r=>r?.syntax).length
    const [first]=label.states
    const open=initialEffects(empty(),first.goal,first.scene,first.scene,first.focus)
    assert(open.strict&&open.hit&&!open.unasked)
    for(const t of [1,2]){
      const before=label.states[t-1].scene,goal=label.states[t]
      const view=effects(host,before,goal,before,goal.scene,goal.focus)
      counts.edits+=view.changes.length
      if(!view.hit||view.unasked||!view.localFocus||view.missing){
        problems.push({id:q.id,t,changes:view.changes,layout:view.layout,focus:view.localFocus,
          extra:view.extra,attributes:view.attributes})
      }
    }
    if(forecast){
      let result
      try{result=await measure(host,index,stage,q,label,forecast[j])}
      catch(e){console.error('Candidate evidence failure',stage,i,j,q.id);throw e}
      for(const row of result.turns){
        counts.prefixes+=row.exposure.length
        counts.observed+=Number(row.observed)
        counts.returned+=Number(row.returned)
        counts.failures+=Number(row.available&&!row.returned)
        counts.actualShared+=Number(row.trained)
      }
    }
  }
}
if(+stop===total){
  assert.equal(counts.conversations,1384)
  assert.equal(counts.turns,4152)
  assert.equal(counts.readable,4123)
  assert.equal(counts.shared,23)
}
console.log(JSON.stringify({stage:stage??'references only',packets:+stop,
  index:index.sections,teacher:index.checked,counts,referenceFailures:problems.length,first:problems.slice(0,6)}))
assert.equal(problems.length,0)
