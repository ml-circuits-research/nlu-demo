import assert from 'node:assert/strict'
import test from 'node:test'
import {alternatives,letterCase,signature,countSource} from './shape.mjs'

test('Case is a Unicode equality comparison on an entire value',()=>{
  assert.deepEqual(['N','ñ','ΓΓ','Çç','ßA','1aB','№4'].map(letterCase),
    ['upper','lower','upper','mixedUpperStart','mixedOtherStart','mixedOtherStart','uncased'])
})

test('The source flag comes from the SOP coordinate and is distinct from string punctuation',()=>{
  const entries=[{value:'"A"'},{value:'B C',literal:'quote'},{value:'D-E',literal:'compound'}]
  assert.equal(signature('"A"',[[0,1]],entries).flag,'plain')
  assert.equal(signature('B C',[[1,2]],entries).flag,'quote')
  assert.equal(signature('D-E',[[2,3]],entries).flag,'compound')
  assert.equal(signature('B C D-E',[[1,3]],entries).flag,'containsLiteral')
  assert.equal(signature('F',[],entries).flag,'unobserved')
  const o={}
  countSource(o,{whole:{sourceOrder:entries}})
  countSource(o,{whole:null})
  assert.equal(o.noOrder,1)
  assert.deepEqual(o.literal,{none:1,quote:1,compound:1})
})

test('Same case collisions preserve all requested and unwanted alternatives and exclude public constants',()=>{
  const names=new Set(['A','B','C','D E','F G'])
  const parts=[[{value:'A'},{value:'B'},{value:'C'},{value:'D E',literal:'quote'},{value:'F'},{value:'G'}]]
  const rows=alternatives({names,direct:new Set([...names,'H'])},parts,
    [{name:'A'},{name:'B'},{name:'D E'}])
  assert.equal(rows.length,5)
  assert.deepEqual(rows[0].bins.letterCase,{requested:3,others:2})
  assert.deepEqual(rows[0].bins.plusFlags,{requested:2,others:2})
  assert.deepEqual(rows[0].bins.plusGeometry,{requested:2,others:1})
  assert.deepEqual(rows[3].bins.plusFlags,{requested:1,others:0})
  assert.deepEqual(rows[4].bins.plusGeometry,{requested:0,others:1})
})
