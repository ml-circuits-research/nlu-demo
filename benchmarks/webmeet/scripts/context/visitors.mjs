// Scheduled development interviews. Submit via pworker.
// node scripts/context/visitors.mjs MODE ARCHIVE.zip OUTPUT.jsonl
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFile,mkdir,writeFile} from 'node:fs/promises'
import {resolve,join,dirname,basename} from 'node:path'
import {loadCandidate} from '../../../../../wireVM-webmeet/tools/simulation/load.mjs'
import {policyConfig} from '../../../../../wireVM-webmeet/models/profiling/interview/policy-config.mjs'
import {dataset} from '../../../../../wireVM-webmeet/models/common/release.mjs'
import {sentences} from '../../../../../wireVM-webmeet/models/common/training/translate.mjs'
import {start,initial} from '../../../../../wireVM-webmeet/wireVMTools/diagram/scene.mjs'

const [mode,archive,output]=process.argv.slice(2)
assert(['toolVSS','wireVSS'].includes(mode) && archive && output?.endsWith('.jsonl'))
const sha=b=>createHash('sha256').update(b).digest('hex')
const plan=await readFile(new URL('../../results/context/visitors/preregistration.md',import.meta.url),'utf8')
const preregistration=sha(plan)
assert.equal(preregistration,'c296ad88baeb828e13e7e2a70b892e951f56364efed41ee387739a35c83e901f')
const hashes=Object.fromEntries([...plan.matchAll(/^\| (.+?) \| ([a-f0-9]{64}) \|$/gm)].map(m=>[m[1],m[2]]))
assert.equal(Object.keys(hashes).length,9)
async function verified(file,key){
  const data=await readFile(file)
  assert.equal(sha(data),hashes[key],key)
  return data.toString('utf8')
}
async function rows(name){
  const key='development/'+name+'.jsonl'
  const text=await verified(join(dataset,'datasets/profiling/interview-v6',key),key)
  return text.trimEnd().split('\n').map(JSON.parse)
}
const lineage='tests/lineage/interview-cohort/counts.json'
const {counts}=JSON.parse(await verified(new URL('../../../../../wireVM-webmeet/'+lineage,import.meta.url),lineage))
const bank=new Map(policyConfig.bank.map(a=>[a.id,a]))
assert.equal(bank.size,54)
const majority=axis=>counts[axis].high>=counts[axis].low?1:-1
const schedule=await rows('balanced')
const people=(await Promise.all(['dev-a','dev-b','dev-c'].map(rows))).flat()
const readings=await rows('readings/rvss')
assert.equal(schedule.length,108)
assert.equal(people.length,108)
assert.equal(readings.length,540)
assert.equal(new Set(schedule.map(v=>v.id)).size,108)
for(const [i,{id,turns}] of schedule.entries()){
  const person=people[i]
  assert.equal(person.id,id)
  assert.equal(person.answers.length,5)
  assert.equal(turns.length,5)
  assert.equal(new Set(turns.map(t=>t.axis)).size,5)
  for(const [j,t] of turns.entries()){
    const row=readings[i*5+j]
    assert.equal(row.id,id)
    assert.equal(row.turn,j+1)
    assert.equal(row.reader,hashes['rVSS archive'])
    assert.equal(row.input,sha(person.answers[j]))
    assert(row.syntax===null?row.error:typeof row.syntax==='string' && row.syntax.trim())
    assert.equal(t.question,bank.get(t.axis).question)
    assert([-1,1].includes(t.direction))
  }
}
for(let i=0;i<5;i++){
  assert.equal(new Set(schedule.map(v=>JSON.stringify([v.turns[i].axis,v.turns[i].direction]))).size,108)
}
const matches=(q,entry)=>q?.axis===entry.id && q.prompt===entry.question && q.status===null

