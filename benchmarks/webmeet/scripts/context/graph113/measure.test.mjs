import test from 'node:test'
import assert from 'node:assert/strict'
import {changed} from '../stories35/effects.mjs'
import {examine} from './measure.mjs'

const node=(id,label)=>({id,kind:'node',label})
const edge=(id,start,end)=>({id,kind:'edge',start,end})
const a=node('obj1','A'),b=node('obj2','B'),c=node('obj3','C')
const ab=edge('obj4',a.id,b.id),ba=edge('obj4',b.id,a.id),ac=edge('obj5',a.id,c.id)
const title=label=>({type:'tool.draw-node',prior:null,goal:{kind:'node',label}})
const link=(from,to)=>({type:'tool.draw-arrow',prior:null,goal:{kind:'edge',from,to}})
const made=(type,id)=>({type:'tool.draw-'+type,rows:[id],status:'changed'})
const scene=objects=>({objects})
function inspect({old=[],before=old,goal,actual,effects,program='',receipts}){
  const proof={before:{scene:scene(old)},after:{scene:scene(goal)},effects}
  const r={before:scene(before),scene:scene(actual),clean:true,invoked:true,approval:[],program,receipts}
  const moves=effects.map(e=>changed(e,r.before,r.scene))
  const g={moves,required:moves.length,achieved:moves.filter(Boolean).length,
    pass:moves.every(Boolean),first:!old.length,removed:before.filter(o=>!actual.some(x=>x.id===o.id)).map(o=>o.id)}
  return examine(r,proof,g,new Set([...old,...goal].filter(o=>o.kind==='node').map(o=>o.label)))
}

test('a wrong name and a missing name slot are different deficits',()=>{
  const common={goal:[a,b],effects:[title('A'),title('B')]}
  const one=inspect({...common,actual:[a],program:'@t1 tool.draw-node name=$literal.A'})
  const two=inspect({...common,actual:[a,c],program:'@t1 tool.draw-node name=$literal.A\n@t2 tool.draw-node name=$literal.C'})
  assert.equal(one.metrics.nameSlotShortfall,1)
  assert.equal(one.metrics.wrongNameLower,0)
  assert.equal(two.metrics.nameSlotShortfall,0)
  assert.equal(two.metrics.wrongNameLower,1)
  assert.equal(two.metrics.labelsNeverInStory,1)
  assert.equal(two.first.reason,'wrongName')
})

test('two explicit creation pointers are distinct from a lookup',()=>{
  const goal=[a,b,ab]
  const r=inspect({goal,actual:goal,effects:[title('A'),title('B'),link('A','B')],
    program:'@t1 tool.draw-arrow from=$new.literal.A to=$new.literal.B',
    receipts:[{...made('arrow',ab.id),rows:[a.id,b.id,ab.id],resolution:{rule:'relation',
      resolved:{from:a.id,to:b.id},endpoints:{from:{label:'A'},to:{label:'B'}}}}]})
  assert.equal(r.metrics.newEndSlots,2)
  assert.equal(r.metrics.requestedNameHints,2)
  assert.equal(r.metrics.nodeCalls,0)
  assert.equal(r.metrics.arrowHits,1)
  const q=inspect({goal,actual:[],effects:[title('A'),title('B'),link('A','B')],
    program:'@t1 tool.draw-arrow from=$literal.A to=$literal.B'})
  assert.equal(q.metrics.nameSlots,0)
  assert.equal(q.metrics.requestedPairHints,1)
  assert.equal(q.metrics.arrowHitsUpper,0)
})

test('a surviving reversed edge certifies a board swap only',()=>{
  const r=inspect({old:[a,b],goal:[a,b,ab],actual:[a,b,ba],effects:[link('A','B')],
    program:'@t1 tool.draw-arrow from=$obj2 to=$obj1',receipts:[made('arrow',ba.id)]})
  assert.equal(r.metrics.reversedAdded,1)
  assert.equal(r.metrics.reverseWitnesses,1)
  assert.equal(r.metrics.extraArrowsLower,0)
  assert.equal(r.metrics.extraArrowsUpper,1)
  assert.equal(r.metrics.arrowHits,0)
})

test('a proven successful slot cannot be spent again on a second request',()=>{
  const r=inspect({old:[a,b,c],goal:[a,b,c,ab,ac],actual:[a,b,c,ab],effects:[link('A','B'),link('A','C')],
    program:'@t1 tool.draw-arrow from=$obj1 to=$obj2',receipts:[made('arrow',ab.id)]})
  assert.equal(r.metrics.arrowSlotShortfall,1)
  assert.equal(r.metrics.fixedNodeOpportunities,1)
  assert.equal(r.metrics.reservedArrows,1)
  assert.equal(r.metrics.arrowHitsUpper,1)
})

test('inherited drift and a missing current endpoint can affect one requested link',()=>{
  const r=inspect({old:[a],before:[],actual:[],goal:[a,b,ab],effects:[title('B'),link('A','B')],
    receipts:[{type:'tool.draw-arrow',status:'incomplete',position:1}]})
  assert.equal(r.metrics.incompleteArrows,1)
  assert.equal(r.metrics.arrowCalls,0)
  assert.equal(r.metrics.priorEndMissing,1)
  assert.equal(r.metrics.newEndMissing,1)
  assert.equal(r.metrics.extraArrowsUpper,0)
})

test('a wrong name on a retained ID differs from removal and the allowed deletion of an edge',()=>{
  const r=inspect({old:[a,b,ab],goal:[a,b],actual:[node(a.id,'C')],
    effects:[{type:'tool.draw-delete',prior:link('A','B').goal,goal:null}]})
  assert.equal(r.metrics.removed,2)
  assert.equal(r.metrics.unrequestedLoss,1)
  assert.equal(r.metrics.lostNodes,1)
  assert.equal(r.metrics.wrongRetitles,1)
})

test('missing receipts leave application unknown and a reversed witness uncertified',()=>{
  const r=inspect({old:[a,b],goal:[a,b,ab],actual:[a,b,ba],effects:[link('A','B')],
    program:'@t1 tool.draw-arrow from=$obj2 to=$obj1'})
  assert.equal(r.metrics.unknownArrows,1)
  assert.equal(r.metrics.reverseWitnesses,0)
  assert.equal(r.metrics.extraArrowsUpper,1)
})

test('a rejected creation cannot add a new node in a fixed-node bound',()=>{
  const r=inspect({old:[a,b],goal:[a,b,ab],actual:[a,b],effects:[link('A','B')],
    program:'@t1 tool.draw-arrow from=$new.literal.C to=$obj2',
    receipts:[{type:'tool.draw-arrow',status:'failed'}]})
  assert.equal(r.metrics.arrowCalls,1)
  assert.equal(r.metrics.fixedNodeOpportunities,1)
  assert.equal(r.metrics.extraArrowsUpper,0)
})
