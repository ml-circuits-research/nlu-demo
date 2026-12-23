// Recompare the exact decisions and delivered states of one frozen archive.
// Wall clock time is recorded separately and never used for grading.
import assert from 'node:assert/strict'
import {resolve,join} from 'node:path'
import {packets,header,hash,digest,store,document,load,code,schedules,projection} from './contract.mjs'

const [cache,history,current,out,stage,...rest]=process.argv.slice(2)
assert(!rest.length&&['paths100','sketch127'].includes(stage))
assert.equal(new Set([cache,history,current,out].map(x=>resolve(x))).size,4)
const withoutClock=({ms,...record})=>record
const state=v=>({scene:v.scene,focus:v.focus,pending:v.pending,consent:v.consent,undo:v.undo,
  clarification:v.clarification,profile:v.profile,turns:v.turns})
const actions=v=>v.steps?.map(s=>({calls:s.calls,decisions:s.decisions}))
const report={stage,code:code('drift.mjs'),totals:{assigned:0,sceneChanged:0,callChanged:0,changed:0},packets:[]}
const signature=p=>({
  mode:p.mode,stage:p.stage,variant:p.variant,weights:p.weights,sidecar:p.sidecar,reader:p.reader,
  menu:p.dataset,projection:p.projection,condition:p.condition,rules:p.rules,circuits:p.circuits,
  schedule:p.schedule,actualPredictions:p.actualPredictions,teacherForcing:p.teacherForcing,
  reusePrefix:p.reusePrefix,nominalSpans:p.nominalSpans,partialResults:p.partialResults,
  discussionFocus:p.discussionFocus,composeKnowledge:p.composeKnowledge
})
for(const i of packets()){
  const source=hash(header(cache,i,'input')),q=load(cache,i,'input')
  const [a,b]=[history,current].map(dir=>{
    const file=load(dir,i,'actual')
    const {policy}=file.meta
    assert.equal(file.meta.input,source)
    assert.equal(policy.stage,stage)
    assert.equal(policy.schedule,schedules[stage])
    assert.equal(policy.variant,projection.name)
    assert(policy.actualPredictions&&!policy.teacherForcing&&!policy.reusePrefix)
    assert.deepEqual(file.rows.map(x=>x.id),q.rows.map(x=>x.id))
    return file
  })
  const policy=signature(a.meta.policy)
  assert.deepEqual(policy,signature(b.meta.policy))
  report.policy??=policy
  assert.deepEqual(report.policy,policy)
  const receipt={input:source,original:hash(header(history,i,'actual')),current:hash(header(current,i,'actual'))}
  const compare=(fn,x,y)=>digest({value:fn(x)})!==digest({value:fn(y)})
  const rows=q.rows.map(({id},j)=>{
    const old=a.rows[j].whole,next=b.rows[j].whole
    const fields={sceneChanged:compare(state,old,next),callChanged:compare(actions,old,next),
      changed:compare(withoutClock,old,next)}
    report.totals.assigned++
    for(const [k,value] of Object.entries(fields))report.totals[k]+=Number(value)
    return {id,...fields,originalMs:old.ms,currentMs:next.ms}
  })
  const packet=store(out,i,'drift',receipt,rows)
  report.packets.push({index:i,...receipt,n:packet.n,raw:packet.raw})
}
console.log(report.totals,document(join(out,'summary.json'),report))
