// Materialize the original 12-turn paired panel with the 18 December rVSS reader.
// Input is the frozen fixture table, without readings or state, from editor/transfer.py.
import {createHash} from 'node:crypto'
import {readFile,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {initial,start} from '../../../../../wireVM-webmeet/wireVMTools/diagram/scene.mjs'
import {dump} from '../../../../../wireVM-webmeet/wireVMTools/common/state.mjs'
import {asset} from '../../../../../wireVM-webmeet/models/common/release.mjs'
import {unpack} from '../../../../../wireVM-webmeet/models/common/archive.mjs'
const nlu=new URL('../../../../docs/build/nlu/',import.meta.url)
async function verified(name,want){
  const bytes=await readFile(new URL(name,nlu))
  assert.equal(createHash('sha256').update(bytes).digest('hex'),want)
  return bytes
}
await verified('soplang-nlu.mjs','fc79a9eda629c34bbd497400a213bc8040f6e8be6b82ff4a6b9e87a91fe06399')
const assets=await verified('soplang-nlu-assets.zip','b6a18e9725970ffa486ee6e0ad4d134ecef7cb278151b287a2fd7181092029a3')
globalThis.fetch=async url=>{
  assert.equal(url.href,new URL('soplang-nlu-assets.zip',nlu).href)
  return new Response(assets)
}
const {createReader,rvss}=await import(new URL('soplang-nlu.mjs',nlu))
const model=await verified('rvss.zip','23342f01014c631b3e9fc6275711ea44344f70e47f6b5e6bf7aa76facdc66f1c')
const engine=await createReader({strategy:rvss,readings:1,modelUrl:Uint8Array.from(model).buffer})
const menu=(await unpack(await asset('runtime.zip'))).get('menu')
const {host}=JSON.parse(new TextDecoder().decode(menu),(_,v)=>v?.__map?new Map(v.__map):v?.__set?new Set(v.__set):v)
const cases=JSON.parse(await readFile(process.argv[2],'utf8'))
assert.equal(cases.length,240)
const readings=new Map()
try{
  for(const text of [...new Set(cases.flatMap(g=>g.texts))].sort()){
    const result=await engine.propose(text)
    assert.ok(result.candidates[0]?.sop)
    readings.set(text,result.candidates[0].sop)
  }
}finally{await engine.close()}
const output=cases.map(g=>{
  // Canvas.initial used fixed coordinates and no interactive layout metadata.
  const {layout,...scene}=initial(g.labels.map(label=>[label,'grey']))
  return JSON.stringify({...g,initial_world:dump(host,start(scene)),syntax:g.texts.map(t=>readings.get(t))})
})
await writeFile(process.argv[3],output.join('\n')+'\n',{flag:'wx'})
