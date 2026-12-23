// Authenticate the paired inputs, the original reference ledger, and each
// candidate receipt. All label access happens after the candidate run.
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {dependencies} from '../networks115/reference.mjs'
import {assertInput,total,study,protocol,split,source,origins,schedules,digest,
  header,load,hash,json} from './io.mjs'
import {lock,verifyPolicy,worker,executable,ready} from './contract.mjs'

export function archive(cache){
  const data=ready(cache)
  const targets=join(cache,'targets')
  const path=join(targets,'population.json')
  assert.equal(hash(path),lock.population)
  const census=json(path),{files,...metadata}=data
  assert.equal(files.length,total)
  assert.equal(census.packets.length,total)
  for(const [k,v] of Object.entries({...metadata,origins,schedules,dependencies}))
    assert.deepEqual(census[k],v,k)
  const code=worker(),sources=executable(),policies={}
  function batch(i){
    const receipt=census.packets[i]
    assert.equal(receipt.i,i)
    assert.equal(hash(header(cache,i,'input')),files[i])
    assert.equal(files[i],receipt.input)
    assert.equal(hash(header(targets,i,'grade')),receipt.grade)
    const questions=load(cache,i,'input'),labels=load(targets,i,'grade')
    assert.equal(labels.meta.input,files[i])
    assert.equal(labels.meta.raw,receipt.body)
    for(const {meta} of [questions,labels]){
      assert.equal(meta.n,receipt.count)
      for(const [k,v] of Object.entries(metadata))assert.deepEqual(meta[k],v)
    }
    for(const [j,q] of questions.rows.entries()){
      const label=labels.rows[j]
      assertInput(q)
      assert.equal(label.id,q.id)
      assert.equal(label.opening.id,q.opening)
      assert.equal(label.packet,i)
      assert.equal(label.states.length,3)
      assert.equal(label.turns.length,2)
      assert.equal(label.shared,label.turns.some(t=>t.shared))
      assert.equal(label.states[0].after,label.opening.after)
      assert.equal(label.states[0].focus,label.opening.focus)
      for(const [k,state] of label.states.entries()){
        assert.equal(digest(state.scene),state.after)
        if(!k)continue
        assert.equal(label.states[k-1].after,state.before)
        const info=label.turns[k-1]
        assert.equal(info.uid,q.id+'-followup-'+k)
        assert.equal(info.reading,digest(q.turns[k]))
        assert.equal(info.teacher,label.verified[k===1?'first':'second'])
      }
    }
    return {input:questions.rows,labels:labels.rows,receipt}
  }
  function actual(dir,stage,{receipt,input}){
    const {i}=receipt
    const {meta,rows}=load(dir,i,'actual')
    for(const [k,v] of Object.entries({study,protocol,split,source,ready:lock.ready,input:receipt.input}))
      assert.equal(meta[k],v)
    const p=meta.policy
    verifyPolicy(p,stage,data)
    assert.deepEqual(p.code,code)
    assert.deepEqual(p.sources,sources)
    policies[stage]??=p
    assert.deepEqual(p,policies[stage])
    assert.deepEqual(rows.map(r=>[r.id,r.opening]),input.map(q=>[q.id,q.opening]))
    return {rows,header:hash(header(dir,i,'actual')),raw:meta.raw}
  }
  return {census,policies,batch,actual}
}