async function interview(runtime,model,available,entries,inputs){
  // Only actual public bank entries reach the tool. The policy receives its
  // ordinary state and one stored reading, without the schedule or test labels.
  const tools=runtime.interview
  available.splice(0,available.length,entries[0])
  const ask={type:'tool.profile-ask',args:{action:'action.continue'}}
  const initialAsk=tools.execute(tools.initial,0,[],[ask])
  let state={...start(initial([])),interview:initialAsk.world,interviewView:tools.snapshot(initialAsk.world)}
  assert.equal(initialAsk.question,entries[0].question)
  assert(matches(state.interviewView.questions.at(-1),entries[0]))
  const turns=[]
  let blockedBy=null
  for(const [i,entry] of entries.entries()){
    const {input,syntax,error}=inputs[i]
    const before=state.interviewView
    const question=before.questions.at(-1)
    if(!matches(question,entry))blockedBy??='mismatchedQuestion'
    const row={turn:i+1,input,readingError:error??null,blockedBy,question:blockedBy?null:question,
      calls:[],decisions:0,positions:[],observations:[],closeStatus:null,followUp:null,
      askedWithoutClosing:false,axes:before.axes,status:'blocked'}
    turns.push(row)
    if(blockedBy)continue
    if(!syntax){
      row.status=blockedBy='readerFailure'
      row.error=error
      continue
    }
    const used=new Set(before.questions.map(q=>q.axis))
    const next=i<4?[entries[i+1]]:policyConfig.bank.filter(a=>!used.has(a.id))
    available.splice(0,available.length,...next)
    // Record the size of the representation seen at every decision including
    // STOP. The original strategy receives the same representation unchanged.
    const begin=model.begin
    let actual
    try{
      model.begin=function(...args){
        const choose=begin.apply(this,args)
        return enc=>{
          row.positions.push(enc.features.length)
          return choose(enc)
        }
      }
      actual=await model.run(runtime,state,sentences(syntax))
    }catch(e){
      row.error=String(e?.message??e)
      row.decisions=row.positions.length
      row.status=blockedBy='inferenceFailure'
      continue
    }finally{
      model.begin=begin
    }
    row.calls=actual.calls
    row.decisions=actual.decisions
    row.response=actual.response
    assert.equal(row.decisions,row.positions.length)
    if(actual.error){
      assert.equal(actual.session,state)
      row.status=blockedBy='rejected'
      row.error=actual.error
      continue
    }
    assert(row.decisions>0)
    state=actual.session
    const after=tools.snapshot(state.interview)
    assert.equal(state.index,(i+1)*2)
    assert.deepEqual(after,state.interviewView)
    row.status='committed'
    row.axes=after.axes
    row.observations=after.observations.filter(o=>o.turn===i+1)
    assert(row.observations.every(o=>Number.isInteger(o.score) && o.score>=1 && o.score<=5))
    assert.equal(new Set(row.observations.map(o=>o.axis)).size,row.observations.length)
    row.closeStatus=after.questions.find(q=>q.id===question.id).status
    assert([0,1].includes(after.questions.length-before.questions.length))
    row.followUp=after.questions[before.questions.length]??null
    assert.equal(row.followUp?.prompt,actual.interviewQuestion)
    row.askedWithoutClosing=!!row.followUp && !row.closeStatus
    if(i<4 && !row.followUp)blockedBy='missingQuestion'
  }
  return {turns,final:state.interviewView}
}

function grade(visitor,expected){
  const turns=visitor.turns.map((row,i)=>{
    const {axis,direction,question}=expected.turns[i]
    const score=row.observations.find(o=>o.axis===axis)?.score??null
    return {...row,expected:{axis,direction,question},score,majority:majority(axis),
      extraScores:row.observations.filter(o=>o.axis!==axis).length}
  })
  return {id:expected.id,turns,final:visitor.final}
}

function measure(rows){
  const tally={correct:0,opposite:0,balanced:0,noEstimate:0,blocked:0,scored:0,
    majorityCorrectAll:0,majorityCorrectScored:0}
  for(const {status,expected,majority,score} of rows){
    const hit=Number(majority===expected.direction)
    tally.majorityCorrectAll+=hit
    if(status==='blocked')tally.blocked++
    else if(score===null)tally.noEstimate++
    else{
      tally.scored++
      tally.majorityCorrectScored+=hit
      const sign=Math.sign(score-3)
      if(!sign)tally.balanced++
      else if(sign===expected.direction)tally.correct++
      else tally.opposite++
    }
  }
  assert.equal(tally.scored+tally.noEstimate+tally.blocked,rows.length)
  return {...tally,scheduled:rows.length,accuracy:tally.scored?tally.correct/tally.scored:null,
    majorityAccuracyScored:tally.scored?tally.majorityCorrectScored/tally.scored:null,
    majorityAccuracyAll:tally.majorityCorrectAll/rows.length,coverage:tally.scored/rows.length}
}

