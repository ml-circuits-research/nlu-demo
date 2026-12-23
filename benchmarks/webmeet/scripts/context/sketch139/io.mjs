// Shared cache format. The candidate imports only these bindings.
import assert from 'node:assert/strict'
import {hash,range,sha} from '../order108/io.mjs'
export {base,hash,sha,json,pins,load,store,header,save,document} from '../order108/io.mjs'
export const study='sketch139',split='development',total=96
export const collection='17104c20d6a134d3d3ea0ad6c62a5da020d563710cba52e40833d9fa7fdfde93'
export const schedules={
  paths100:'e259f1af85b746c7ffa40ec65c58d63a3eb83cd7e6b303625661a4cb72fbc536',
  sketch127:'c851906817202c3164a23b1f92e63ffc95b5c4407b1707ee84d62dcd2b815c57'
}
export const projection={
  name:'joint93',base:'boundary',lookup:true,
  weights:'d16d359fa8569e2b86201633a0e8dcba3a66e1eb3d1d42e3d782c33843ee5dde',
  projector:'067952d9d4601c8bcaa3d17ffb006055ce854ba8d570e53e62934e93efeb4f22'
}
export function packets(first=0,stride=1,stop=total){
  assert(+stop<=total)
  return range(first,stride,stop)
}
export const digest=obj=>sha(JSON.stringify(obj))
export const own=(...names)=>Object.fromEntries(['io.mjs','../order108/io.mjs',...names]
  .map(k=>[k,hash(new URL(k,import.meta.url))]))
export const inputKey=(id,scene,focus,whole)=>({id,scene,focus,whole})
export function assertInput(q){
  assert.deepEqual(q,inputKey(q.id,q.scene,q.focus,q.whole))
  assert(q.id&&!q.focus&&!q.scene.objects.length&&!q.scene.bars.length&&!q.scene.revision&&!q.scene.serial)
  if(q.whole!==null){
    if(q.whole.error)assert.deepEqual(Object.keys(q.whole),['error'])
    else{
      assert.deepEqual(Object.keys(q.whole).sort(),['sourceOrder','syntax'])
      assert(q.whole.syntax&&q.whole.sourceOrder.length)
    }
  }
}
