import test from 'node:test'
import assert from 'node:assert/strict'
import {axes,interview} from './interview.mjs'

function fixture(){
  const reference=Object.fromEntries(axes.map(k=>[k,4]))
  reference.team=1
  reference.craft=3
  const turns=[1,0,1,1,1].map((questions,i)=>({prefixSHA256:String(i).repeat(64),questions}))
  const sample=turns.map(({prefixSHA256})=>({prefixSHA256,scores:{lead:4.5,team:5,craft:2}}))
  return {reference,turns,strategies:{sample}}
}
test('Report both poles, neutral mismatches, score distance and actual question count',()=>{
  const {rows,apiLLM}=interview(fixture())
  assert.equal(apiLLM,'unavailable')
  assert.deepEqual(rows.filter(r=>r.strategy==='empty').map(r=>r.meanAbsoluteError),[null,null,null,null])
  const measured=rows.filter(r=>r.strategy==='sample')
  assert.deepEqual(measured.map(r=>[r.replies,r.questions]),[[1,1],[2,1],[3,2],[5,4]])
  const first=measured[0]
  assert.equal(first.scored,3)
  assert.equal(first.sameDirection,1)
  assert.equal(first.opposite,1)
  assert.equal(first.neutralMismatch,1)
  assert.equal(first.meanAbsoluteError,5.5/3)
  assert.equal(first.groups.work.scored,3)
  assert.equal(first.groups.values.scored,0)
})
test('Keep early exits visible and reject comparisons across different prefixes',()=>{
  const input=fixture()
  input.turns.length=input.strategies.sample.length=2
  assert.deepEqual(interview(input).unreached,[3,5])
  input.strategies.sample[1].prefixSHA256='a'.repeat(64)
  assert.throws(()=>interview(input),/Different interview/)
})
test('Missing references and invented dimensions cannot enter the counts',()=>{
  const input=fixture()
  input.strategies.sample[0].scores.invented=4
  assert.throws(()=>interview(input),/Unknown dimension/)
  const second=fixture()
  second.reference={}
  assert.throws(()=>interview(second))
})
