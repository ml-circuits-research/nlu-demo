// Visible development only. Inference modes must run under pworker.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFile,mkdir,open} from 'node:fs/promises'
import {join,dirname} from 'node:path'
import {isDeepStrictEqual as same} from 'node:util'
import {request} from '../../../../../wireVM-webmeet/wireVMTools/common/inference.mjs'
import {restore} from '../../../../../wireVM-webmeet/wireVMTools/common/state.mjs'
import {parseProgram} from '../../../../../wireVM-webmeet/wireVMTools/common/vm.mjs'
import {sentences} from '../../../../../wireVM-webmeet/models/common/training/translate.mjs'
import {policyConfig} from '../../../../../wireVM-webmeet/models/profiling/interview/policy-config.mjs'
import {loadCandidate} from '../../../../../wireVM-webmeet/tools/simulation/load.mjs'
import {openModel,dataset} from '../../../../../wireVM-webmeet/models/common/release.mjs'
import {policy} from '../../../../../wireVM-webmeet/tools/simulation/arms.mjs'

const sha=x=>createHash('sha256').update(x).digest('hex')
const hash=x=>sha(JSON.stringify(x))
const parse=x=>x.toString().trim().split('\n').map(JSON.parse)
const context=new URL('../../results/context/',import.meta.url)
const data=await readFile(new URL('continuity/cases.jsonl',context))
assert.equal(sha(data),'ea1b2c42bdf965f1dbcdb5a0e622f1b2f5eaccc69cfa1bac98577cc78fdf300c')
const drawings=parse(data).filter(e=>e.group==='draw').map(e=>{
  assert.equal(e.turns.length,1)
  const [t]=e.turns
  assert.equal(t.split,'dev')
  return t
})
assert.equal(drawings.length,32)
const plan=await readFile(new URL('visitors/preregistration.md',context),'utf8')
assert.equal(sha(plan),'c296ad88baeb828e13e7e2a70b892e951f56364efed41ee387739a35c83e901f')
const locks=Object.fromEntries([...plan.matchAll(/^\| (.+?) \| ([a-f0-9]{64}) \|$/gm)].map(m=>[m[1],m[2]]))
async function load(key){
  const bytes=await readFile(join(dataset,'datasets/profiling/interview-v6',key))
  assert.equal(sha(bytes),locks[key])
  return parse(bytes)
}
const cases=await load('development/balanced.jsonl')
const syntax=await load('development/readings/rvss.jsonl')
const people=cases.map(({id,turns},i)=>{
  const reading=syntax[i*5]
  const q=policyConfig.bank.find(q=>q.id===turns[0].axis)
  assert(q.question===turns[0].question&&reading.turn===1&&reading.id===id)
  return {id,q,reading,expected:turns[0].direction}
}).sort((a,b)=>hash([731,a.id]).localeCompare(hash([731,b.id])))
assert.equal(people.length,108)
const ask={type:'tool.profile-ask',args:{action:'action.continue'}}
const [mode,archive,output]=process.argv.slice(2)
const dry=mode==='check'
const available=[]
async function loadRuntime(){
  if(!dry)return loadCandidate(mode,archive,available)
  const {runtime}=await openModel('wireVSS',{weights:false,observer:'typed'})
  return {runtime:await policy(runtime,'frozen',available)}
}
const {runtime,model}=await loadRuntime()
const tools=runtime.interview
const board=s=>[s.scene.objects,s.scene.bars]
const start=row=>restore(runtime.host,row.initial_world)
const drawingEffect=(actual,expected)=>({
  boardMatches:same(board(actual),board(expected)),focusMatches:same(actual.focus,expected.focus),
  pendingMatches:same(actual.pending,expected.pending),objects:board(actual)})
function profile(state,q){
  available.splice(0,available.length,q)
  const {world,question}=tools.execute(tools.initial,0,[],[ask])
  assert.equal(question,q.question)
  available.splice(0,available.length,...policyConfig.bank)
  return {...state,interview:world,interviewView:tools.snapshot(world)}
}
async function reference(row){
  const state=start(row)
  const tx=request(runtime,state,sentences(row.syntax))
  for(const call of parseProgram(row.calls))await tx.step(call)
  return tx.finish().session
}
async function predict(state,reading){
  const result=await model.run(runtime,state,sentences(reading))
  const {decisions,calls,error,response,session}=result
  assert(session&&Array.isArray(calls))
  const view=tools.snapshot(session.interview??tools.initial)
  return {session,log:{calls,decisions,invoked:decisions>0,error:error??null,response,view}}
}
function usable(log){return log.invoked&&!log.error}
async function run(){
  // Labels, grading and initial preparation are outside model.run.
  const states=[]
  for(const row of drawings)states.push(await reference(row))
  const assignment=people.map(({id},i)=>[id,drawings[i%drawings.length].order])
  const identity={cases:sha(data),assignment:hash(assignment),visitorPlan:sha(plan),script:sha(await readFile(import.meta.filename))}
  if(dry){
    for(const {q} of people)assert.equal(profile(start(drawings[0]),q).interviewView.questions[0].axis,q.id)
    console.log(identity,'valid prepared worlds',states.length,'assignments',assignment.length,'unreadable',people.filter(p=>!p.reading.syntax).length,
      'reference visual changes',states.filter((s,i)=>!same(board(s),board(start(drawings[i])))).length)
    return
  }
  const weights=sha(await readFile(archive))
  await mkdir(dirname(output),{recursive:true})
  const file=await open(output,'wx')
  try{
    for(const [i,{id,q,reading,expected}] of people.entries()){
      const j=i%drawings.length,row=drawings[j],gold=states[j]
      const initial=start(row)
      const withQuestion=profile(start(row),q)
      const [first]=withQuestion.interviewView.questions
      const blank=await predict(initial,row.syntax)
      const open=await predict(withQuestion,row.syntax)
      const draw=(r,s)=>({...r.log,...drawingEffect(r.session,gold),
        profileChanged:!same(r.log.view,tools.snapshot(s.interview??tools.initial))})
      const record={...identity,weights,mode,id,fixture:q.id,expected,answer:reading.input,readerFailure:!reading.syntax,
        drawing:row.order,command:row.text,initial:board(initial),goal:board(gold),
        blank:draw(blank,initial),open:draw(open,withQuestion),reply:null}
      const pending=open.log.view.questions.filter(t=>t.status===null)
      if(reading.syntax&&pending.length===1&&pending[0].id===first.id&&pending[0].axis===q.id){
        // On refusal the executor itself supplies the unchanged state.
        const reply=await predict(open.session,reading.syntax)
        const from=open.log.view.observations.length
        const obs=reply.log.view.observations.slice(from)
        const score=usable(reply.log)?obs.find(o=>o.axis===q.id)?.score??null:null
        record.reply={...reply.log,score,boardChanged:!same(board(reply.session),board(open.session)),
          closed:reply.log.view.questions.find(t=>t.id===first.id)?.status,
          followUp:reply.log.view.questions.length>open.log.view.questions.length}
      }
      await file.writeFile(JSON.stringify(record)+'\n')
    }
    assert.equal(sha(await readFile(archive)),weights)
    console.log(mode,identity,weights)
  }finally{await file.close()}
}
try{await run()}finally{await runtime.lib.close()}
