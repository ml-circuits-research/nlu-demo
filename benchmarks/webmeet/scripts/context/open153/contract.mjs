// Use the exact frozen input packets and sketch139 effect definitions.
// Policy and label paths are separate. This module opens no target packets.
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {hash,base,json,schedules as first} from '../sketch139/io.mjs'
export {base,study,split,collection,total,projection,packets,hash,json,load,store,header,
  save,document,pins,digest,assertInput} from '../sketch139/io.mjs'
const registry=new URL('./studies.json',import.meta.url)
export const {schedules,comparisons}=json(registry)
for(const [k,v] of Object.entries(first))assert.equal(schedules[k],v)
export const code=(...files)=>Object.fromEntries(['contract.mjs','studies.json',
  '../sketch139/io.mjs','../order108/io.mjs',...files].map(k=>[k,hash(new URL(k,import.meta.url))]))
export function validatePair(a,b){
  assert(comparisons.some(pair=>pair[0]===a&&pair[1]===b),'Unregistered comparison')
  const [left,right]=[a,b].map(k=>{
    const path=join(base,'tests/lineage/simulation',k,'schedule.json')
    assert.equal(hash(path),schedules[k])
    const spec=json(path)
    assert.equal(spec.stage,k)
    return spec
  })
  for(const k of ['sources','parents','rows','operations','weightedDecisions','missing','reader']){
    assert(Object.hasOwn(left,k))
    assert.deepEqual(left[k],right[k],k)
  }
  return {before:a,after:b}
}
