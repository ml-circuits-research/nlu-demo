// Grade-side exposure evidence. The prediction worker never opens a training
// index or a supervision record. All hashes here come from fixed receipts.
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {gunzipSync} from 'node:zlib'
import {readFileSync} from 'node:fs'
import {base,source,schedules,sha,hash,json} from './io.mjs'

const locks=join(base,'tests/lineage/simulation')
const work=join(base,'runs/rounds131')
export function collection(){
  const path=join(locks,'rounds131/collection.json')
  assert.equal(hash(path),source)
  const c=json(path)
  assert(c.stage==='rounds131'&&c.forced&&!c.policyInference&&!c.probe&&!c.heldViolation)
  assert.equal(c.control,schedules.sketch127)
  assert.equal(c.publicHits,0)
  assert.equal(c.internalOverlap.distinct,0)
  assert.deepEqual(c.priorInputs.heldInputs,[])
  assert.equal(c.developmentParents.length,69)
  return c
}
export function ledger(c){
  const data=readFileSync(join(work,'ledger.jsonl.gz'))
  assert.equal(sha(data),c.ledger)
  const rows=gunzipSync(data).toString().trimEnd().split('\n').map(JSON.parse)
  assert.equal(rows.length,c.attempts)
  return rows
}
export function shared(c,sourceRows){
  const path=join(work,'overlap.json')
  assert.equal(hash(path),c.overlap)
  const lock=json(path)
  for(const k of ['internalOverlap','priorInputs','priorThemeExposure'])assert.deepEqual(lock[k],c[k])
  assert.equal(lock.hits.length,c.publicHits)
  const {hits,...summary}=lock.lexicalOverlap
  assert.deepEqual(summary,c.lexicalOverlap)
  const index=new Map()
  for(const r of sourceRows)for(const s of r.steps){
    assert(!index.has(s.id))
    index.set(s.id,{id:r.id,word:s.word,role:r.role})
  }
  const matched=new Map(),conversations=new Set()
  assert.equal(hits.length,14)
  for(const group of hits){
    for(const role of ['train','development'])for(const [uid,kind] of group[role]){
      assert.equal(kind,'followup')
      const step=index.get(uid)
      assert.equal(step.role,role)
      assert.equal(step.word,group.hash)
      if(role==='development'){
        assert(!matched.has(uid)&&uid===step.id+'-followup-2')
        matched.set(uid,group.hash)
        conversations.add(step.id)
      }
    }
  }
  assert.equal(matched.size,23)
  assert.equal(conversations.size,23)
  return {matched,conversations,hits}
}

const counts=()=>({rows:0,distinct:0})
const bufferKey=(bytes,i)=>bytes.toString('hex',32*i,32*i+32)
function trainingIndex(c,rows){
  const basePath=join(locks,'sketch127/schedule.json'),nextPath=join(locks,'rounds131/schedule.json')
  assert.equal(hash(basePath),schedules.sketch127)
  assert.equal(hash(nextPath),schedules.rounds131)
  const prior=json(basePath),next=json(nextPath)
  assert.equal(next.control,schedules.sketch127)
  const sections={prior:counts(),additional:counts()}
  const fromPrior=new Map(),fromNew=new Map()
  function add(map,key,section){
    map.set(key,(map.get(key)??0)+1)
    section.rows++
    section.distinct=map.size
  }
  for(const [key,spec] of Object.entries(prior.sources)){
    assert.deepEqual(next.sources[key],spec)
    const stem=join(work,'exposure',sha(key))
    assert.equal(hash(stem+'.json'),c.priorInputs.shards[key])
    const info=json(stem+'.json'),bytes=readFileSync(stem+'.sha256')
    assert.equal(info.key,key)
    assert.equal(info.trace,spec.trace)
    assert.equal(info.rows,spec.rows)
    assert.equal(sha(bytes),info.identity)
    assert.equal(bytes.length,32*info.rows)
    for(let i=0;i<info.rows;i++)add(fromPrior,bufferKey(bytes,i),sections.prior)
  }
  assert.equal(sections.prior.rows,prior.rows)
  assert.equal(prior.rows,c.priorInputs.scanned)
  const added=new Map()
  for(const r of rows)if(r.role==='train')for(const s of r.steps)if(s.verified){
    assert(s.input?.sha256&&!added.has(s.id))
    added.set(s.id,s.input.sha256)
  }
  assert.equal(added.size,c.counts.train.followups)
  for(const [key,spec] of Object.entries(next.sources)){
    if(Object.hasOwn(prior.sources,key))continue
    const data=readFileSync(join(base,'runs',key,'input4.jsonl'))
    assert.equal(sha(data),spec.trace)
    const traces=data.toString().trimEnd().split('\n')
    assert.equal(traces.length,spec.rows)
    for(const line of traces){
      const row=JSON.parse(line)
      const token=added.get(row.id)
      assert(token,'Unrecognized or repeated added training row')
      added.delete(row.id)
      add(fromNew,token,sections.additional)
    }
  }
  assert(!added.size)
  assert.equal(sections.additional.rows,next.rows-prior.rows)
  assert.equal(sections.additional.rows,8824)
  const match=prefix=>{
    const key=prefix.sha256
    assert.equal(key.length,64)
    return {prior:fromPrior.get(key)??0,additional:fromNew.get(key)??0}
  }
  return {sections,match}
}

export function exposure(){
  const c=collection(),rows=ledger(c)
  const {match,sections}=trainingIndex(c,rows)
  const checked={opening:0,followup:0,unavailable:0}
  for(const r of rows)if(r.role==='development'){
    for(const [i,item] of [r.origin,...r.steps].entries()){
      if(!item.input){checked.unavailable++;continue}
      checked[i?'followup':'opening']++
      assert.deepEqual(match(item.input),{prior:0,additional:0},'Unexpected teacher prefix overlap')
    }
  }
  assert.deepEqual(checked,{opening:1384,followup:2703,unavailable:65})
  return {match,sections,checked}
}
