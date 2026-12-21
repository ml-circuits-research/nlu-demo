// Visible question pairs. Submit both CLI modes through pworker.
//   node questions.mjs --prepare
//   node questions.mjs MODE ARCHIVE.zip OUTPUT_FILE
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {mkdir,open,readFile,writeFile} from 'node:fs/promises'
import {resolve,dirname} from 'node:path'
import manifest from '../../../../docs/build/manifest.mjs'
import {sentences} from '../../../../../wireVM-webmeet/models/common/training/translate.mjs'
import {policyConfig} from '../../../../../wireVM-webmeet/models/profiling/interview/policy-config.mjs'
import {interviewTools} from '../../../../../wireVM-webmeet/wireVMTools/profiling/interview.mjs'
import {start,initial} from '../../../../../wireVM-webmeet/wireVMTools/diagram/scene.mjs'

const sha=bytes=>createHash('sha256').update(bytes).digest('hex')
const message=e=>String(e?.message??e)
const jsonl=text=>text.trimEnd().split('\n').map(JSON.parse)
const source=await readFile(new URL('../../cases/context/questions.jsonl',import.meta.url))
const casesSha256=sha(source)
assert.equal(casesSha256,'cd462fb6eebfcd0342ac71cbba9d49b756f42b2aec00c9aafc0c8fed2dcb23c7')
const cases=jsonl(source.toString('utf8'))
assert.equal(cases.length,16)
assert.equal(new Set(cases.map(x=>x.id)).size,cases.length)
assert.equal(new Set(cases.map(x=>x.answer)).size,cases.length)
const bank=new Map(policyConfig.bank.map(a=>[a.id,a]))
const sides=['left','right']
for(const row of cases){
  assert.notEqual(row.left.axis,row.right.axis)
  for(const side of sides){
    const {axis,question,direction}=row[side]
    assert.equal(question,bank.get(axis)?.question)
    assert([-1,1].includes(direction))
  }
}
const folder=new URL('../../results/context/questions/',import.meta.url)
const path=new URL('readings.jsonl',folder)
const site=new URL('../../../../docs/build/nlu/',import.meta.url)
const reader=manifest.files['nlu/rvss.zip'].sha256

async function readings(partial=false){
  let text
  try{text=await readFile(path,'utf8')}
  catch(error){
    if(partial&&error.code==='ENOENT')text=''
    else throw error
  }
  assert(!text || text.endsWith('\n'),'Incomplete reading record')
  const rows=text?jsonl(text):[]
  assert(partial?rows.length<=cases.length:rows.length===cases.length)
  for(const [i,row] of rows.entries()){
    assert.equal(row.id,cases[i].id)
    assert.equal(row.input,sha(cases[i].answer))
    assert.equal(row.reader,reader)
    if(row.syntax===null)assert(row.error)
    else assert(typeof row.syntax==='string' && row.syntax.trim())
  }
  return {rows,readingsSha256:sha(text)}
}

// A failed proposal is a completed reader attempt too. Only an absent suffix
// can be prepared. Both halves of a pair always reuse these exact SOP bytes.
async function prepare(){
  const bytes=await readFile(new URL('rvss.zip',site))
  assert.equal(sha(bytes),reader)
  await mkdir(folder,{recursive:true})
  const prior=await readings(true)
  const pending=cases.slice(prior.rows.length)
  if(pending.length){
    const original=globalThis.fetch
    try{
      globalThis.fetch=async url=>{
        const file=new URL(url)
        assert(file.href.startsWith(site.href))
        return new Response(await readFile(file))
      }
      const {createReader,rvss}=await import(new URL('soplang-nlu.mjs',site))
      const engine=await createReader({strategy:rvss,readings:1,modelUrl:Uint8Array.from(bytes).buffer})
      try{
        const out=await open(path,'a')
        try{
          for(const {id,answer} of pending){
            const row={id,input:sha(answer),reader,syntax:null}
            try{
              const result=await engine.propose(answer)
              const sop=result.candidates?.[0]?.sop
              if(!sop)throw Error(result.error||'No rVSS reading')
              sentences(sop)
              row.syntax=sop
            }catch(error){row.error=message(error)}
            await out.writeFile(JSON.stringify(row)+'\n')
          }
        }finally{await out.close()}
      }finally{await engine.close()}
    }finally{globalThis.fetch=original}
  }
  const {rows,readingsSha256}=await readings()
  console.log(JSON.stringify({stage:'prepare',model:'rVSS',casesSha256,reader,readingsSha256,
    total:rows.length,invocations:pending.length,failed:rows.filter(r=>!r.syntax).map(r=>r.id)}))
}

// Only the first question is controlled. Subsequent decisions and any follow-up
// questions use the candidate's unchanged full runtime and its normal bank.
function initialState(axis){
  const entry=bank.get(axis)
  const tools=interviewTools(policyConfig,[entry])
  const ask={type:'tool.profile-ask',args:{action:'action.continue'}}
  const first=tools.execute(tools.initial,0,[],[ask])
  const interviewView=tools.snapshot(first.world)
  assert.equal(first.question,entry.question)
  assert.equal(interviewView.questions.length,1)
  assert.equal(interviewView.observations.length,0)
  const [question]=interviewView.questions
  assert.equal(question.axis,axis)
  assert.equal(question.status,null)
  return {...start(initial([])),interview:first.world,interviewView}
}

