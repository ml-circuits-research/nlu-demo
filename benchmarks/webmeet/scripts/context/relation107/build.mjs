// Offline registration for the relation107 review only. A fresh browser
// host receives the public menu and two allowlisted editor modules.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {mkdir,readFile,readdir,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {unpack} from '../../../../../../wireVM-webmeet/models/common/archive.mjs'
import {seed} from '../../../../../../wireVM-webmeet/models/common/encoder.mjs'
import {endpointDigest} from '../../../../../../wireVM-webmeet/wireVMTools/diagram/endpoint-menu.mjs'
import legacy from '../../../../../../wireVM-webmeet/wireVMTools/common/effect-profile.mjs'
import {contract,introduce,operation,relationMenu,version} from '../../../../../../wireVM-webmeet/tools/simulation/relation107/relation.mjs'
import {declaration,menuName} from './portable.mjs'

export const root=fileURLToPath(new URL('../../../../../../wireVM-webmeet/',import.meta.url))
export const folder='tools/simulation/relation107'
const logs=join(root,'tests/lineage/simulation')
const here=join(logs,'relation107')
const hashes={
  'relation.mjs':'a0b8cc00de8d548fbf4a0f10040688c4eea9eaa1bf28cf063318c852753e8402',
  'runtime.mjs':'a6d8d030a0c6003181b100517511e9f310373c70e979f7ae1562a8b72ca4db68'
}
// These are the shared hooks validated for the integrated host. Old hosts
// could otherwise accept the archive yet never expose the new wire class.
export const hostHashes={
  'wireVMTools/common/vm.mjs':'6b03947b9e67922073fdc5b00e8e7924ceccbafd1c1fc97454d67c32b556eba9',
  'models/common/exchanges.mjs':'ddaa3e6d79fd1f5c76100a4aba03425c37dd123c0dd3bbe2b3524020973a0bb2'
}
export const sha=v=>createHash('sha256').update(v).digest('hex')
const checked=async(path,digest)=>{
  const b=await readFile(path)
  assert.equal(sha(b),digest,path)
  return b
}
const aliasRole=seed('r'+JSON.stringify([introduce,'name','ref',0]))

