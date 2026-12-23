// Offline route, manifest and import audit. This parses module declarations
// without evaluating the browser modules or running inference.
import assert from 'node:assert/strict'
import vm from 'node:vm'
import {existsSync} from 'node:fs'
import {readFile} from 'node:fs/promises'
import {join,posix,resolve} from 'node:path'
import {checkReview} from '../review-route.mjs'
import {unpack} from '../../../../../../wireVM-webmeet/models/common/archive.mjs'
import {folder,hostHashes,materials,registerRelation,root,sha,verifyRelation} from './build.mjs'

async function portable(read){
  assert(vm.SourceTextModule,'Use --experimental-vm-modules')
  const graph={},todo=new Set([folder+'/runtime.mjs',folder+'/portable.mjs',...Object.keys(hostHashes)])
  for(const key of todo){
    assert(key.startsWith(folder+'/')||key.startsWith('wireVMTools/')||key.startsWith('models/'),key)
    const source=await read(key)
    const mod=new vm.SourceTextModule(source.toString('utf8'),{identifier:key})
    for(const target of mod.dependencySpecifiers){
      assert(target.startsWith('./')||target.startsWith('../'),key+' imports '+target)
      const next=posix.join(posix.dirname(key),target)
      assert(next.endsWith('.mjs')&&!next.startsWith('../'),next)
      todo.add(next)
    }
    graph[key]=sha(source)
  }
  const hooks=Object.entries(hostHashes).every(([key,expected])=>graph[key]===expected)
  return {imports:todo.size,hooks,digest:sha(JSON.stringify(graph))}
}

const [name,...extra]=process.argv.slice(2)
assert(!extra.length)
if(!name){
  const data=await materials()
  const graph=await portable(key=>key.startsWith(folder+'/')?
    data.modules[posix.basename(key)]:readFile(join(root,key)))
  console.log(JSON.stringify({sources:data.relation,graph}))
}else{
  assert(/^[a-z0-9-]+$/.test(name))
  const target=resolve(process.env.WEBMEET_REVIEW_DIR??join(root,'runs/review'),name,'docs')
  const studio=join(target,'model-comparison')
  const text=await readFile(join(studio,'review.mjs'),'utf8')
  assert(text.startsWith('export default '))
  const spec=JSON.parse(text.slice('export default '.length))
  const candidate=await readFile(join(studio,'build/candidate.zip'))
  const info=(await unpack(Uint8Array.from(candidate).buffer)).get('manifest.json')
  assert.equal(info.mode,spec.mode)
  assert.equal(info.dataset,spec.menu)
  assert.equal(!!spec.relation,!!info.simulation.relationMenu)
  assert.equal(!!spec.relation,!!info.simulation.relationOverlay)
  const route=await checkReview(target,spec.mode,sha(candidate))
  let graph
  if(spec.relation){
    const schedule=JSON.parse(await readFile(join(root,'tests/lineage/simulation/relation107/schedule.json')))
    const registry=JSON.parse(await readFile(join(root,'tools/simulation/mass38/drawing-studies.json')))
    const data=await registerRelation({info,schedule,study:registry.relation107})
    await verifyRelation(studio,spec,data)
    graph=await portable(key=>readFile(join(studio,key)))
    assert(graph.hooks,'Missing relation host support')
    assert(!existsSync(join(studio,'tools/simulation/quantity100')))
    assert(!existsSync(join(studio,'build/quantity')))
  }else{
    assert(!Object.keys(spec.files).some(k=>k.startsWith('relation/')))
    assert(!existsSync(join(studio,folder)))
    assert(!existsSync(join(studio,'build/relation')))
  }
  console.log(JSON.stringify({name,route,graph,menu:spec.menu,relation:spec.relation??null}))
}