function summarize(visitors,k){
  const prefixes=visitors.map(v=>v.turns.slice(0,k))
  const rows=prefixes.flat()
  const count=fn=>rows.filter(fn).length
  const positions=rows.flatMap(t=>t.positions)
  const profile=prefixes.flatMap(prefix=>{
    const axes=prefix.at(-1).axes
    return prefix.map(t=>({...t,score:t.status==='committed'?(axes[t.expected.axis]??null):null}))
  })
  const active=prefixes.reduce((n,p)=>n+Object.keys(p.at(-1).axes).length,0)
  const snapshot=measure(profile)
  const reply=measure(rows)
  assert.equal(reply.majorityCorrectAll,54*k)
  return {k,visitors:visitors.length,reached:prefixes.filter(p=>p.at(-1).status!=='blocked').length,
    completed:prefixes.filter(p=>p.at(-1).status==='committed').length,
    reply:{...reply,extraScores:rows.reduce((n,t)=>n+t.extraScores,0)},
    snapshot:{...snapshot,active,possible:54*visitors.length,activePerVisitor:active/visitors.length,
      unlabelledActive:active-snapshot.scored},
    process:{committed:count(t=>t.status==='committed'),readerFailures:count(t=>t.status==='readerFailure'),
      rejections:count(t=>t.status==='rejected'),inferenceFailures:count(t=>t.status==='inferenceFailure'),
      answered:count(t=>t.closeStatus==='answered'),declined:count(t=>t.closeStatus==='declined'),
      open:count(t=>t.question && !t.closeStatus),asked:count(t=>t.followUp),
      missingFollowUp:count(t=>t.turn<5 && t.status==='committed' && !t.followUp),
      askedWithoutClosing:count(t=>t.askedWithoutClosing),
      blockedByMismatch:count(t=>t.blockedBy==='mismatchedQuestion'),
      decisions:positions.length,maxPositions:positions.length?Math.max(...positions):null,
      meanPositions:positions.length?positions.reduce((a,b)=>a+b,0)/positions.length:null}}
}

async function evaluate(){
  const weights=sha(await readFile(archive))
  const name=basename(dirname(archive))+'/'+basename(archive)
  if(hashes[name])assert.equal(weights,hashes[name])
  const available=[]
  const {runtime,model}=await loadCandidate(mode,resolve(archive),available)
  try{
    assert.equal(model.mode,mode)
    assert(runtime.interview && runtime.lib.config.ops.includes('tool.profile-ask'))
    const visitors=[]
    for(const [i,v] of schedule.entries()){
      const entries=v.turns.map(t=>bank.get(t.axis))
      const visitor=await interview(runtime,model,available,entries,readings.slice(i*5,i*5+5))
      visitors.push(grade(visitor,v))
      if(visitors.length%36===0)console.log(name,visitors.length,'visitors')
    }
    assert.equal(sha(await readFile(archive)),weights,'Candidate changed during evaluation')
    const raw=visitors.map(v=>JSON.stringify(v)+'\n').join('')
    const report={split:'development',mode,name,weights,registeredArchive:hashes[name]===weights,
      menu:runtime.lib.config.dataset,conversation:runtime.conversation,positions:runtime.lib.config.positions,
      preregistration,hashes,script:sha(await readFile(new URL(import.meta.url))),results:sha(raw),
      storedReaderFailures:readings.filter(r=>!r.syntax).length,
      prefixes:[1,2,3,5].map(k=>summarize(visitors,k))}
    await mkdir(dirname(output),{recursive:true})
    await writeFile(output,raw,{flag:'wx'})
    await writeFile(output.slice(0,-6)+'.summary.json',JSON.stringify(report,null,2)+'\n',{flag:'wx'})
    console.log(name,weights,JSON.stringify(report.prefixes.at(-1)))
  }finally{
    await runtime.lib.close?.()
  }
}
await evaluate()
