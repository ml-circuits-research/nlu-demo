import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {checkEdit,checkGraph,profile,knowledge,graphScore} from '../benchmarks/webmeet/scripts/stories/grade.mjs'
import {tours,examples} from '../benchmarks/webmeet/scripts/stories/sources.mjs'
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
  // The ten stories of the page since 2.0.167; those before it are the cases of benchmarks/webmeet/cases/model-only/visitors.json.
  const original=JSON.parse(await readFile(new URL('../scripts/starts162/demos.json',import.meta.url)))
  assert.equal(file.length,10)
  for(const [i,story] of file.entries()){
    assert.deepEqual(Object.keys(story).sort(),['id','summary','title','turns'])
    assert.deepEqual(story.turns.map(t=>Object.keys(t).sort().join()),story.turns.map(()=>'caption,say'))
    assert.deepEqual(story.turns,original[i].turns.map(({caption,say})=>({say,caption})))
  }
  const gallery=JSON.parse(await readFile(new URL('../docs/examples.json',import.meta.url)))
  const published=[]
  for(const module of ['profiling','diagram','knowledge'])published.push(...(await examples(module)).map(c=>c.say))
  // Since 1.2.165 a release adds examples of its own and takes away what the page no longer does; those of the cases stay as written.
  for(const row of gallery)assert.deepEqual(Object.keys(row).sort(),['level','module','source','text','topic'])
  // One is told in three sentences in place of one (owner, 24 December): scripts/starts162/stage.mjs.
  assert.deepEqual(gallery.filter(row=>!row.source.startsWith('release')&&!published.includes(row.text)).map(row=>row.topic),['The missing clarinet'])
})