async function runSide(runtime,model,axis,reading){
  const state=initialState(axis)
  const [question]=state.interviewView.questions
  const row={question,runCalled:false,modelInvoked:false,decisions:0,calls:[],observations:[],
    closeStatus:null,followUp:null,error:null,failureStage:null}
  if(!reading.syntax)return {...row,error:reading.error,failureStage:'reader'}
  let stage='decode'
  try{
    const syntax=sentences(reading.syntax)
    stage='policy'
    row.runCalled=true
    const actual=await model.run(runtime,state,syntax)
    row.decisions=actual.decisions
    row.calls=actual.calls
    row.modelInvoked=actual.decisions>0
    row.response=actual.response
    if(actual.error)return {...row,error:actual.error,failureStage:'transaction'}
    assert(row.modelInvoked,'No policy decisions')
    stage='state'
    const result=runtime.interview.snapshot(actual.session.interview)
    const original=result.questions.find(q=>q.id===question.id)
    assert(original,'First question disappeared')
    row.closeStatus=original.status
    row.followUp=actual.interviewQuestion??null
    row.observations=result.observations
    assert(row.observations.every(o=>o.turn===1 && Number.isInteger(o.score) && o.score>=1 && o.score<=5))
    assert.equal(new Set(row.observations.map(o=>o.axis)).size,row.observations.length)
  }catch(error){row.error=message(error);row.failureStage=stage}
  return row
}

// Grade only committed observations. A score of three is recorded separately
// from an omitted axis. Extra scores have no directional labels in this set.
function grade(actual,expected){
  const valid=actual.modelInvoked && !actual.failureStage
  const observation=valid?actual.observations.find(o=>o.axis===expected.axis):undefined
  const score=observation?.score??null
  const direction=score===null?null:Math.sign(score-3)
  return {...actual,expected,score,direction,
    axisObserved:!!observation,directionCorrect:direction===expected.direction,
    answered:actual.closeStatus==='answered',
    extraScores:valid?actual.observations.filter(o=>o.axis!==expected.axis).length:0}
}

function summarize(pairs){
  const turns=pairs.flatMap(pair=>sides.map(side=>pair[side]))
  const count=fn=>turns.filter(fn).length
  const statuses={}
  for(const turn of turns){
    const status=turn.closeStatus??'open'
    statuses[status]=(statuses[status]??0)+1
  }
  return {pairs:pairs.length,turns:turns.length,modelInvoked:count(r=>r.modelInvoked),
    axisObserved:count(r=>r.axisObserved),omitted:count(r=>!r.axisObserved),
    balanced:count(r=>r.score===3),opposite:count(r=>r.direction===-r.expected.direction),
    directionCorrect:count(r=>r.directionCorrect),extraScores:turns.reduce((n,r)=>n+r.extraScores,0),
    closeStatus:statuses,unanswered:count(r=>!r.answered),
    failures:count(r=>r.failureStage),readerFailures:count(r=>r.failureStage==='reader'),
    bothAxes:pairs.filter(p=>p.bothAxes).length,bothDirections:pairs.filter(p=>p.bothDirections).length,
    bothAnsweredAndCorrect:pairs.filter(p=>p.bothAnsweredAndCorrect).length}
}

async function evaluate(mode,archive,output){
  assert(['toolVSS','wireVSS'].includes(mode))
  const {rows,readingsSha256}=await readings()
  const weights=sha(await readFile(archive))
  const {loadCandidate}=await import('../../../../../wireVM-webmeet/tools/simulation/load.mjs')
  const {runtime,model}=await loadCandidate(mode,resolve(archive))
  try{
    assert.equal(model.mode,mode)
    assert(runtime.interview && runtime.lib.config.ops.includes('tool.profile-close'))
    const pairs=[]
    for(const [i,c] of cases.entries()){
      const pair={id:c.id,input:rows[i].input,answer:c.answer,
        directionChanges:c.left.direction!==c.right.direction}
      for(const side of sides){
        const actual=await runSide(runtime,model,c[side].axis,rows[i])
        pair[side]=grade(actual,c[side])
      }
      pair.bothAxes=sides.every(s=>pair[s].axisObserved)
      pair.bothDirections=sides.every(s=>pair[s].directionCorrect)
      pair.bothAnsweredAndCorrect=pair.bothDirections&&sides.every(s=>pair[s].answered)
      pairs.push(pair)
    }
    assert.equal(sha(await readFile(archive)),weights,'Candidate changed during evaluation')
    const report={split:'development',mode,weights,reader,casesSha256,readingsSha256,
      menu:runtime.lib.config.dataset,positions:runtime.lib.config.positions,
      conversation:runtime.conversation,summary:summarize(pairs),
      directionChanges:summarize(pairs.filter(p=>p.directionChanges)),pairs}
    await mkdir(dirname(resolve(output)),{recursive:true})
    await writeFile(output,JSON.stringify(report,null,2)+'\n',{flag:'wx'})
    const {pairs:ignored,...summary}=report
    console.log(JSON.stringify(summary))
  }finally{await runtime.lib.close?.()}
}

const args=process.argv.slice(2)
if(args.length===1&&args[0]==='--prepare')await prepare()
else if(args.length===3)await evaluate(...args)
else throw Error('Use --prepare or MODE ARCHIVE.zip OUTPUT_FILE')
