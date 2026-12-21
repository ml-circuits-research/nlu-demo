// Immutable inputs and common file conventions for the offline distance run.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {createReadStream} from 'node:fs'
import {mkdir,readFile} from 'node:fs/promises'
import {dirname,resolve} from 'node:path'
import {suite,texts,readInputs} from './distance.mjs'

export const format='distance-simulation-v1'
export const sha=bytes=>createHash('sha256').update(bytes).digest('hex')
export const describe=data=>JSON.stringify(data,null,2)+'\n'
export const here=path=>new URL(path,import.meta.url)
export const engine=path=>here('../../../../../wireVM-webmeet/'+path)
export async function digest(file){
  const hash=createHash('sha256')
  for await(const chunk of createReadStream(file))hash.update(chunk)
  return hash.digest('hex')
}
export async function newDirectory(path){
  assert(path,'Provide a fresh --out directory')
  const dir=resolve(path)
  await mkdir(dirname(dir),{recursive:true})
  await mkdir(dir) // Never append or overwrite an earlier attempt.
  return dir
}
export async function frozen(){
  const registration=await digest(here('../../cases/context/distance/registration.json'))
  assert.equal(registration,'f54842c305c794e5b72faadb33b1298fe4ebffeb23009b1e0a0b0220876c7fc7')
  const {cases,work,plan}=await suite()
  const readings=here('../../results/context/distance/readings.jsonl')
  const {hash,cache}=await readInputs(readings,texts(cases,work))
  assert.equal(hash,'f61cdd50e9f6a6a0acc4912bc2fe5c3893d86325694ce3de2f7b5fe29328f461')
  const sources={'distance.mjs':'e59273c4224993c9652e47673df77310bbce27a77890889e0ee1b5b80a19b5dc',
    'distance-replay.mjs':'28df15c615265801af3da876af435f072ebccd188364f9371bb57b4ddef66789',
    'boards.mjs':'d723299c61e30195e8c7d5f0e1d99b7e3d27895db521fa14a63c280e1e2a25c9'}
  for(const [name,expected] of Object.entries(sources))assert.equal(await digest(here(name)),expected,name)
  const inputs={split:plan.split,registration,cases:plan.files['cases.jsonl'],reader:plan.reader,
    readings:hash,readerJob:'gpu-04fd7c6d2388',sources}
  return {inputs,cases,work,cache}
}

export function shardSpec(text='1/1'){
  const numbers=text.split('/')
  assert(numbers.length===2 && numbers.every(s=>/^[1-9]\d*$/.test(s)),'Use one-based --shard I/N')
  const [index,total]=numbers.map(Number)
  assert(1<=index && index<=total && total<=160,'Require 1 <= I <= N <= 160')
  return {index,total}
}
// Each contiguous slice contains entire twin pairs, including all controls.
export function select(cases,{index,total}){
  const edge=n=>2*Math.floor(n*(cases.length/2)/total)
  return cases.slice(edge(index-1),edge(index))
}
export const conditions=['direct','immediate','history-1','repeated-1','history-5','repeated-5',
  'history-20','repeated-20','short-1','history-50','repeated-50']
export const readJson=async file=>JSON.parse(await readFile(file,'utf8'))
