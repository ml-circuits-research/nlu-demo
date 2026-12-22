// Standalone audit of a complete autonomous half. Do not manufacture a completion
// record for the original paired benchmark when a prepared fingerprint differs.
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {isDeepStrictEqual as same} from 'node:util'
import {gunzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
import {compare,changed} from '../stories35/effects.mjs'
const root=new URL('../../../',import.meta.url)
const sha=x=>createHash('sha256').update(x).digest('hex')
const rows=buf=>buf.toString().trimEnd().split('\n').map(JSON.parse)
const files={}
function read(path){
  const data=readFileSync(new URL(path,root))
  files[path]=sha(data)
  return data
}
const base='cases/context/stories35/', results='results/context/stories35/'
const check=read(base+'check.json')
assert.equal(sha(check),'48ee3674fb2b066b790c4fe090a73d19e3a265879a037522f41b247dd158cf8a')
const info=JSON.parse(check)
const proof=read(base+'proof.jsonl'),goals=read(base+'goals.jsonl')
assert.equal(sha(proof),info.proof)
assert.equal(sha(goals),info.goals)
assert.equal(sha(read('scripts/context/stories35/effects.mjs')),info.effects)
const script=sha(read('scripts/context/stories35/record.mjs'))
const target=rows(proof),stories=rows(goals)
const key=process.argv[2]
assert(/^(wireVSS|toolVSS)-mass38-(authored|lookup|names|balanced45)-731$/.test(key))
const [header,...observed]=rows(gunzipSync(read(results+'runs/'+key+'/observed.jsonl.gz')))
assert.equal(header.script,script)
assert.equal(header.messageHash,info.messageHash)
assert.equal(header.check,sha(check))
assert.equal(header.condition,'input4')
assert.equal(header.prefixes,info.checks.input4.prefixes)
const controls=results+'controls/'+key+'/'
const diagram=rows(read(controls+'diagram.jsonl')),knowledge=rows(read(controls+'knowledge.jsonl')),profile=rows(read(controls+'interruptions.jsonl'))
assert.equal(diagram.length,300)
assert.equal(knowledge.length,246)
assert.equal(profile.length,108)
assert(diagram.concat(knowledge,profile).every(r=>r.weights===header.weights))
const autonomous=observed.filter(r=>r.history==='own')
assert.equal(autonomous.length,target.length)
const turns=[],whole=[]
for(const story of stories){
  let prior
  const placements=[],success=[]
  for(const gold of story.turns){
    const row=autonomous[turns.length],goal=target[turns.length]
    assert.equal(row.story,story.id)
    assert.equal(row.id,gold.id)
    assert.equal(row.id,goal.id)
    assert.equal(row.selected,header.mode)
    assert(row.invoked && row.decisions===row.votes.length)
    if(prior)assert.deepEqual(row.before,prior)
    else assert.deepEqual(row.before,goal.before)
    if(row.error)assert.deepEqual(row.before,row.after)
    prior=row.after
    placements.push(...goal.effects.filter(e=>e.type==='tool.draw-place'))
    const shape=compare(row.after.scene,goal.after.scene,placements)
    const sideEffect=row.after.profile!==goal.after.profile||row.after.memory!==goal.after.memory||!same(row.after.pending,goal.after.pending)
    const edited=row.before.scene.revision!==row.after.scene.revision
    const pass=shape.semantic&&!sideEffect&&!row.error&&edited
    const matched=goal.effects.filter(e=>!row.error&&changed(e,row.before.scene,row.after.scene)).length
    turns.push({id:row.id,pass,edited,sideEffect,matched,expected:goal.effects.length})
    success.push(pass)
  }
  whole.push({id:story.id,pass:success.every(Boolean)})
}
const single=Object.values(JSON.parse(read(controls+'knowledge.json')))[0].complete
const count=a=>a.filter(r=>r.pass).length
const groups={}
for(const r of diagram){
  const g=groups[r.group]??={right:0,total:0}
  g.total++
  if(r.pass)g.right++
}
const scores={right:0,wrongOrNeutral:0,unscored:0}
for(const r of profile){
  const a=r.reply
  if(!a||!a.invoked||a.error||!a.score)scores.unscored++
  else if(Math.sign(a.score-3)===r.expected)scores.right++
  else scores.wrongOrNeutral++
}
const summary={key,weights:header.weights,files,pairedCompletion:existsSync(new URL(results+'runs/'+key+'/done.json',root)),
  diagram:count(diagram),groups,knowledge:single,profile:scores,correctTurns:count(turns),correctStories:count(whole),
  effects:turns.reduce((n,t)=>n+t.matched,0),expected:turns.reduce((n,t)=>n+t.expected,0),turns,whole}
if(key.includes('-names-')){
  const reference=JSON.parse(readFileSync(new URL('results/context/mass38/names.json',root))).find(r=>r.key===key)
  assert.equal(summary.correctTurns,reference.own.turns.exact)
  assert.equal(summary.effects,reference.own.turns.effects)
  assert.deepEqual(summary.knowledge,reference.knowledge)
  assert.deepEqual(summary.profile,reference.profile)
  assert.equal(summary.diagram,reference.diagram)
}
const path=new URL('results/context/mass38/own44/'+key+'.json',root)
const data=JSON.stringify(summary,null,2)+'\n'
if(existsSync(path))assert.equal(readFileSync(path,'utf8'),data)
else writeFileSync(path,data,{flag:'wx'})
console.log(key,summary.diagram,groups.pair,summary.knowledge,summary.profile,summary.correctTurns,summary.correctStories,summary.effects,summary.expected)