export async function publicAssets(raw,proof){
  assert.equal(sha(raw),declaration.menu)
  assert.equal(sha(proof),declaration.overlay)
  const {checks,catalog,menu,baseline,role}=JSON.parse(raw)
  const overlay=JSON.parse(proof)
  assert.equal(role,aliasRole)
  assert.equal(version,declaration.version)
  assert.equal(sha(JSON.stringify(checks)),declaration.dataset)
  assert.equal(checks.core,hashes['relation.mjs'])
  assert.equal(checks.endpointDigest,endpointDigest)
  assert.equal(checks.declarations,sha(JSON.stringify(
    [contract.profile.fields[introduce],contract.profile.fields[operation],contract.effects])))
  assert.equal(overlay.menu,declaration.menu)
  assert.equal(overlay.contract,declaration.dataset)
  assert.equal(overlay.complete,true)
  assert.equal(overlay.implementation[folder+'/relation.mjs'],checks.core)
  const pairs=await checked(join(logs,'pairs96/schedule.json'),overlay.parent)
  const paths=await readFile(join(logs,'paths100/schedule.json'))
  assert.equal(JSON.parse(paths).control,sha(pairs))
  assert.equal(overlay.totals.rows,JSON.parse(pairs).rows)
  const prior=JSON.parse(await checked(join(logs,'endpoints91/menu.json'),
    'dbecfd85b8b9349140704c5a8def707027d9a86aad21905acf5364f76759852e'))
  assert.equal(prior.endpointDigest,endpointDigest)
  assert.deepEqual(catalog,prior.catalog)
  assert.equal(catalog.length,baseline.constants)
  assert.equal(baseline.dataset,declaration.previous)
  assert.deepEqual(menu.currentSlots,prior.menu.currentSlots)
  // Recover the original typed endpoint declaration from the public
  // schema. The runtime checks this again against the actual live menu.
  const types=baseline.ops.map(op=>op===operation?Object.fromEntries(
    Object.entries(legacy.profile.fields[op]).map(([key,field])=>[key,field.to[0]])):{})
  const proposed=relationMenu({...baseline,types,classes:prior.classes},declaration.dataset)
  for(const key of Object.keys(menu))assert.deepEqual(menu[key],proposed[key],key)
  const bytes=Buffer.from(JSON.stringify({checks,catalog,menu})+'\n')
  assert.equal(sha(bytes),declaration.publicMenu)
  const modules={},sources={}
  for(const [name,digest] of Object.entries(hashes)){
    modules[name]=await checked(join(root,folder,name),digest)
    sources[folder+'/'+name]=digest
  }
  modules['portable.mjs']=await readFile(new URL('./portable.mjs',import.meta.url))
  sources[folder+'/portable.mjs']=sha(modules['portable.mjs'])
  for(const [name,data] of Object.entries(modules))
    assert(!/\bnode:|\bprocess\.|\brequire\(['"]|\bimport\s*\(/u.test(data.toString()),name)
  const relation={...declaration,sources:{...sources,...hostHashes}}
  return {relation,bytes,modules,role,baseline,catalog,menu,control:sha(paths),
    runtime:overlay.implementation['models/common/assets/runtime.zip']}
}

export async function materials(){
  return publicAssets(await readFile(join(here,'menu.json')),await readFile(join(here,'overlay.json')))
}

export async function checkHooks(base){
  for(const [key,digest] of Object.entries(hostHashes))await checked(join(base,key),digest)
}

export async function registerRelation({info,schedule,study}){
  assert.equal(study.kind,'relation')
  assert.equal(study.control,'paths100')
  assert.equal(schedule.stage,'relation107')
  const data=await materials()
  await checkHooks(root)
  assert.equal(schedule.control,data.control)
  const packs=await checked(join(here,'packs.json'),schedule.relation.selection)
  assert.equal(JSON.parse(packs).original,sha(await readFile(join(logs,'paths100/packs.json'))))
  assert.equal(schedule.relation.menu,declaration.menu)
  assert.equal(schedule.relation.overlay,declaration.overlay)
  const {simulation:p,roles,tensors}=info
  assert.equal(info.mode,'wireVSS')
  assert.equal(info.variant,'twice')
  assert.equal(info.dataset,declaration.dataset)
  assert.equal(p.corpus,'mass38-relation107')
  assert.equal(p.arm,'frozen')
  assert.equal(p.inputCondition,'input4')
  assert(p.sourceOrder&&p.nominalSpans&&!p.segmentValues&&!p.endpointHints&&!p.targetHints&&!p.connectHints)
  for(const part of [p,p.joint]){
    assert.equal(part.menu,declaration.dataset)
    assert(!part.quantityMenu&&!part.quantityOverlay)
    if(part===p||part.relationMenu||part.relationOverlay){
      assert.equal(part.relationMenu,declaration.menu)
      assert.equal(part.relationOverlay,declaration.overlay)
    }
  }
  assert(['order74','blend86'].includes(schedule.parent))
  assert.equal(p.parent,schedule.parents.wireVSS)
  const path=join(root,'models/wireVSS/weights/candidates/mass38','wireVSS-mass38-'+schedule.parent+'-731.zip')
  const parent=(await unpack(Uint8Array.from(await checked(path,p.parent)).buffer)).get('manifest.json')
  assert.equal(parent.dataset,declaration.previous)
  assert.deepEqual(roles,[...parent.roles,data.role])
  assert.equal(roles.length,new Set(roles).size)
  assert.deepEqual(tensors['messages.weight'].shape,[(roles.length+1)*2,parent.tensors['messages.weight'].shape[1]])
  for(const k of ['op.weight','role.weight'])assert.deepEqual(tensors[k].shape,parent.tensors[k].shape)
  return data
}

export async function putRelation(studio,spec,data,put){
  assert.equal(spec.menu,declaration.dataset)
  assert.equal(spec.files['runtime.zip'],data.runtime)
  assert.equal(spec.inputCondition,'input4')
  assert(spec.coordinates&&spec.sourceOrder&&spec.nominalSpans&&!spec.quantity&&!spec.relation)
  await checkHooks(studio)
  await put(menuName,data.bytes)
  await mkdir(join(studio,folder),{recursive:true})
  for(const [name,bytes] of Object.entries(data.modules))
    await writeFile(join(studio,folder,name),bytes,{flag:'wx'})
  spec.relation=data.relation
}

export async function verifyRelation(studio,spec,data){
  assert(!spec.quantity&&!Object.keys(spec.files).some(p=>p.startsWith('quantity/')))
  assert.deepEqual(spec.relation,data.relation)
  assert.deepEqual((await readdir(join(studio,folder))).sort(),Object.keys(data.modules).sort())
  assert.deepEqual(await readdir(join(studio,'build/relation')),['menu.json'])
  assert.equal(spec.files[menuName],declaration.publicMenu)
  await checked(join(studio,'build',menuName),declaration.publicMenu)
  for(const [key,digest] of Object.entries(spec.relation.sources))await checked(join(studio,key),digest)
}
