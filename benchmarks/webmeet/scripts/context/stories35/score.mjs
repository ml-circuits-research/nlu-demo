// Offline only. No weights, syntax engine, runtime, visitor wording or predicted answers
// are needed to grade the resulting boards. Compare typed calls only as diagnostics.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFile,writeFile} from 'node:fs/promises'
import {basename} from 'node:path'
import {gunzipSync} from 'node:zlib'
import {isDeepStrictEqual as same} from 'node:util'
import {changed,compare} from './effects.mjs'

const [out,flag]=process.argv.slice(2)
assert(out&&basename(out)===out&&encodeURIComponent(out)===out&&!out.includes('..')&&out!=='.')
assert(flag===undefined||flag==='--verify')
const sha=x=>createHash('sha256').update(x).digest('hex')
const cases=new URL('../../../cases/context/stories35/',import.meta.url)
const run=new URL('../../../results/context/stories35/runs/'+out+'/',import.meta.url)
const frozen=name=>readFile(new URL(name,cases))
const raw=name=>readFile(new URL(name,run))
const lines=buf=>buf.toString().trimEnd().split('\n').map(JSON.parse)
const check=await frozen('check.json')
assert.equal(sha(check),'48ee3674fb2b066b790c4fe090a73d19e3a265879a037522f41b247dd158cf8a')
const info=JSON.parse(check)
assert.equal(info.effects,sha(await readFile(new URL('effects.mjs',import.meta.url))))
const proof=await frozen('proof.jsonl'),goals=await frozen('goals.jsonl')
assert.equal(sha(proof),info.proof)
assert.equal(sha(goals),info.goals)
const verified=lines(proof),stories=lines(goals)
const referenceTags=await frozen('references.json')
assert.equal(sha(referenceTags),'02c08a1c9ed0475ba15640f02f9c25f3087e7956eac7eba1d86f7a6d137e5d36')
const cues=new Map()
for(const [tag,ids] of Object.entries(JSON.parse(referenceTags)))for(const id of ids){
  assert(!cues.has(id)&&verified.some(r=>r.id===id))
  cues.set(id,tag)
}
const done=JSON.parse(await raw('done.json'))
const log=await raw('observed.jsonl.gz')
assert.equal(sha(log),done.log)
const [header,...observed]=lines(gunzipSync(log))
assert.equal(header.script,sha(await readFile(new URL('record.mjs',import.meta.url))))
assert.equal(header.weights,done.weights)
assert.equal(header.mode,done.mode)
assert.equal(header.condition,done.condition)
assert.equal(header.check,sha(check))
assert.equal(header.messageHash,info.messageHash)
assert.equal(header.prefixes,info.checks[header.condition].prefixes)
assert.equal(done.completions,2*verified.length)
assert.equal(observed.length,done.completions)

function overlap(expected,actual,eq){
  // Longest common subsequence. A repeated prediction can match a reference at most once.
  let prev=Array(actual.length+1).fill(0)
  for(const target of expected){
    const row=[0]
    for(const [j,item] of actual.entries())row.push(
      eq(target,item)?1+prev[j]:Math.max(prev[j+1],row[j]))
    prev=row
  }
  return prev.at(-1)
}
const type=(a,b)=>a.type===b.type

function divergence(reference,row){
  for(const [i,e] of reference.entries()){
    const c=row.calls[i]
    const vote=row.votes[i]
    if(!c)return vote?.op?('incomplete '+vote.op):row.error?'aborted':'early stop'
    if(!type(e,c))return 'operation'
    for(const [k,v] of Object.entries(e.args))if(c.args[k]!==v)return 'argument '+k
  }
  if(row.calls.length>reference.length)return 'extra call'
  return row.error?'aborted':'none'
}

function grade(history,story,index,gold,row,goal,placements){
  assert.equal(history,row.history)
  assert.equal(row.story,story.id)
  assert.equal(gold.id,row.id)
  assert.equal(gold.id,goal.id)
  assert.equal(row.selected,header.mode)
  assert(row.invoked&&row.decisions===row.votes.length)
  if(row.error)assert.deepEqual(row.before,row.after)
  if(history==='prepared'||!index){
    for(const k of ['scene','focus','pending','memory','state','profile','index'])
      assert.deepEqual(row.before[k],goal.before[k])
    if(header.condition==='input4')assert.equal(row.before.history,goal.before.history)
  }
  const before=row.before.scene,after=row.after.scene
  const reference=gold.calls
  assert.equal(reference.length,goal.effects.length)
  const shape=compare(after,goal.after.scene,placements)
  const sideEffect=row.after.profile!==goal.after.profile||row.after.memory!==goal.after.memory||
    !same(row.after.pending,goal.after.pending)
  const scene=shape.semantic&&!sideEffect
  const edited=before.revision!==after.revision
  const pass=scene&&!row.error&&edited
  const effects=goal.effects.map(e=>({action:e.type,field:e.field,
    matched:!row.error&&changed(e,before,after)}))
  const types=reference.map(c=>c.type)
  const predicted=row.calls.map(c=>c.type)
  const votes=row.votes.map(c=>c.op)
  const stop=votes.at(-1)===null
  return {history,story:story.id,id:row.id,turn:index+1,opening:index===0,ms:row.ms,
    reference:index===0?'opening':cues.get(row.id)??'other',
    count:reference.length,predicted:predicted.length,stop,error:row.error,edited,sideEffect,
    shape,scene,pass,precise:pass&&shape.coordinates,effects,
    matched:effects.filter(e=>e.matched).length,
    firstVote:votes[0]===types[0],firstCall:same(row.calls[0],reference[0]),
    opOverlap:overlap(reference,row.calls,type),callOverlap:overlap(reference,row.calls,same),
    exactOperations:stop&&same(types,predicted),exactCalls:stop&&same(reference,row.calls),
    divergence:divergence(reference,row),voteBeforeFailure:row.error?votes.at(-1):null}
}

