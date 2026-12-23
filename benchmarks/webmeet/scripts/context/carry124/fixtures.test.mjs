// Offline only. No reader, policy, proof or scoring inputs are loaded.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {parse} from '../../../../../../wireVM-webmeet/wireVMTools/common/parser.mjs'
import {inputs,exchangeWires,validatePrefixes,receipt,names,hash,checked} from './inputs.mjs'

test('all three frozen delivery headers use the same story inputs and reader',()=>{
  const {info}=inputs()
  const runs=names.map(name=>receipt(name).data)
  assert.equal(new Set(runs.map(r=>r.weights)).size,3)
  for(const r of runs){
    assert.equal(r.cases,info.messageHash)
    assert.equal(r.assets['build/nlu/rvss.zip'],info.readerHash)
    assert.equal(r.splitter,'boundary92')
  }
  assert.throws(()=>receipt('other'))
  assert.throws(()=>checked('changed',info.messageHash,'messages'))
})

test('each prior request matches its original typed reading and the dialogue grows one pair per turn',()=>{
  const {rows}=inputs()
  const cert=validatePrefixes(rows,parse)
  assert.equal(cert.length,84)
  assert.equal(cert.filter(r=>r.prior.length===0).length,14)
  assert.equal(cert.flatMap(r=>r.prior).length,210)
  assert.equal(new Set(cert.flatMap(r=>r.prior.map(t=>t.id))).size,70)
  assert.equal(new Set(cert.filter(r=>!r.prior.length).map(r=>r.world)).size,1)
  assert.equal(cert.filter(r=>r.transcript===hash([])).length,14)
})

test('missing, replaced, reordered or out-of-scope history is rejected',()=>{
  for(const change of [
    p=>p.transcript.pop(), p=>p.history.reverse(), p=>p.transcript.reverse(),
    p=>p.transcript[0].reply.length=0, p=>p.transcript.at(-1).reply[0].slots[3][2]='future',
    p=>p.transcript.at(-1).request[0].slots[2][2]='17',
    p=>p.decision.context.history++, p=>p.decision.context.turns.reverse()
  ]){
    const {rows}=inputs()
    change(rows[3].prefix)
    assert.throws(()=>validatePrefixes(rows,parse))
  }
})

test('assistant replies retain actual IDs, typed references and turn indices',()=>{
  const rows=exchangeWires(parse,'@x0 syntax.nominal head="Y"\n@x1 syntax.clause form=fragment complement=$x0',3,'assistant')
  assert.deepEqual(rows[0].slots.slice(0,3),[
    ['speaker','atom','assistant'],['listener','atom','user'],['index','atom','5']])
  assert.equal(rows[1].id,'past.3.assistant.u5.x0')
  assert.deepEqual(rows[2].slots.at(-1),['complement','ref',rows[1].id])
  assert.throws(()=>exchangeWires(parse,'@w tool.draw-clear',1,'user'))
})
