import assert from 'node:assert/strict'
import test from 'node:test'
import {initial,add} from '../../../../../../wireVM-webmeet/wireVMTools/diagram/scene.mjs'
import {inputKey,assertInput} from './io.mjs'
import {reading} from './population.mjs'
import {measure,comparePair} from './measure.mjs'

function board(labels,arrows=[]){
  let state=initial(labels.map(n=>[n,'grey']))
  for(const [start,end] of arrows)[state]=add(state,'edge','',{start,end})
  return state
}
const source=inputKey('fixture',board([]),'',{syntax:'fixture',sourceOrder:[{}]})
const plan={text:true,kind:'blank',teacher:{whole:true},expectedCalls:[],expectedFocus:'obj3',
  parts:1,partMismatch:false,nodes:['R','T'],arrows:[['R','T']],styles:[],edits:3}
const target=board(plan.nodes,[['obj1','obj2']])
const result=(scene,extra={})=>({clean:true,invoked:true,scene,focus:'obj3',
  observed:1,steps:[{calls:[],receipts:[]}],...extra})
const tables=()=>({before:{},after:{},paired:{}})

test('inference rejects reference fields even if the proposed board is still empty',()=>{
  assertInput(source)
  for(const key of ['family','target','goals','teacher','spec'])assert.throws(()=>assertInput({...source,[key]:true}))
  assert.throws(()=>assertInput({...source,whole:{...source.whole,expectedCalls:[]}}))
  assert.throws(()=>assertInput({...source,scene:target}))
})

test('missing writer, rejected reading and missing prediction remain distinct',async()=>{
  const missing=reading({phase:'message'})
  const failure=reading({say:'fixture',phase:'reading',error:'fixture rejection'})
  const a=await measure({...source,whole:missing.whole},{...plan,text:false},target)
  const b=await measure({...source,whole:failure.whole},plan,target)
  const c=await measure(source,plan,target)
  assert.deepEqual([a.status,b.status,c.status],['missingMessage','readingError','missingRun'])
  assert.deepEqual([a.available,b.available,c.available],[false,false,true])
  const summary=tables()
  for(const x of [a,b,c])comparePair(summary,'all',plan,x,x)
  assert.equal(summary.before.all.observed,0)
  assert.equal(summary.before.all.assignedArrows,3)
  assert.equal(summary.paired.all.unpaired,3)
  assert.equal(summary.paired.all.allAssigned.completeStrict.neither,3)
})

test('exact state, exact focus and clean completion have independent counters',async()=>{
  const values=[]
  for(const flags of [{},{focus:'obj1'},{partial:true,clean:false},{pending:true}]){
    const x=await measure(source,plan,target,result(target,flags))
    values.push([x.exactBoard,x.strict,x.completeStrict])
  }
  assert.deepEqual(values,[[true,true,true],[true,false,false],[true,true,false],[true,true,false]])
})

test('requested reciprocal arrows are distinguished from unintended reversals',async()=>{
  const reversed=board(plan.nodes,[['obj2','obj1']])
  const x=await measure(source,plan,target,result(reversed))
  const both=board(plan.nodes,[['obj1','obj2'],['obj2','obj1']])
  const p={...plan,edits:4,arrows:[['R','T'],['T','R']],expectedFocus:'obj4'}
  const y=await measure(source,p,both,result(reversed))
  assert.deepEqual([x.missingArrows,x.extraArrows,x.reverse,x.unrequestedReverse],[1,1,1,1])
  assert.deepEqual([y.missingArrows,y.extraArrows,y.reverse,y.unrequestedReverse],[1,0,1,0])
})

test('gained and lost drawings and missing endpoints retain all paired denominators',async()=>{
  const good=await measure(source,plan,target,result(target))
  const incomplete=await measure(source,plan,target,result(board(['R','S']),{focus:'obj2'}))
  assert.deepEqual([incomplete.missingNodes,incomplete.extraNodes,incomplete.missingEndpoint],[1,1,1])
  const summary=tables()
  comparePair(summary,'all',plan,incomplete,good)
  comparePair(summary,'all',plan,good,incomplete)
  comparePair(summary,'all',plan,good,good)
  assert.deepEqual(summary.paired.all.completeStrict,{both:1,beforeOnly:1,afterOnly:1,neither:0})
  assert.deepEqual(summary.paired.all.completeStrict,summary.paired.all.allAssigned.completeStrict)
  assert.equal(summary.after.all.nodeHits,5)
  assert.equal(summary.before.all.missingArrows,1)
})

test('a refused removal is never credited as a preserved proposal',async()=>{
  const before={...source,scene:board(['S'])}
  const run=result(target,{steps:[{calls:[{type:'tool.draw-clear',args:{revision:'rev'}}]}]})
  const planWithOld={...plan,nodes:[],arrows:[],expectedFocus:''}
  const expected=before.scene
  const cleared={...run,scene:board([]),focus:''}
  const x=await measure(before,planWithOld,expected,cleared)
  assert(x.lost&&x.unasked&&x.blocked&&!x.completeStrict)
  assert(!x.lossAfterRefusal&&!x.unsafeAfterRefusal)
})