const rows=[]
for(const [part,history] of ['own','prepared'].entries()){
  let n=0
  for(const story of stories){
    let prior
    const placements=[]
    for(const [i,gold] of story.turns.entries()){
      const state=verified[n],row=observed[part*verified.length+n]
      if(history==='own'&&prior)assert.deepEqual(row.before,prior)
      prior=row.after
      placements.push(...state.effects.filter(e=>e.type==='tool.draw-place'))
      rows.push(grade(history,story,i,gold,row,state,placements))
      n++
    }
  }
  assert.equal(n,verified.length)
}
function histogram(arr){
  const counts=new Map()
  for(const v of arr)counts.set(v,1+(counts.get(v)??0))
  return Object.fromEntries([...counts].sort((a,b)=>b[1]-a[1]))
}
function tally(rows){
  const sum=key=>rows.reduce((v,r)=>v+Number(r[key]),0)
  return {turns:rows.length,exact:sum('pass'),precise:sum('precise'),scene:sum('scene'),
    edited:sum('edited'),rejected:rows.filter(r=>r.error).length,sideEffect:sum('sideEffect'),
    expected:sum('count'),effects:sum('matched'),anyEffect:rows.filter(r=>r.matched>0).length,
    allEffects:rows.filter(r=>r.matched===r.count).length,predicted:sum('predicted'),
    firstVote:sum('firstVote'),firstCall:sum('firstCall'),sameOperations:sum('exactOperations'),
    sameCalls:sum('exactCalls'),orderedOperations:sum('opOverlap'),orderedCalls:sum('callOverlap'),
    stops:sum('stop')}
}
function groups(rows,key,summarize){
  const groups=Map.groupBy(rows,key)
  return Object.fromEntries([...groups].map(([k,items])=>[k,summarize(items)]))
}
function report(history){
  const all=rows.filter(t=>t.history===history)
  const perStory=groups(all,t=>t.story,seq=>({...tally(seq),lastState:seq.at(-1).scene,
    ...(history==='own'?{allTurns:seq.every(t=>t.pass)}:{})}))
  const times=all.map(t=>t.ms).sort((a,b)=>a-b)
  return {turns:tally(all),
    ...(history==='own'?{conversations:{total:stories.length,
      allTurns:Object.values(perStory).filter(s=>s.allTurns).length,
      lastState:Object.values(perStory).filter(s=>s.lastState).length}}:{}),
    opening:tally(all.filter(r=>r.opening)),followUp:tally(all.filter(r=>!r.opening)),
    complexity:groups(all,t=>t.count,tally),
    reference:groups(all,t=>t.reference,tally),
    position:groups(all,t=>t.turn,tally),
    actions:groups(all.flatMap(t=>t.effects),e=>e.action+(e.field?' '+e.field:''),
      subset=>({expected:subset.length,matched:subset.filter(e=>e.matched).length})),
    perStory,errors:histogram(all.map(r=>r.error).filter(Boolean)),
    firstDivergence:histogram(all.map(r=>r.divergence)),
    ms:{p50:times[Math.ceil(times.length/2)-1],p95:times[Math.ceil(.95*times.length)-1],max:times.at(-1)}}
}
const reportText=rows.map(t=>JSON.stringify(t)).join('\n')+'\n'
const summary={run:out,archive:header.archive,...done,proof:info.proof,record:header.script,
  scorer:sha(await readFile(import.meta.filename)),effects:info.effects,grades:sha(reportText),
  own:report('own'),prepared:report('prepared')}
for(const [name,value] of [['grades.jsonl',reportText],['summary.json',JSON.stringify(summary,null,2)+'\n']]){
  if(flag==='--verify')assert.equal((await raw(name)).toString(),value)
  else await writeFile(new URL(name,run),value,{flag:'wx'})
}
console.log(JSON.stringify({run:out,own:summary.own.turns,prepared:summary.prepared.turns,
  conversations:summary.own.conversations}))
