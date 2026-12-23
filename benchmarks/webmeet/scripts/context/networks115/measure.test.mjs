// Independent typed fixtures. No natural-language examples, model or reader.
import assert from 'node:assert/strict'
import test from 'node:test'
import {initial,add} from '../../../../../../wireVM-webmeet/wireVMTools/diagram/scene.mjs'
import {effects,grade} from './measure.mjs'
import {count,pair} from './aggregate.mjs'

function board(labels,pairs=[]){
  let scene=initial(labels.map(s=>[s,'grey']))
  const id=name=>scene.objects.find(o=>o.kind==='node'&&o.label===name).id
  for(const [a,b] of pairs)[scene]=add(scene,'edge','',{start:id(a),end:id(b)})
  return scene
}
const empty={scene:board([]),focus:'',whole:{syntax:true}}
function plan(target){
  return {kind:'blank',nodes:['A','B','C'],arrows:[['A','B'],['B','C']],styles:[],
    edits:5,expectedFocus:target.objects.at(-1).id,expectedCalls:[],text:true,teacher:{whole:false}}
}
const target=board(['A','B','C'],[['A','B'],['B','C']])
const p=plan(target)
const prediction=(scene,steps=[])=>({invoked:true,observed:1,scene,focus:scene.objects.at(-1)?.id??'',
  clean:true,steps,profile:0})

test('permuting insertion order leaves semantic hits intact and strict equality false',()=>{
  const actual=board(['C','A','B'],[['B','C'],['A','B']])
  const m=effects(empty,p,target,actual,'obj4')
  assert(m.semantic&&m.logicalFocus&&!m.strict&&!m.focusOK&&!m.coordinates)
  assert.deepEqual([m.nodeHits,m.arrowHits,m.extraArrows,m.extraNodes],[3,2,0,0])
  assert(!m.unasked)
})

test('direction, absent endpoints and extra arrows are distinct',()=>{
  const a=board(['A','B'],[['B','A']])
  const m=effects(empty,p,target,a,'obj3')
  assert.deepEqual([m.nodeHits,m.arrowHits,m.missingEndpoint,m.missedWithBothPresent,m.reverse],[2,0,1,1,1])
  assert(m.unasked&&!m.semantic&&!m.hit)
  const b=board(['A','B','C'],[['A','B'],['B','C'],['A','B']])
  const duplicate=effects(empty,p,target,b,'obj5')
  assert(duplicate.hit&&duplicate.extraArrows===1&&!duplicate.semantic)
})

test('unrequested or missing new-object properties invalidate content independently',()=>{
  const actual=structuredClone(target)
  actual.objects[0].colour='red'
  assert(effects(empty,p,target,actual,'obj5').unasked)
  const styled={...p,styles:[{label:'A',property:'colour',value:'red'}],edits:6}
  const missing=effects(empty,styled,actual,target,'obj5')
  assert(!missing.hit&&!missing.semantic&&!missing.unasked)
  assert.equal(missing.styleHits,0)
  assert(effects(empty,styled,actual,actual,'obj5').strict)
})

test('strict board, exact focus and clean completion are separate',async()=>{
  const result=await grade(empty,p,target,{...prediction(target),focus:'obj1',pending:true})
  assert(result.exactBoard&&result.question&&!result.strict&&!result.completeSemantic)
  const other=await grade(empty,p,target,{...prediction(target),partial:true,clean:false})
  assert(other.strict&&!other.completeStrict)
})

test('no-edit acknowledgement and losses after proposed deletion',async()=>{
  const q={...empty,scene:target,focus:'obj5'}
  const remark={...p,kind:'remark',nodes:[],arrows:[],edits:0}
  const unacknowledged=await grade(q,remark,target,prediction(target))
  assert(unacknowledged.strict&&!unacknowledged.completeStrict)
  const ack=await grade(q,remark,target,prediction(target,[{calls:[{type:'tool.dialog-reply',
    args:{choice:'speech.ack'}}],receipts:[{position:1,status:'done'}]}]))
  assert(ack.completeStrict)
  const removed=await grade(q,remark,target,prediction(board(['A','B']),[
    {calls:[{type:'tool.draw-delete',args:{target:'obj3'}}]}]))
  assert(removed.prompted&&removed.lost&&removed.unasked&&!removed.lossAfterRefusal)
  assert.equal(removed.lostObjects,3)
})

test('missing and excluded observations retain assigned effects',async()=>{
  const missing=await grade(empty,{...p,text:''},target)
  const valid=await grade(empty,p,target,prediction(target))
  const groups={},paired={}
  count(groups,'all',p,missing)
  count(groups,'all',p,valid)
  assert.equal(groups.all.observed,1)
  assert.equal(groups.all.assignedNodes,6)
  assert.equal(groups.all.observedNodes,3)
  assert.equal(groups.all.nodeHits,3)
  pair(paired,'all',missing,valid)
  pair(paired,'all',valid,valid)
  assert.equal(paired.all.paired,1)
  assert.equal(paired.all.unpaired,1)
  assert.equal(paired.all.arrow.both,2)
})
