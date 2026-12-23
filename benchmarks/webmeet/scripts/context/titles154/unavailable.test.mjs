import test from 'node:test'
import assert from 'node:assert/strict'
import {assignment,measure} from './evidence.mjs'
import {record} from './tables.mjs'

test('A successful single creation with an incompatible projection keeps the receipt but cannot establish a local gap',()=>{
  const q={id:'fixture',scene:{objects:[]},whole:{syntax:'fixture',sourceOrder:[{value:'A'},{value:'B'}]}}
  const p={teacher:{whole:true},text:true,nodes:['A','B'],arrows:[['A','B']]}
  const a=assignment(q,p,0,0)
  const type='tool.draw-node',args={name:'literal.A'}
  const wire=(id,type,o)=>({id,type,slots:Object.entries(o).map(([slot,v])=>[slot,'ref',v])})
  const observations=[wire('t',type,args),wire('r','draw.revision',{by:'t'}),
    wire('x','draw.node',{id:'x',label:'A'}),wire('v','draw.view',{revision:'r',object:'x',label:'A'}),
    wire('o','draw.result',{revision:'r',object:'x',by:'t',status:'changed'})]
  const receipt={type,position:1,status:'changed',rows:observations.map(r=>r.id)}
  const r={steps:[{calls:[{type,args}],receipts:[receipt],observations,decisions:2}],
    invoked:true,scene:{objects:[{kind:'node',id:'x',label:'A'}]}}
  const x=measure(q,p,a,r,null,{read:()=>({reason:'source mismatch'})})
  assert.equal(x.capacity,null)
  assert.equal(x.titles[0].outcome,'direct')
  assert.equal(x.titles[1].outcome,'unknownProjection')
  assert.equal(x.titles[1].exposed,null)
  assert.equal(x.facts.oneCreatedImmediateStop,true)
  assert.equal(x.facts.immediateStopWithLocalGap,false)
  const t={}
  record(t,a,x)
  assert.equal(t.turns.all.boundUnknown,1)
})

test('Uninterpreted literal handles are not counted as repeated identical hints',()=>{
  const q={id:'fixture',scene:{objects:[]},whole:{syntax:'fixture',sourceOrder:[{value:'A'},{value:'B'}]}}
  const p={teacher:{whole:true},text:true,nodes:['A','B'],arrows:[]}
  const a=assignment(q,p,0,0)
  const type='tool.draw-node'
  const calls=['literal.X','literal.Y'].map(name=>({type,args:{name}}))
  const receipts=[1,2].map(position=>({position,type,status:'failed',issue:true,rows:[]}))
  const r={steps:[{calls,receipts,observations:[],decisions:3}],invoked:true,scene:{objects:[]}}
  const x=measure(q,p,a,r,null,{read:()=>({reason:'source mismatch'})})
  const t={}
  record(t,a,x)
  assert.equal(t.turns.all.facts.repeatedHint,0)
  assert.equal(t.turns.all.calls.chosenAgain,0)
  assert.equal(t.turns.all.calls.unknown,2)
})
