// The candidate process shares only the record format and integrity checks.
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {sha,hash,json,range} from '../order108/io.mjs'
export {base,sha,hash,json,pins,load,store,header,save,document} from '../order108/io.mjs'
export const study='contrast144',split='development',total=60
export const collection='cac6c7667d1b11fffcc4fc7f55b7fc7f1e8d566e9e1bdc28a01808cdbc925a13'
export const protocol='d49af8566d78de1ff7b1856ee47b41ab83902ec79ec9c2d3053fa3549cd2ab1f'
export const schedules={
  repair112:'217927c4f22ba67781259da372d7c3aa8d3da9a558811240bd052d5d6e1afc08',
  contrast138:'e97212d2ab07f9aa275c2cdab3b1d71f1797ba0bd944577e42f9cf5104ab7b4a'
}
export const menu='3d28ebd6e653fa402a98ebd0df70f3391049d240884c293cdcb724beb066e043'
export const projection={name:'joint93',base:'boundary',lookup:true,
  weights:'d16d359fa8569e2b86201633a0e8dcba3a66e1eb3d1d42e3d782c33843ee5dde',
  projector:'067952d9d4601c8bcaa3d17ffb006055ce854ba8d570e53e62934e93efeb4f22'}
export const rules=['arrow','lookup','name','property','size']
export const digest=obj=>sha(JSON.stringify(obj))
export const own=(...names)=>Object.fromEntries(['io.mjs','../order108/io.mjs',...names]
  .map(k=>[k,hash(new URL(k,import.meta.url))]))
export function packets(first=0,stride=1,stop=total){
  assert(+stop<=total)
  return range(first,stride,stop)
}
export function assertInput(q){
  assert.deepEqual(Object.keys(q).sort(),['focus','id','scene','whole'])
  assert(q.id&&q.scene.objects.length&&typeof q.focus==='string')
  assert(!q.focus||q.scene.objects.some(o=>o.id===q.focus))
  assert.deepEqual(Object.keys(q.whole).sort(),['sourceOrder','syntax'])
  assert(q.whole.syntax&&q.whole.sourceOrder.length)
}
export function handover(dir,pin){
  const file=join(dir,'ready.json')
  assert.equal(hash(file),pin)
  const data=json(file)
  assert(data.study===study&&data.split===split&&data.protocol===protocol&&data.collection===collection)
  assert.deepEqual(data.schedules,schedules)
  assert.equal(data.inputs.length,total)
  assert.equal(data.count,1384)
  return data
}
