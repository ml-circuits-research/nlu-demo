import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {checkEdit,checkGraph,profile,knowledge,graphScore} from '../benchmarks/webmeet/stories/grade.mjs'
import {tours,examples} from '../benchmarks/webmeet/stories/sources.mjs'
import {createSession} from '../docs/session.mjs'
import {wordFrames} from '../docs/demos.mjs'

test('The player reveals whole words, keeping punctuation and the original spacing',async()=>{
  const line='  We’re ready.\nDraw  “Intake” → Review!  '
  assert.deepEqual(wordFrames(line).map(({end})=>line.slice(0,end)),[
    '  We’re','  We’re ready.','  We’re ready.\nDraw','  We’re ready.\nDraw  “Intake”',
    '  We’re ready.\nDraw  “Intake” →',line
  ])
  for(const {say} of (await tours()).flatMap(story=>story.turns)){
    const frames=wordFrames(say)
    assert.equal(frames.length,say.trim().split(/\s+/u).length)
    assert.equal(frames.at(-1).end,say.length)
    assert.ok(frames.every(f=>f.ms>0))
    assert.ok(frames.reduce((sum,f)=>sum+f.ms,0)<=5801)
  }
})

test('Blank drawings, duplicate labels and reversed links cannot inflate partial scores',()=>{
  const expected={labels:['A','B'],edges:['A>B']}
  const cases=[{expected},{expected},{expected}]
  const rows=[{actual:{labels:[],edges:[]}},{actual:{labels:['A','A'],edges:['B>A']}},{actual:expected}]
  assert.deepEqual(graphScore(cases,rows),{
    drawn:2,structure:1,labels:{matched:3,total:6,extra:1},edges:{matched:1,total:3,extra:1}
  })
})

test('A changed but wrong target, collateral edit, reversed edge or sign must fail',()=>{
  const board={objects:[{id:'obj1',kind:'node',label:'Left',colour:'red'},{id:'obj2',kind:'node',label:'Right',colour:'red'},
    {id:'obj3',kind:'edge',start:'obj2',end:'obj1',label:''}],bars:[]}
  const after=structuredClone(board)
  const goal=['colour','Left','green']
  after.objects[1].colour='green'
  assert.ok(checkEdit(board,after,goal).length)
  after.objects[0].colour='green'
  assert.ok(checkEdit(board,after,goal).length)
  after.objects[1].colour='red'
  assert.deepEqual(checkEdit(board,after,goal),[])
  assert.deepEqual(checkGraph(board,{count:2,labels:['Left','Right'],edges:['Left>Right'],edgeLabels:{},nodeShapes:{},colours:{}}),['connections'])
  assert.equal(profile(['team','-lead'],['team','lead']).f1,.5)
  assert.equal(knowledge(['measure'],{knowledge:true,text:'measure',citations:[]}).ok,false)
})
test('Only user text and chapter headings reach the demo player',async()=>{
  const file=JSON.parse(await readFile(new URL('../docs/demos.json',import.meta.url)))
  const original=await tours()
  assert.equal(file.length,10)
  for(const [i,story] of file.entries()){
    assert.deepEqual(Object.keys(story).sort(),['id','summary','title','turns'])
    assert.deepEqual(story.turns,original[i].turns.map(({caption,say})=>({say,caption})))
  }
  const gallery=JSON.parse(await readFile(new URL('../docs/examples.json',import.meta.url)))
  const published=[]
  for(const module of ['profiling','diagram','knowledge'])published.push(...(await examples(module)).map(c=>c.say))
  assert.deepEqual(gallery.map(row=>row.text),published)
})
test('Gestures and typed corrections preserve target identity after a world reload',async t=>{
  const old=globalThis.fetch
  globalThis.fetch=async url=>new Response(await readFile(new URL(url)))
  t.after(()=>{globalThis.fetch=old})
  const chat=await createSession('rvss','browser',undefined,'wireVSS')
  t.after(()=>chat.close())
  chat.reset([])
  const obj=name=>chat.snapshot().objects.find(o=>o.label===name)
  const text=s=>chat.respond(s,undefined,'wireVSS')
  assert.equal((await text('Make Check blue.')).status,'refused')
  for(const msg of ['Draw a box Check','Make Check blue.', 'Make Check background red .',
    'Draw a diagram: Intake -> Check -> Release. Intake -> Hold -> Review.']){
    assert.equal((await text(msg)).status,'changed')
  }
  for(const [name,x,y] of [['Intake',311,-218],['Release',660,-120],['Hold',963,260],['Release',681,-217]]){
    const r=await chat.respond('Move the selected object.',{kind:'properties',via:'direct',target:obj(name).id,fields:{x,y}})
    assert.equal(r.status,'changed')
  }
  const saved=chat.saveWorld()
  chat.reset([])
  chat.loadWorld(saved)
  const previous=structuredClone(obj('Intake'))
  for(const [msg,name,key,value] of [['make Realse blue','Release','colour','blue'],['make Revew green','Review','colour','green'],['make Hold bigger','Hold','size','large']]){
    const before=chat.snapshot()
    const r=await text(msg)
    assert.equal(r.status,'changed')
    assert.deepEqual(checkEdit(before,chat.snapshot(),[key,name,value]),[])
  }
  assert.deepEqual(obj('Intake'),previous)
  assert.equal(obj('Check').background,'red')
  const answer=await text('What does a canary eat? What is a baby whale called?')
  assert.match(answer.text,/canary eats seeds/i)
  assert.match(answer.text,/whale is called a calf/i)
  assert.doesNotMatch(answer.text,/hand-core/)
  assert.ok(answer.citations.length)
  assert.ok(!chat.profileSnapshot()?.turn)
  chat.undo()
  assert.equal(obj('Hold').size,'medium')
  assert.equal(obj('Review').colour,'green')
})
