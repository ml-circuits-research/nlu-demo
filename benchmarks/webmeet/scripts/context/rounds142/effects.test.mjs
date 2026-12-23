// Synthetic board transitions only. No visitor data or model is involved.
import test from 'node:test'
import assert from 'node:assert/strict'
import {add,initial} from '../../../../../../wireVM-webmeet/wireVMTools/diagram/scene.mjs'
import {effects} from './effects.mjs'
import {board,outcomes} from './measure.mjs'

const host={widths:{},kern:{},book:{scale:{medium:1,large:1.3},wide:{},equal:{}}}
const nodes=(...names)=>initial(names.map(label=>[label,'grey']))
const start=nodes('A','B')
const change=(scene,id,attrs)=>({...scene,objects:scene.objects.map(o=>o.id===id?{...o,...attrs}:o)})
const outline={op:'set',id:'obj1',target:'obj1',property:'colour',value:'red'}
const arrow={op:'arrow',id:'obj3',from:'obj1',to:'obj2'}
const check=(before,after,edits,focus='obj1')=>effects(host,start,{scene:after,edits,
  focus:edits.at(-1).id},before,after,focus)

test('reordered handles can satisfy a local edit and still miss the exact board',()=>{
  const before=nodes('B','A'),after=change(before,'obj2',{colour:'red'})
  const actual=check(before,after,[outline],'obj2')
  assert(actual.hit&&!actual.unasked&&actual.localFocus)
  const ref={scene:change(start,'obj1',{colour:'red'}),focus:'obj1'}
  const x=board(ref,{scene:after,stamp:{focus:'obj2'}})
  assert(x.logicalFocus&&x.content&&!x.strict&&!x.coordinates)
  const wrong=check(before,change(before,'obj1',{colour:'red'}),[outline])
  assert(wrong.unrelated&&wrong.unasked&&!wrong.hit)
  assert.deepEqual(wrong.changes[0].matchedElsewhere,['obj1'])
  const absent=check(nodes('B'),nodes('B'),[outline])
  assert(absent.missing&&!absent.hit)
  assert.deepEqual(check(after,after,[outline]).changes[0].reason,'already')
})

test('a rename requires the original identity and never credits replacing the node',()=>{
  const e={op:'rename',id:'obj1',target:'obj1',name:'C'}
  const renamed=change(start,'obj1',{label:'C'})
  assert(check(start,renamed,[e]).hit)
  const replaced=change(renamed,'obj1',{id:'obj3'})
  const result=check(start,replaced,[e],'obj3')
  assert(result.lost&&result.unasked&&!result.hit)
  assert.equal(result.extraNodes,1)
})

test('a new arrow has unique oriented endpoints and a fresh identity',()=>{
  const edge=(scene,a,b)=>add(scene,'edge','',{start:a,end:b})[0]
  const forward=edge(start,'obj1','obj2'),reverse=edge(start,'obj2','obj1')
  assert(check(start,forward,[arrow],'obj3').hit)
  const mistaken=check(start,reverse,[arrow],'obj3')
  assert(!mistaken.hit&&mistaken.unasked)
  assert.equal(mistaken.reverse,1)
  assert.equal(mistaken.extraArrows,1)
  assert.equal(mistaken.newReversals,1)
  assert.equal(check(reverse,reverse,[arrow]).newReversals,0)
  assert.equal(check(nodes('A'),nodes('A'),[arrow]).missingEndpoint,1)
  assert.equal(check(forward,forward,[arrow]).changes[0].reason,'already')
})

test('a new node, relative placement and scale are three independently measured effects',()=>{
  const edits=[{op:'node',id:'obj3',name:'C'},
    {op:'scale',id:'obj3',target:'obj3',direction:'grow'},
    {op:'place',id:'obj3',target:'obj3',anchor:'obj1',vector:[0,1]}]
  const fresh=nodes('A','B','C'),after=change(fresh,'obj3',{size:'large',x:0,y:90})
  const perfect=check(start,after,edits,'obj3')
  assert(perfect.hit&&!perfect.unasked&&perfect.localFocus)
  const wrong=check(start,fresh,edits,'obj3')
  assert.deepEqual(wrong.changes.map(e=>e.reason),['hit','unchanged','wrongSide'])
  const also=check(start,change(after,'obj2',{colour:'blue'}),edits,'obj3')
  assert(also.hit&&also.unasked&&also.unrelated)
  const moved=check(start,change(start,'obj1',{x:-120}),[{op:'move',target:'obj1',id:'obj1',vector:[-1,0]}])
  assert(moved.hit&&!moved.unasked)
})

test('final recovery is distinct from uninterrupted success',()=>{
  const clean={completeStrict:true,strict:true,exactBoard:true,clean:true,observed:true,available:true}
  const first=outcomes([{...clean,completeStrict:false},clean,clean])
  assert(!first.completeStrict&&first.recovery&&first.cleanFinal&&first.firstMiss===0)
  const all=outcomes([clean,clean,clean])
  assert(all.completeStrict&&!all.recovery&&all.firstMiss===null)
})
