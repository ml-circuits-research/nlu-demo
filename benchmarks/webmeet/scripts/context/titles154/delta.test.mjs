import test from 'node:test'
import assert from 'node:assert/strict'
import {change} from './delta.mjs'

test('A gain in slots can be cancelled by poorer hints, or by a loss after execution',()=>{
  const x={observed:true,capacity:{requested:4,tooFew:2,notAvailable:0,misaligned:0,notChosen:0},
    facts:{hits:2,selected:2,selectedLost:0,notSelectedHit:0}}
  const y={observed:true,capacity:{requested:4,tooFew:0,notAvailable:0,misaligned:0,notChosen:1},
    facts:{hits:2,selected:3,selectedLost:1,notSelectedHit:0}}
  const result=change(x,y)
  assert.equal(result.tooFew,2)
  assert.equal(result.notChosen,-1)
  assert.equal(result.nameLostAfterChoice,-1)
  assert.equal(Object.values(result).reduce((a,b)=>a+b),0)
  assert.equal(change(x,{observed:false}),null)
  assert.equal(change(x,{observed:true,capacity:null}),null)
  y.facts.hits=1
  assert.throws(()=>change(x,y))
})
