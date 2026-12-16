import assert from 'node:assert/strict'
import {perception,wire,get,all,str} from '../docs/build/wire/editor-wires.mjs'

const nominal=(id,head)=>wire(id,'syntax.nominal',str('head',head))
const words=[[nominal('x1','group Flint'),nominal('x2','201, Payment -274'),nominal('x3','Flint')]]
const config={book:{issue:{}}}
const read=c=>new Map(perception(c,words,0).map(w=>[w.id,w]))
assert.equal(read(config).has('literal.Payment'),false)
const values=read({...config,literalParts:true})
assert.equal(get(values.get('literal.group_20Flint'),'text'),'group Flint')
assert.equal(get(values.get('literal.Flint'),'source'),'evidence.Flint')
assert.deepEqual(all(values.get('evidence.Flint'),'source'),['u0.x1','u0.x3'])
assert.equal(get(values.get('literal.201'),'source'),'u0.x2')
assert.equal(get(values.get('literal.Payment'),'source'),'u0.x2')
assert.equal(get(values.get('literal._2d274'),'text'),'-274')
assert.equal(values.has('literal.274'),false)
console.log('Joined literal evidence, repeated names and signed numbers OK')
