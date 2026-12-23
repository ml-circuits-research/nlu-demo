import assert from 'node:assert/strict'
import {range,hash} from '../order108/io.mjs'
import {schedules as previous} from '../sketch139/io.mjs'

export {base,sha,hash,json,pins,load,store,header,save,document} from '../order108/io.mjs'
export {digest,projection} from '../sketch139/io.mjs'

export const study='rounds142',split='development',total=60
export const protocol='979acb2e07c89e461796616d20a296b26e67d61a96d37df16d86405bdc940dec'
export const source='3cfa8007af93f4d180dca0d6772f493e0c29083772171a0ba133490171b5b8d1'
export const schedules={sketch127:previous.sketch127,
  rounds131:'508872c65fe6f103aa2526dc64f5c713a353650dee80b61f580bee409a1f7084'}
export const origins={ready:'8c9ad369ff059cc85b9544b171ecdafcfea0190409d781725f192e28ccb20536',
  population:'859a83a6f7c47ac2ff3c88b021e0585b0189fb3303daa8b7e8b20d2b540c5906'}
export const own=(...paths)=>Object.fromEntries(['io.mjs','PROTOCOL.md','../order108/io.mjs',
  '../sketch139/io.mjs',...paths].map(k=>[k,hash(new URL(k,import.meta.url))]))
assert.equal(hash(new URL('PROTOCOL.md',import.meta.url)),protocol)
export function packets(first=0,stride=1,stop=total){
  assert(+stop<=total)
  return range(first,stride,stop)
}
export function assertInput(q){
  assert.deepEqual(Object.keys(q).sort(),['id','opening','turns'])
  assert(q.id&&q.opening&&Array.isArray(q.turns)&&q.turns.length===3)
  assert(q.turns[0]?.syntax)
  for(const t of q.turns){
    if(t===null)continue
    if(t.error)assert.deepEqual(Object.keys(t),['error'])
    else{
      assert.deepEqual(Object.keys(t).sort(),['sourceOrder','syntax'])
      assert(t.syntax&&t.sourceOrder.length)
    }
  }
}
