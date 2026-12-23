import test from 'node:test'
import assert from 'node:assert/strict'
import {assignment,measure,alternatives,bound} from './evidence.mjs'
import {record,paired} from './tables.mjs'
import {follow} from './follow.mjs'

// Minimal typed records. No natural-language inputs or model calls.
const type='tool.draw-node'
const source=values=>values.map(value=>({value}))
const candidates=values=>({names:new Set(values),direct:new Set(values),
  values:new Map(values.map(x=>['literal.'+x,x]))})
const ref=(type,id,kvs)=>({type,id,slots:Object.entries(kvs).map(([key,value])=>[key,'ref',value])})
const request=raw=>({type,args:{name:'literal.'+raw}})
const empty=()=>({calls:[],receipts:[],observations:[],decisions:1})
const created=(raw,label,id='x')=>{
  const observations=[
    ref(type,'t',{name:'literal.'+raw}),ref('draw.revision','r',{by:'t'}),
    ref('draw.node',id,{id,label}),ref('draw.view','v',{object:id,label,revision:'r'}),
    ref('draw.result','o',{object:id,revision:'r',by:'t',status:'changed'})]
  const receipt={position:1,type,status:'changed',rows:observations.map(w=>w.id)}
  return {calls:[request(raw)],observations,receipts:[receipt],decisions:2}
}

function prepare({steps=[empty()],labels=[],portions=[['A','B']],offered=portions,whole=portions.flat(),
  nodes=['A','B'],unknown=false}={}){
  const q={id:'fixture',scene:{objects:[]},whole:{syntax:'fixture',sourceOrder:source(portions.flat())}}
  const p={nodes,text:true,teacher:{whole:true},arrows:[nodes.slice(0,2)]}
  const a=assignment(q,p,0,0)
  const r={steps,invoked:true,regions:portions.map(x=>[source(x)]),
    scene:{objects:labels.map((label,i)=>({id:i?'x'+i:'x',kind:'node',label}))}}
  const reader={read:()=>unknown?{reason:'fixture'}:
    {whole:candidates(whole),parts:offered.map(candidates)}}
  return {a,p,q,r,run:grade=>measure(q,p,a,r,grade,reader)}
}

test('Source geometry counts repeated SOP entries, including a title in one entry',()=>{
  const {a}=prepare({nodes:['A B','C'],portions:[['A','B','C','A B']]})
  assert.deepEqual(a.goals[0].times,[[0,2],[3,4]])
  assert.equal(a.goals[0].width,'varied')
  assert.equal(a.goals[0].mention,'repeat')
  assert.deepEqual(alternatives([[2,4]],[[0,3],[2,3],[0,4],[2,4]]),['crossing','equal','longer','shorter'])
  assert.deepEqual(alternatives([[2,4]],[[0,2]]),[])
})

test('A selected name, a tool correction and a final name have distinct origins',()=>{
  const m=prepare({steps:[created('A','B')],labels:['B']})
  const grade={status:'observed',detail:{node:[false,true]},nodeHits:1,extraNodes:0,missingEndpoint:1}
  const x=m.run(grade)
  assert.deepEqual(x.titles.map(t=>t.outcome),['changedAway','correctedToName'])
  assert.deepEqual(x.titles[1].corrected,[0])
  assert.equal(x.facts.selectedLost,1)
  assert.equal(x.facts.notSelectedHit,1)
  assert.equal(x.facts.oneCreatedImmediateStop,true)
  assert.equal(x.facts.immediateStopWithLocalGap,true)
  assert.equal(x.titles[0].onEarlyStop,true)
  assert.deepEqual(x.uncertain,[])
  assert.throws(()=>m.run({...grade,detail:{node:[true,false]}}))
  assert.throws(()=>m.run({...grade,missingEndpoint:0}))
})

test('The same literal can be absent, unavailable, offered only elsewhere or left unused',()=>{
  const options={nodes:['A','B','C','D','E','F'],portions:[['A','F','B','C'],['D']],
    offered:[['A','F'],['D']],whole:['A','B','D','F'],steps:[created('A','A'),empty()],labels:['A']}
  const x=prepare(options).run()
  assert.deepEqual(x.titles.map(t=>t.outcome),
    ['direct','lostOnSplit','noWholeLiteral','callsElsewhere','noExactSpelling','otherNameSelected'])
  assert.equal(x.facts.oneCreatedImmediateStop,false)
  assert.equal(x.facts.immediateStopWithLocalGap,true)
  assert.equal(x.facts.selected,1)
  assert.equal(prepare().run().titles[0].outcome,'noCreateCall')
})

