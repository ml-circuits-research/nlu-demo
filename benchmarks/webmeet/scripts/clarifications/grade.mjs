// Grade the saved trajectories only. No access to a model or inference process.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import {isDeepStrictEqual as equal} from 'node:util'

const root=process.argv[2]
const raw=await readFile(new URL('../../cases/clarifications/branches.json',import.meta.url))
const sessions=JSON.parse(raw)
const manifest=JSON.parse(await readFile(join(root,'manifest.json')))
assert.equal(createHash('sha256').update(raw).digest('hex'),manifest.cases)
const valid=t=>!t.readerError&&!t.error&&t.decisions>0
const value=(a,b)=>typeof a==='string'&&a.toLowerCase()===b.toLowerCase()
const asked=t=>valid(t)&&t.status.includes('question')&&Boolean(t.response)
function board(s,answer,[a,b]){
  const key=n=>'obj'+(s.nodes.indexOf(n)+1)
  const intact=t=>valid(t)&&equal(t.scene.objects.filter(o=>o.kind==='node').map(o=>[o.id,o.label]),
    s.nodes.map(n=>[key(n),n]))&&!t.scene.bars.length
  const open=asked(a)&&intact(a)&&a.scene.objects.length===s.nodes.length&&
    a.pending?.[0]===s.missing&&a.pending[1]===key(s.anchor)
  const [from,to]=s.missing==='to'?[s.anchor,answer]:[answer,s.anchor]
  const edge=b.scene?.objects.find(o=>o.kind==='edge')
  const applied=intact(b)&&!b.pending&&b.scene.objects.length===s.nodes.length+1&&
    edge?.start===key(from)&&edge.end===key(to)&&
    equal(a.scene?.objects,b.scene.objects.filter(o=>o.kind==='node'))
  return {open,applied,ok:open&&applied}
}
function personal(s,answer,turns){
  const a=turns[0],b=turns.at(-2),c=turns.at(-1)
  const key=t=>t.world?.entities.find(([,p,role])=>p==='user'&&role===s.role)?.[0]
  const waiting=t=>valid(t)&&Boolean(key(t))&&t.world.waiting[0]===key(t)&&
    t.world.waiting[2]===s.field&&!t.world.journal.length
  const scene=(t,detour)=>valid(t)&&!t.scene.bars.length&&equal(
    t.scene.objects.map(o=>[o.kind,o.label]),detour?[['node',s.node]]:[])
  const open=asked(a)&&waiting(a)&&scene(a,false)
  const retained=!s.detour||(waiting(turns[1])&&scene(turns[1],true)&&key(turns[1])===key(a))
  const stored=t=>scene(t,s.detour)&&Boolean(key(t))&&key(t)===key(a)&&
    !t.world.waiting.length&&t.world.journal.length===1&&
    t.world.journal.some(f=>f.positive&&f.subject===key(t)&&f.field===s.field&&value(f.value,answer))
  const applied=stored(b)
  const recalled=stored(c)&&equal(c.world.journal,b.world?.journal)&&
    c.findings.some(f=>f.subject===key(c)&&f.status==='known'&&f.field===s.field&&value(f.content,answer))&&
    value(c.response,answer+'.')
  return {open,retained,applied,recalled,ok:open&&retained&&applied&&recalled}
}
const results=[]
for(const {mode,reader} of manifest.isolation){
  const cases=(await readFile(join(root,reader+'-'+mode+'.jsonl'),'utf8')).trim().split('\n').map(JSON.parse)
  assert.equal(cases.length,2*sessions.length)
  const byKind={},details=[]
  for(const s of sessions){
    const grades=s.answers.map(([text,answer],i)=>{
      const run=cases.find(x=>x.id===s.id&&x.index===i)
      assert.deepEqual(run.turns.map(t=>t.text),[s.open,s.detour,text,s.recall].filter(Boolean))
      return (s.kind==='diagram'?board:personal)(s,answer,run.turns)
    })
    assert.equal(grades[0].open,grades[1].open)
    const counts=byKind[s.kind]??={pairs:0,asked:0,branches:0,complete:0,both:0}
    counts.pairs++
    counts.asked+=Number(grades[0].open)
    counts.branches+=grades.length
    counts.complete+=grades.filter(g=>g.ok).length
    const both=grades.every(g=>g.ok)
    counts.both+=Number(both)
    details.push({id:s.id,both,grades})
  }
  results.push({mode,reader,byKind,details})
}
console.log(JSON.stringify(results,null,2))
