import test from 'node:test'
import assert from 'node:assert/strict'
import {validatePair,comparisons,schedules,packets,code} from './contract.mjs'
import {packets as original} from '../sketch139/io.mjs'

test('same data and parent for every registered contrast',()=>{
  assert.equal(comparisons.length,7)
  for(const [before,after] of comparisons){
    assert.notEqual(schedules[before],schedules[after])
    assert.deepEqual(validatePair(before,after),{before,after})
  }
})
test('cannot cross different data schedules or compare to oneself',()=>{
  for(const pair of [['paths100','names152'],['names152','names152'],['missing','sketch127']])
    assert.throws(()=>validatePair(...pair),/Unregistered/)
})
test('same packet coverage and dependencies as the opening comparison',()=>{
  assert.deepEqual([...packets()],[...original()])
  assert.equal([...packets()].length,96)
  const hashes=code('run.mjs','score.mjs','drift.mjs','../sketch139/measure.mjs')
  assert(Object.hasOwn(hashes,'studies.json'))
  assert(Object.values(hashes).every(v=>/^[0-9a-f]{64}$/.test(v)))
})
