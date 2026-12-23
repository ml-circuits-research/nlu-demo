// Synthetic typed examples only. No weights, policy, syntax engine or goals.
import assert from 'node:assert/strict'
import {test} from 'node:test'
import {parse} from '../../../../../../wireVM-webmeet/wireVMTools/common/parser.mjs'
import {coverage,diagnostic} from './cases.mjs'

test('match program order and target identity separately from previous exchanges',()=>{
  const base={excludingFind:['node','place','arrow'],targetMode:'created',direction:'above',parent:'f1',
    board:{edges:1},context:{speakers:['assistant']}}
  const samples=[base,{...base,direction:'below'},{...base,targetMode:'existing'},
    {...base,excludingFind:['node','arrow','place']},
    {...base,context:{speakers:['user','assistant']},targetMode:'existing'}]
  assert.deepEqual(coverage(samples,{sequence:base.excludingFind,identity:'created',relation:'above'}),{
    sequence:4,sameTarget:2,sameTargetAndRelation:1,sameTargetAndRelationParents:1,
    edgesAndAssistant:4,edgesAndExchange:1})
})

const api={parse,palette:{'p.above':'above'},host:{book:{direction:{above:'0 -1'}}}}
const node=(id,y)=>({id,label:id,kind:'node',x:10,y})
const expected={identity:'existing',target:'a',prior:'a',anchor:'b',index:0,vector:[0,-1]}
function inspect(program,status,after,earned=false){
  const scene={objects:[node('a',0),node('b',0)]}
  const raw={program,before:scene,scene:{objects:after},approval:[],receipts:status.map((s,i)=>
    ({type:'tool.draw-place',position:i+1,status:s}))}
  return diagnostic(api,{raw,audit:{detail:{}}},expected,{moves:[earned]},null,'certified')
}
test('a reversed move can change a drawing and fail the intended direction',()=>{
  const d=inspect('@t1 tool.draw-place target=$b relation=$p.above anchor=$a',['changed'],[node('a',0),node('b',-320)])
  assert.equal(d.places[0].binding,'reversed')
  assert.equal(d.places[0].directionMatch,true)
  assert.equal(d.physicallyCorrect,false)
  assert.equal(d.placementPoint,false)
})
test('same-ID rejection and skipped repeat stay visible as separate proposals',()=>{
  const cmd=' tool.draw-place target=$a relation=$p.above anchor=$a'
  const d=inspect('@t1'+cmd+'\n@t2'+cmd,['failed','skipped'],[node('a',0),node('b',0)])
  assert.deepEqual(d.places.map(c=>[c.binding,c.status]),[['sameObject','failed'],['sameObject','skipped']])
})
test('direction uses signed displacement and explicitly records independent grade',()=>{
  const d=inspect('@t1 tool.draw-place target=$a relation=$p.above anchor=$b',['changed'],[node('a',-640),node('b',0)],true)
  assert.equal(d.places[0].binding,'matched')
  assert(d.physicallyCorrect&&d.placementPoint)
})
