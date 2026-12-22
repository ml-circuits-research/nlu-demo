import assert from 'node:assert/strict'
import test from 'node:test'
import {isDeepStrictEqual} from 'node:util'
import {classify,summarize} from './classify.mjs'

const node=(id,label,colour='grey')=>({id,kind:'node',label,colour})
const edge=(id,start,end)=>({id,kind:'edge',start,end})
const a=node('a','Bay'),b=node('b','Farm'),expectedRed=node('a','Bay','red')
const picture=(...objects)=>({objects,bars:[],layout:{axis:'row',order:objects.filter(o=>o.kind==='node').map(o=>o.id)}})
const row=(expected,scene,n=1,before=picture(a,b))=>classify({before,expected,scene,effects:Array(n),hits:Array(n).fill(false),
  exact:isDeepStrictEqual(expected,scene)})
test('ignored and wrong property on another node are distinct',()=>{
  const e=picture(expectedRed,b)
  assert.equal(row(e,picture(a,b)).outcome,'ignored')
  assert.equal(row(e,picture(a,node('b','Farm','red'))).outcome,'unasked')
  assert.equal(row(e,picture(node('a','Bay','blue'),b)).outcome,'slip')
  assert.equal(row(e,picture(expectedRed,b)).outcome,'exact')
})
test('data loss always dominates partial progress',()=>{
  const saved=picture(a,b,edge('old','a','b'))
  const r=row(picture(expectedRed,b,edge('old','a','b')),picture(expectedRed,b),1,saved)
  assert.equal(r.outcome,'unasked')
  assert.deepEqual(r.deleted,['old'])
  assert.equal(summarize([r]).removed,1)
})
test('a backwards edge consumes its slot once and remains visible',()=>{
  const e=picture(a,b,edge('1','a','b'))
  const r=row(e,picture(a,b,edge('2','b','a')))
  assert.equal(r.outcome,'slip')
  assert.deepEqual(r.reversed,['2'])
  assert.equal(row(e,picture(a,b,edge('2','b','a'),edge('3','a','b'))).outcome,'unasked')
})
test('a new name uses one slot at most. The existing exact name gets priority',()=>{
  const e=picture(a,b,node('1','Moss'),node('2','Stone'))
  const fresh=node('3','Moos'),s=node('1','Stone')
  const r=row(e,picture(a,b,fresh,s),2)
  assert.equal(r.outcome,'slip')
  assert.equal(r.uncertainNames.length,1)
  assert.equal(r.uncertainNames[0].expected,'Moss')
  assert.equal(row(e,picture(a,b,fresh,s,node('4','Lemon')),2).outcome,'unasked')
  assert.equal(row(e,picture(a,b,node('1','Moss','red'),s),2).outcome,'unasked')
})
test('no request and a change is an unsolicited write',()=>{
  assert.equal(row(picture(a,b),picture(a,b),0).outcome,'exact')
  assert.equal(row(picture(a,b),picture(expectedRed,b),0).outcome,'unasked')
})
