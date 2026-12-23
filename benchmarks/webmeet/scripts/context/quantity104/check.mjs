// Static registration audit. Run with --experimental-vm-modules to use
// Node's ECMAScript import parser. No archived model is opened for inference.
import assert from 'node:assert/strict'
import vm from 'node:vm'
import {createHash} from 'node:crypto'
import {readFile} from 'node:fs/promises'
import {existsSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {join,posix,resolve} from 'node:path'
import {checkReview} from '../review-route.mjs'
import {unpack} from '../../../../../../wireVM-webmeet/models/common/archive.mjs'

const root=fileURLToPath(new URL('../../../../../../wireVM-webmeet',import.meta.url))
const sha=b=>createHash('sha256').update(b).digest('hex')
const exported=async file=>{
  const prefix='export default ',text=await readFile(file,'utf8')
  assert(text.startsWith(prefix))
  return JSON.parse(text.slice(prefix.length))
}
const section='tools/simulation/quantity100/'
async function portable(read){
  assert(vm.SourceTextModule,'Run with --experimental-vm-modules')
  const todo=new Set([section+'browser.mjs']),seen={}
  for(const key of todo){
    assert(key.startsWith(section)||key.startsWith('wireVMTools/')||key.startsWith('models/'),key)
    const source=await read(key)
    const content=source.toString('utf8')
    const parsed=new vm.SourceTextModule(content,{identifier:key})
    if(key.startsWith(section))assert(!/\bimport\s*\(|\bprocess\.|\bnode:/u.test(content),key)
    for(const spec of parsed.dependencySpecifiers){
      assert(spec.startsWith('./')||spec.startsWith('../'),key+' imports '+spec)
      const path=posix.join(posix.dirname(key),spec)
      assert(path.endsWith('.mjs')&&!path.startsWith('../'),path)
      todo.add(path)
    }
    seen[key]=sha(source)
  }
  return {imports:todo.size,digest:sha(JSON.stringify(seen))}
}

const [name,...extra]=process.argv.slice(2)
assert(!extra.length)
if(!name){
  const {materials}=await import('./build.mjs')
  const bundle=await materials()
  const graph=await portable(k=>bundle.modules[k]??readFile(join(root,k)))
  console.log(JSON.stringify({sources:bundle.quantity,graph}))
}else{
  assert(/^[a-z0-9-]+$/.test(name))
  const target=resolve(process.env.WEBMEET_REVIEW_DIR??join(root,'runs/review'),name,'docs')
  const studio=join(target,'model-comparison')
  const spec=await exported(join(studio,'review.mjs'))
  const candidate=await readFile(join(studio,'build/candidate.zip'))
  const info=(await unpack(Uint8Array.from(candidate).buffer)).get('manifest.json')
  assert.equal(info.mode,spec.mode)
  assert.equal(info.dataset,spec.menu)
  assert.equal(Boolean(spec.quantity),Boolean(info.simulation.quantityMenu))
  assert.equal(Boolean(spec.quantity),Boolean(info.simulation.quantityOverlay))
  const route=await checkReview(target,spec.mode,sha(candidate))
  let graph
  if(spec.quantity){
    const {registerCount,verifyCount}=await import('./build.mjs')
    const schedule=JSON.parse(await readFile(join(root,'tests/lineage/simulation/count104/schedule.json')))
    const studies=JSON.parse(await readFile(join(root,'tools/simulation/mass38/drawing-studies.json')))
    const data=await registerCount({info,schedule,study:studies.count104})
    await verifyCount(studio,spec,data)
    graph=await portable(k=>readFile(join(studio,k)))
    const source=await portable(k=>data.modules[k]??readFile(join(root,k)))
    assert.deepEqual(graph,source)
  }else{
    assert(!Object.keys(spec.files).some(k=>k.startsWith('quantity/')))
    assert(!existsSync(join(studio,'build/quantity')))
    assert(!existsSync(join(studio,section)))
  }
  console.log(JSON.stringify({name,route,graph,menu:spec.menu,quantity:spec.quantity??null}))
}
