// Read-only grading of completed archives. No policy invocation.
import assert from 'node:assert/strict'
import {readFile,writeFile} from 'node:fs/promises'
import {gunzipSync} from 'node:zlib'
import {sha,digest} from '../clutter-meta.mjs'
import {grade} from '../clutter.mjs'
import {pairs,pairHash,fileHash,cases,results,board} from './fixtures.mjs'

const rows=b=>b.toString().trimEnd().split('\n').map(JSON.parse)
const read=async name=>readFile(new URL(name,results))
const outcomes=await readFile(new URL('goals.jsonl',cases))
const goals=sha(outcomes)
assert.equal(goals,'72298e9f6b69efe18fe8d768e0b2e8599acdc6344acf09c115e5027075f3d17f')
const expected=new Map(rows(outcomes).map(c=>[c.id,c.expected]))
assert.equal(expected.size,48)
const fixtures=await read('fixtures.jsonl')
const reader=sha(await read('reader.json'))
const scoring=sha(await readFile(import.meta.filename))
const script=sha(await readFile(new URL('record.mjs',import.meta.url)))
const effect=sha(await readFile(new URL('../clutter.mjs',import.meta.url)))
assert.equal(effect,'a638b919913f8b2b0d3ea95d4dd73fa2721cc9a5a21a1f239a1207c7c32ef')
const valid=t=>Boolean(t.invoked&&!t.error&&t.decisions<=20)

function setupMatches(t,fixture){
  const state=fixture.state
  return valid(t)&&t.response===fixture.reply&&t.reply===fixture.reply&&
    ['scene','focus','pending','profile','memory','index','state'].every(k=>t.after[k]===state[k])
}
function verdict(c,b,run,f,config,own){
  const {turn:t,scene}=run
  const prefix=f.branches[b].prior
  if(own)assert.equal(run.prefix.length,prefix.length)
  else{
    assert.equal(run.prefixHash,digest(prefix))
    assert.deepEqual(t.input,f.branches[b].input)
  }
  const setup=own?run.prefix.every((x,i)=>setupMatches(x,prefix[i])):null
  const last=prefix.at(-1).state
  const intended=expected.get(c.id)[b]
  const {matches,delta}=grade(config,board(c),scene,[intended])
  const profile=t.after.profile!==last.profile
  const memory=t.after.memory!==last.memory
  const accepted=Boolean(t.invoked&&!t.error)
  const overBudget=t.decisions>20
  const final=Boolean(valid(t)&&matches&&!profile&&!memory&&!t.after.pending)
  return {accepted,overBudget,matches,profile,memory,pending:Boolean(t.after.pending),
    setup,final,pass:(!own||setup)&&final,delta}
}

export async function score(name){
  const path='runs/'+name+'/'
  const done=JSON.parse(await read(path+'done.json'))
  const raw=await read(path+'observed.jsonl.gz')
  assert.equal(sha(raw),done.log)
  const [head,...data]=rows(gunzipSync(raw))
  for(const k of ['weights','mode','condition'])assert.equal(head[k],done[k])
  assert.deepEqual([head.script,head.fileHash,head.pairHash,head.fixtures,head.reader],
    [script,fileHash,pairHash,sha(fixtures),reader])
  const fixed=rows(fixtures).filter(f=>f.condition===head.condition)
  assert.equal(data.length,pairs.length)
  assert.equal(fixed.length,pairs.length)
  const decisions=pairs.map((c,i)=>{
    const r=data[i],f=fixed[i]
    assert.equal(r.id,c.id)
    assert.equal(f.id,c.id)
    assert.equal(expected.get(c.id).length,2)
    assert.equal(expected.get(c.id)[0].target===expected.get(c.id)[1].target,c.family==='invariant')
    assert.equal(r.fixed.length,2)
    assert.equal(r.own.length,c.family==='answer'?0:2)
    assert.equal(r.family,c.family)
    assert.deepEqual(r.check,f.check)
    const result={id:c.id,family:c.family,check:r.check,sameCalls:r.sameCalls,sameScene:r.sameScene}
    for(const panel of ['fixed','own']){
      if(!r[panel].length)continue
      const a=r[panel].map((branch,b)=>verdict(c,b,branch,f,head.rules,panel==='own'))
      result[panel]={branches:a,correct:a.filter(b=>b.pass).length}
    }
    return result
  })
  const content=JSON.stringify({scoring,effect,goals,log:done.log,weights:head.weights,decisions})+'\n'
  const file=new URL(path+'effects.json',results)
  if(process.argv.includes('--check'))assert.equal(await readFile(file,'utf8'),content)
  else await writeFile(file,content,{flag:'wx'})
  console.log(name,decisions.filter(c=>c.fixed.correct===2).length,'prepared pairs',
    decisions.filter(c=>c.own?.correct===2).length,'own-history pairs')
}
for(const name of process.argv.slice(2).filter(x=>x!=='--check'))await score(name)
