// No sessions are opened. JSON on stdout is the only output.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {gunzipSync} from 'node:zlib'
import {compare,changed} from '../stories35/effects.mjs'
import {examine,summarize} from './measure.mjs'

const panels=process.argv.slice(2)
assert(panels.length&&new Set(panels).size===panels.length,'Supply distinct delivery99 panel/mode arguments')
const root=new URL('../../../',import.meta.url),sources={}
const hash=b=>createHash('sha256').update(b).digest('hex')
const read=path=>{
  const bytes=readFileSync(new URL(path,root))
  sources[path]=hash(bytes)
  return bytes
}
const lines=b=>b.toString().trimEnd().split('\n').map(JSON.parse)
const base='cases/context/stories35/',scripts='scripts/context/'
const pin=read(base+'check.json'),info=JSON.parse(pin)
assert.equal(hash(pin),'48ee3674fb2b066b790c4fe090a73d19e3a265879a037522f41b247dd158cf8a')
const messages=read(base+'messages.jsonl'),proof=read(base+'proof.jsonl')
assert.equal(hash(messages),info.messageHash)
assert.equal(hash(proof),info.proof)
assert.equal(hash(read(scripts+'stories35/effects.mjs')),info.effects)
const cases=lines(messages),references=lines(proof)
assert.equal(cases.length,14)
assert.equal(references.length,84)
for(const path of ['audit.mjs','measure.mjs'])read(scripts+'graph113/'+path)
for(const file of ['vm.mjs','wires.mjs'])read('../../../wireVM-webmeet/wireVMTools/common/'+file)
const recorder=hash(read(scripts+'delivery99/record.mjs'))
const protocol=hash(read(scripts+'delivery99/conversations.md'))
const grader=hash(read(scripts+'delivery99/journeys.mjs'))

function audit(panel){
  assert(/^[a-z0-9-]+\/(wireVSS|toolVSS)$/.test(panel),'Expected delivery99 panel/mode')
  const path='results/context/delivery99/'+panel+'/stories'
  const meta=read(path+'.json'),receipt=JSON.parse(meta),grade=JSON.parse(read(path+'-grade.json'))
  assert.equal(receipt.mode,panel.split('/')[1])
  assert.equal(receipt.suite,'stories')
  assert.equal(receipt.code,recorder)
  assert.equal(receipt.protocol,protocol)
  assert.equal(receipt.cases,info.messageHash)
  assert.equal(grade.source,hash(meta))
  assert.equal(grade.script,grader)
  assert.equal(grade.checks,hash(pin))
  const raw=gunzipSync(read(path+'.jsonl.gz'))
  assert.equal(hash(raw),receipt.raw)
  const rows=lines(raw)
  for(const n of [receipt.n,rows.length,grade.turns.length])assert.equal(n,references.length)
  const turns=[],stories=[]
  for(const story of cases){
    assert.equal(story.turns.length,6)
    const refs=references.slice(turns.length,turns.length+6)
    const labels=new Set(refs.flatMap(x=>x.after.scene.objects.filter(o=>o.kind==='node').map(o=>o.label)))
    const placements=[],group=[]
    let prior
    for(const {id,say} of story.turns){
      const i=turns.length,r=rows[i],gold=references[i],g=grade.turns[i]
      assert.equal(story.id,r.story)
      for(const entry of [r,gold,g])assert.equal(id,entry.id)
      assert.equal(say,r.say) // Collection integrity only. Never pass wording to the diagnostic.
      assert.deepEqual(r.before,prior??gold.before.scene)
      assert.equal(g.first,!prior)
      placements.push(...gold.effects.filter(e=>e.type==='tool.draw-place'))
      const view=compare(r.scene,gold.after.scene,placements)
      for(const key of Object.keys(view))assert.equal(view[key],g[key])
      assert.equal(g.edited,r.before.revision!==r.scene.revision)
      assert.equal(g.pass,r.clean&&g.edited&&g.semantic)
      assert.deepEqual(g.moves,gold.effects.map(e=>changed(e,r.before,r.scene)))
      assert.equal(g.required,g.moves.length)
      assert.equal(g.achieved,g.moves.filter(Boolean).length)
      const {story:storyID,before,scene,program,receipts,clean,status,invoked,approval}=r
      const turn=examine({id,story:storyID,before,scene,program,receipts,clean,status,invoked,approval},gold,g,labels)
      prior=scene
      group.push(turn)
      turns.push(turn)
    }
    const first=group.find(x=>!x.pass)
    stories.push({story:story.id,firstFailure:first?.id,reason:first?.first.reason,...summarize(group)})
  }
  const summary={all:summarize(turns),openings:summarize(turns.filter(r=>r.opening)),
    followups:summarize(turns.filter(r=>!r.opening))}
  for(const [key,{metrics:m}] of Object.entries(summary)){
    const saved=grade.summary[key]
    assert.deepEqual([m.turns,m.pass,m.required,m.achieved],[saved.n,saved.cleanCorrect,saved.required,saved.achieved])
  }
  assert.equal(summary.all.metrics.invoked,receipt.invoked)
  const {name,mode,weights,raw:trace,splitter,interpreter}=receipt
  return {panel,name,mode,weights,trace,splitter,interpreter,original:grade.summary,summary,stories,turns}
}

const reports=panels.map(audit)
const paired=reports.slice(1).map(variant=>{
  const base=reports[0],changes={}
  for(const k of ['node','arrow']){
    const counts={both:0,gained:0,lost:0,neither:0}
    for(const [i,turn] of variant.turns.entries())for(const observation of turn.observations){
      if(observation.action!==k)continue
      const original=base.turns[i].observations[observation.i]
      assert.equal(original.action,k)
      counts[original.hit?(observation.hit?'both':'lost'):(observation.hit?'gained':'neither')]++
    }
    changes[k]=counts
  }
  return {from:base.panel,to:variant.panel,changes}
})
console.log(JSON.stringify({study:'graph113',scope:'stories35 seen development traces',sources,paired,reports}))
