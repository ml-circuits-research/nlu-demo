import assert from 'node:assert/strict'
import test from 'node:test'
import {compare} from './open.mjs'

test('The independent score adapter checks exact title positions even when totals agree',()=>{
  const x={disposition:'observed',observed:true,titles:[{hit:true},{hit:false}],
    facts:{hits:1,missing:1,extra:2,missingEdges:1}}
  const g={status:'observed',observed:true,detail:{node:[true,false]},nodeHits:1,
    missingNodes:1,extraNodes:2,missingEndpoint:1}
  compare(x,g)
  assert.throws(()=>compare(x,{...g,detail:{node:[false,true]}}))
  for(const key of ['missingEndpoint','extraNodes','missingNodes','nodeHits'])
    assert.throws(()=>compare(x,{...g,[key]:0}))
})

test('Missing outputs cannot be substituted for a different failure',()=>{
  const x={disposition:'missingMessage',observed:false}
  compare(x,{status:'missingMessage',observed:false})
  assert.throws(()=>compare(x,{status:'missingRun',observed:false}))
  assert.throws(()=>compare(x,{status:'missingMessage',observed:true}))
})
