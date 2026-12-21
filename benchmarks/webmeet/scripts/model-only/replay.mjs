// Replay the public browser entry point. The model sees the visitor's
// message only. Assertions run after the response has been committed.
import {caseDir,resultDir} from '../paths.mjs'
import {join} from 'node:path'
import {readFile,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {createSession} from '../../../../docs/session.mjs'
import release from '../../../../docs/model-comparison/webmeet.mjs'
import {tours,examples} from '../stories/sources.mjs'
import {checkGraph,checkEdit,graph,profile,knowledge} from '../stories/grade.mjs'
const [mode,output]=process.argv.slice(2)
const file=output??join(resultDir,'model-only','verified-'+mode+'.json')
assert.ok(['toolVSS','wireVSS'].includes(mode)&&file)
globalThis.fetch=async url=>{assert.equal(new URL(url).protocol,'file:');return new Response(await readFile(url))}
const json=async path=>JSON.parse(await readFile(join(caseDir,path)))
const diagrams=await examples('diagram'),edits=await json('stories/edits.json')
const chat=await createSession('rvss','browser',undefined,mode)
const results={mode,build:release.build,reader:'rvss',groups:{}}
const save=()=>writeFile(file,JSON.stringify(results,null,2)+'\n')
function report(name,rows){
  results.groups[name]=rows
  console.log(name,rows.length,'model',rows.filter(t=>t.decisions).length,'changed',rows.filter(t=>t.status==='changed').length,'passed',rows.filter(t=>t.ok).length)
}
async function run(id,say,goal,signals,facts){
  const before=chat.snapshot()
  let reply
  try{reply=await chat.respond(say)}catch(error){reply={text:error.message,status:'error'}}
  const board=chat.snapshot(),errors=[]
  if(!reply.decisions||reply.decision!==mode)errors.push('No model decision')
  if(goal){
    if(reply.status!=='changed')errors.push('Missing edit')
    errors.push(...(Array.isArray(goal)?checkEdit(before,board,goal):checkGraph(board,goal)))
  }else if(JSON.stringify(before.objects)!==JSON.stringify(board.objects)||JSON.stringify(before.bars)!==JSON.stringify(board.bars))errors.push('Unexpected edit')
  const observed=(reply.records??[]).map(r=>(r.value<0?'-':'')+r.axis)
  if(signals&&!profile(signals,observed).ok)errors.push('Profile differs')
  if(facts&&!knowledge(facts,reply).ok)errors.push('Missing fact or citation')
  return {id,say,goal,signals,facts,observed,text:reply.text,decisions:reply.decisions??0,status:reply.status,
    program:reply.program??'',errors,ok:!errors.length,actual:graph(board)}
}
try{
  const legacy=[]
  for(const story of await tours()){
    chat.reset([])
    let n=0
    for(const step of story.turns.filter(s=>s.module==='diagram')){
      const goal=step.example?diagrams.find(c=>c.id===step.example).expected:edits[story.id][n++]
      legacy.push(await run(story.id,step.say,goal))
    }
  }
  report('legacyDrawing',legacy)
  await save()
  const mixed=[]
  for(const story of await json('model-only/visitors.json')){
    chat.reset([])
    for(const step of story.turns)mixed.push(await run(story.id,step.say,step.expected,step.signals,step.facts))
  }
  report('visitors',mixed)
  await save()
  for(const group of ['transfer','diagram','knowledge','profiling']){
    const rows=[]
    for(const step of await examples(group)){
      chat.reset([])
      rows.push(await run(step.id,step.say,step.expected,step.signals,step.facts))
    }
    report(group,rows)
    await save()
  }
}finally{await chat.close()}
