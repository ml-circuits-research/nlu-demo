import {createSession} from './docs/session.mjs'
import {readFile,writeFile} from 'node:fs/promises'
import {examples,tours} from './benchmarks/webmeet/stories/sources.mjs'
import {checkGraph,checkEdit,graph} from './benchmarks/webmeet/stories/grade.mjs'
globalThis.fetch=async url=>new Response(await readFile(url))
const mode=process.argv[2],suite=await tours()
const edits=JSON.parse(await readFile('benchmarks/webmeet/stories/edits.json'))
const diagrams=await examples('diagram')
const data={commit:'0d07ff2',mode}
async function save(){await writeFile('../audit-'+mode+'.json',JSON.stringify(data,null,2)+'\n')}
const chat=await createSession('rvss','browser',undefined,mode)
const examplesFromReview=['Connect Client to API.','Add a node named Database.','Make Client red.','Draw a flow from Start to Review to Finish.','Could you link the client with the API, please?','Put a box for the database under the API and join them.','My name is Alex.','What is my name?']
async function run(say,goal,raw=false){
  const before=chat.snapshot()
  globalThis.counters={model:0,read:0}
  globalThis.rawOnly=raw
  let r
  try{r=await chat.respond(say,undefined,raw?'off':'mini')}catch(error){r={status:'error',text:error.message}}
  const board=chat.snapshot()
  let errors=[]
  try{if(goal)errors=Array.isArray(goal)?checkEdit(before,board,goal):checkGraph(board,goal)}catch(error){errors.push(error.message)}
  return {say,kind:r.command?.kind,...globalThis.counters,status:r.status,text:r.text,calls:r.program,errors,...(goal?{ok:r.status==='changed'&&!errors.length}:{}),actual:graph(board)}
}
const summary=rows=>({n:rows.length,shortcut:rows.filter(r=>r.kind).length,model:rows.filter(r=>r.model).length,read:rows.filter(r=>r.read).length,changed:rows.filter(r=>r.status==='changed').length,ok:rows.filter(r=>r.ok).length})
try{
  data.review=[]
  for(const say of examplesFromReview){
    chat.reset([['Client','blue'],['API','teal']])
    const row=await run(say)
    console.log(say,row.kind,row.model,row.status,row.text.slice(0,50))
    data.review.push(row)
  }
  const states=[]
  for(const story of suite){
    chat.reset([])
    let n=0
    for(const step of story.turns){
      if(step.module!=='diagram'){await run(step.say);continue}
      const goal=step.example?diagrams.find(x=>x.id===step.example).expected:edits[story.id][n++]
      states.push({id:story.id,save:chat.saveWorld(),goal,say:step.say,live:await run(step.say,goal)})
    }
  }
  data.live=states.map(({live})=>live)
  console.log('Live',summary(data.live),'edits',summary(states.filter(s=>Array.isArray(s.goal)).map(s=>s.live)))
  for(const type of ['diagram','unseen','transfer']){
    data[type]=[]
    for(const item of await examples(type)){
      chat.reset([])
      data[type].push(await run(item.say,item.expected))
    }
    console.log(type,summary(data[type]))
  }
  await save()
  data.strict=[]
  for(const state of states){
    chat.loadWorld(state.save)
    data.strict.push(await run(state.say,state.goal,true))
  }
  console.log('Model, same board',summary(data.strict),'edits',summary(data.strict.filter((s,i)=>Array.isArray(states[i].goal))))
  await save()
  data.strictSequence=[]
  let id
  for(const state of states){
    if(id!==state.id){chat.reset([]);id=state.id}
    data.strictSequence.push(await run(state.say,state.goal,true))
  }
  console.log('Model, from blank',summary(data.strictSequence))
  await save()
}finally{await chat.close()}
