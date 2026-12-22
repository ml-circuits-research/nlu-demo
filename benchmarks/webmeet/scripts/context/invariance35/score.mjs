// Separate offline grading. Verify all original 300 decisions before summarising variants.
import assert from 'node:assert/strict'
import {readFile,writeFile} from 'node:fs/promises'
import {basename} from 'node:path'
import {gunzipSync,gzipSync} from 'node:zlib'
import {grade} from '../clutter.mjs'
import {sha,digest,fixtures} from '../clutter-meta.mjs'
import {compute,key} from './metrics.mjs'

const [mode,run,flag]=process.argv.slice(2)
const pin={toolVSS:'6d031ed3624396867a143b5571bc81fe4743096f946d1a487df33df61d184f72',
  wireVSS:'c889a8489f928f02eeaf7018ac189ccccdf956c1c44f606aa272ac5d7fc6dfd1'}
assert(Object.hasOwn(pin,mode))
assert(run&&basename(run)===run&&!run.includes('.')&&encodeURIComponent(run)===run)
assert(flag===undefined||flag==='--verify')
const cases=new URL('../../../cases/context/invariance35/',import.meta.url)
const results=new URL('../../../results/context/',import.meta.url)
const dir=new URL('invariance35/'+run+'/'+mode+'/',results)
const load=(name,base=dir)=>readFile(new URL(name,base))
const lines=bytes=>bytes.toString().trimEnd().split('\n').map(JSON.parse)
const jsonl=rows=>rows.map(r=>JSON.stringify(r)).join('\n')+'\n'
const check=await load('check.json',cases)
assert.equal(sha(check),'280ffe070c295846ef031f0a9f0098c270d413dcaef9d5ef1b1ece0054e3c379')
const frozen=JSON.parse(check)
assert.equal(frozen.issues.length,0)
for(const [k,v] of Object.entries(fixtures))assert.equal(frozen[k],v)
const before=await load('inputs.jsonl.gz',cases),expected=await load('goals.jsonl.gz',cases)
assert.equal(sha(before),frozen.inputs)
assert.equal(sha(expected),frozen.goals)
const tests=lines(gunzipSync(before)),goals=lines(gunzipSync(expected))
const done=JSON.parse(await load('done.json'))
const raw=await load('observed.jsonl.gz')
assert.equal(sha(raw),done.log)
const [header,...observed]=lines(gunzipSync(raw))
assert.equal(header.mode,mode)
assert.equal(header.inputs,frozen.inputs)
assert.equal(header.weights,done.weights)
assert.equal(header.menu,frozen.menu)
assert.equal(header.script,sha(await load('record.mjs',import.meta.url)))
const original=await load('transfer33/'+mode+'-transfer33-order32-731/diagram.jsonl',results)
assert.equal(sha(original),pin[mode])
const previous=new Map(lines(original).map(r=>[r.id,r]))
assert.equal(previous.size,300)
assert.equal(done.count,1700)
assert.equal(observed.length,done.count)
assert.equal(tests.length,done.count)
assert.equal(goals.length,done.count)
const trials=[]
for(const [i,test] of tests.entries()){
  const row=observed[i],goal=goals[i]
  const name=key(test.id,test.arm)
  assert.equal(key(row.id,row.arm),name)
  assert.equal(key(goal.id,goal.arm),name)
  assert(row.invoked&&row.mode===mode&&row.decisions===row.votes.length)
  assert.equal(row.before,digest(test.scene))
  assert.equal(row.after,digest(row.scene))
  assert.equal(row.syntax,sha(test.syntax))
  assert.equal(row.say,test.say)
  if(row.error)assert.deepEqual(test.scene,row.scene)
  const {matches,delta}=grade(header.contract,test.scene,row.scene,goal.expected)
  const accepted=!row.error
  const effect=accepted&&matches
  const pass=effect&&!row.pending&&!row.profileChanged
  const {scene,...record}=row
  const judged={...record,group:goal.group,swap:goal.swap,delta,pass,effect,accepted}
  if(test.arm==='original'){
    const prior=previous.get(row.id)
    assert.equal(prior.weights,header.weights)
    for(const k of ['before','syntax','invoked','error','decisions','calls','accepted','delta','after',
      'profileChanged','pending','effect','pass'])assert.deepEqual(judged[k],prior[k],name+' '+k)
  }
  trials.push(judged)
}
const {panels,pairs,overall,shared}=compute(trials)
assert.equal(pairs.length,1400)
assert.equal(overall.length,300)
const grades=gzipSync(jsonl(trials))
const paired=jsonl(pairs)
const summary={...done,original:sha(original),check:sha(check),script:header.script,
  scorer:sha(await readFile(import.meta.filename)),metrics:sha(await load('metrics.mjs',import.meta.url)),
  memoryChanges:trials.filter(r=>r.memoryChanged).length,grades:sha(grades),paired:sha(paired),shared,panels}
for(const [name,value] of [['grades.jsonl.gz',grades],['paired.jsonl',paired],
  ['summary.json',JSON.stringify(summary,null,2)+'\n']]){
  if(flag==='--verify')assert.deepEqual(await load(name),Buffer.from(value))
  else await writeFile(new URL(name,dir),value,{flag:'wx'})
}
console.log(JSON.stringify({mode,shared,verified:!!flag}))