test('A refused call with a terminal repeated choice uses one opportunity',()=>{
  const step={calls:[request('A'),request('A')],observations:[],interrupted:true,decisions:2,
    receipts:[{position:1,type,issue:true,status:'failed',rows:[]},
      {position:2,type,status:'skipped',rows:[]}]}
  const x=prepare({steps:[step]}).run()
  assert.equal(x.facts.retries,1)
  assert.equal(x.facts.attempts,1)
  assert.equal(x.facts.lastStop,false)
  assert.equal(x.titles[0].outcome,'refused')
  assert.equal(x.capacity.tooFew,1)
  step.interrupted=false
  assert.equal(prepare({steps:[step]}).run().facts.attempts,2)
})

test('A reverted edit never satisfies a later part, and duplicate final labels fill a single goal',()=>{
  const m=prepare({steps:[{...created('A','A'),error:'failed'},empty()],portions:[['A'],['B']]})
  const x=m.run()
  assert.equal(x.titles[0].outcome,'rolledBack')
  assert.deepEqual(x.parts[1].before,[])
  assert.equal(x.facts.allStop,false)
  const y=prepare({steps:[created('A','A'),created('A','A','x1')],portions:[['A'],['A','B']],labels:['A','A']}).run()
  assert.equal(y.facts.hits,1)
  assert.equal(y.facts.extra,1)
  assert.equal(y.facts.duplicates,1)
  assert.equal(y.facts.wrong,0)
})

test('One slot per call and one hit per goal even when there are several local options',()=>{
  const attempt=(part,raw)=>({part,choice:{raw}})
  const projection={parts:[candidates(['A','B','C']),candidates(['D','X'])]}
  const slots=[attempt(0,'A'),attempt(1,'X'),attempt(1,'X'),attempt(1,'X'),attempt(1,'X')]
  const result=bound(['A','B','C','D','E','F'],slots,projection)
  assert.deepEqual(result,{requested:6,count:5,union:4,matched:2,selected:1,
    tooFew:1,notAvailable:1,misaligned:2,notChosen:1})
  assert.equal(bound(['A'],[attempt(0,'X')],projection),null)
  assert.equal(bound(['A'],[],{}),null)
})

test('Unknown observations, incomplete records and unknown projections do not become reliable stops or losses',()=>{
  const m=prepare()
  m.r.invoked=false
  assert.deepEqual(m.run().titles,[null,null])
  m.p.text=false
  assert.equal(m.run().disposition,'missingMessage')
  const step=empty()
  step.receipts.push({type,position:1,status:'incomplete',rows:[]})
  const y=prepare({steps:[step],unknown:true}).run()
  assert.equal(y.facts.anyIncompleteName,true)
  assert.equal(y.parts[0].end,'incomplete')
  assert.equal(y.titles[0].outcome,'unknownProjection')
  assert.equal(y.capacity,null)
  const bad=created('A','A')
  bad.observations.find(w=>w.type==='draw.revision').slots[0][2]='elsewhere'
  const z=prepare({steps:[bad],labels:['A']}).run()
  assert.equal(z.facts.uncertain,true)
  assert.equal(z.titles[0].outcome,'untracedHit')
})

test('Paired changes retain both losses and gains and exclude missing observations',()=>{
  const left=prepare({steps:[created('A','A')],labels:['A']})
  const right=prepare({steps:[created('B','B')],labels:['B']})
  const table={},rows={},other={}
  const x=left.run(),y=right.run()
  record(rows,left.a,x)
  follow(other,left.a,x)
  assert.equal(other.first.selection.requested,1)
  assert.equal(rows.titles.all.hits,1)
  paired(table,left.a,x,y)
  right.r.invoked=false
  paired(table,left.a,x,right.run())
  assert.deepEqual(table.titles.all.hit,{lost:1,gained:1})
  assert.equal(table.titles.all.unpaired,2)
  assert.equal(table.turns.all.delta.hits,0)
})
