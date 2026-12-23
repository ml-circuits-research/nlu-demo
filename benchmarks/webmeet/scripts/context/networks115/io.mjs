import assert from 'node:assert/strict'
import {hash,range} from '../order108/io.mjs'
export {base,sha,hash,json,pins,header,load,store,document,save} from '../order108/io.mjs'

export const study='networks115',split='development',total=100
export const collection='49a6181ec13b5826d9e36f255c6908ece01d63accff39a4ac0cb06da1495dd6d'
export function packets(first=0,stride=1,stop=total){
  assert(+stop<=total)
  return range(first,stride,stop)
}
export function own(...paths){
  return Object.fromEntries(['io.mjs','../order108/io.mjs',...paths].map(k=>[k,hash(new URL(k,import.meta.url))]))
}
