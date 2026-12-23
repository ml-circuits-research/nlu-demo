// Build-only registration. No training scenes, overlays or private ledgers
// are copied into the site. The shipped menu supplies its public catalog.
import assert from 'node:assert/strict'
import {readFile,mkdir,writeFile,readdir} from 'node:fs/promises'
import {join,dirname} from 'node:path'
import {fileURLToPath} from 'node:url'
import {createHash} from 'node:crypto'
import {unpack} from '../../../../../../wireVM-webmeet/models/common/archive.mjs'
import {seed} from '../../../../../../wireVM-webmeet/models/common/encoder.mjs'
import {parse,readValue} from '../../../../../../wireVM-webmeet/wireVMTools/common/parser.mjs'
import {compileState,validateWire} from '../../../../../../wireVM-webmeet/wireVMTools/common/sop-world-instance.mjs'
import {cardinalIndex,quantityContract,quantityMenu,version} from '../../../../../../wireVM-webmeet/tools/simulation/quantity100/cardinals.mjs'
import {install,dataset,previous} from '../../../../../../wireVM-webmeet/tools/simulation/quantity100/runtime.mjs'
import {materialize,menuDigest,overlayDigest,menuName,names} from './portable.mjs'

const root=fileURLToPath(new URL('../../../../../../',import.meta.url))
const repo=join(root,'wireVM-webmeet'),logs=join(repo,'tests/lineage/simulation')
const folder='tools/simulation/quantity100'
const source={
  grammar:'schemas/common/wirevm.sop',
  world:'schemas/common/worlds/w.lang.en/schema.sop',
  facts:'worlds/common/w.lang.en/shards/number-words.sop'
}
const sha=v=>createHash('sha256').update(v).digest('hex')
const checked=async(file,expected)=>{
  const bytes=await readFile(file)
  assert.equal(sha(bytes),expected,file)
  return bytes
}
export const api={parse,readValue,compileState,validateWire,cardinalIndex,quantityContract,version,install,dataset,previous}

export async function materials(){
  const raw=await checked(join(logs,'quantity100/menu.json'),menuDigest)
  const header=JSON.parse(raw)
  const {checks,catalog,baseline,menu,role}=header
  const overlay=JSON.parse(await checked(join(logs,'quantity100/overlay.json'),overlayDigest))
  const registry=JSON.parse(await readFile(join(logs,'count104/collection.json')))
  assert.equal(registry.stage,'count104')
  assert.deepEqual(registry.quantity,{menu:menuDigest,overlay:overlayDigest})
  assert(overlay.complete&&overlay.contract===dataset&&overlay.menu===menuDigest)
  assert.equal(overlay.parent,registry.control)
  assert.equal(checks.version,version)
  assert.equal(checks.previous,previous)
  assert.equal(sha(JSON.stringify(checks)),dataset)
  assert.equal(baseline.dataset,previous)
  assert.equal(catalog.length,baseline.constants)
  assert.equal(role,seed('r'+JSON.stringify(['vm.num','of','ref',0])))
  assert.deepEqual(menu,quantityMenu({...baseline,classes:menu.classes.slice(0,-1)},dataset))
  const runtime=await checked(join(repo,'models/common/assets/runtime.zip'),checks.runtime)
  const archive=await unpack(Uint8Array.from(runtime).buffer)
  const {numeric}=JSON.parse(new TextDecoder().decode(archive.get('menu')))
  const texts={},assets={[menuName]:raw}
  for(const [key,path] of Object.entries(source)){
    const data=await checked(join(root,'sop-llm-dataset',path),checks[key])
    texts[key]=data.toString('utf8')
    assets[names[key]]=data
  }
  const prepared=materialize(texts,api)
  assert.deepEqual(prepared.numeric.fields['vm.num'],numeric.fields['vm.num'])
  const modules={},sources={}
  for(const name of ['cardinals.mjs','create.mjs','runtime.mjs','browser.mjs','portable.mjs']){
    const path=folder+'/'+name
    const bytes=name==='portable.mjs'||name==='browser.mjs'?await readFile(new URL(name,import.meta.url)):
      await checked(join(repo,path),registry.tools[path])
    if(overlay.implementation[path])assert.equal(sha(bytes),overlay.implementation[path])
    assert(!/\bnode:|\bprocess\.|\brequire\(['"]/u.test(bytes.toString('utf8')),path)
    modules[path]=bytes
    sources[path]=sha(bytes)
  }
  const quantity={version,menu:menuDigest,overlay:overlayDigest,cardinals:prepared.index.size,sources}
  return {header,assets,modules,quantity,control:registry.control}
}

export async function registerCount({info,schedule,study}){
  assert.equal(study.kind,'quantity')
  assert.equal(study.control,'pairs96')
  assert.equal(schedule.stage,'count104')
  const {simulation:p,roles,tensors}=info
  assert.equal(info.mode,'wireVSS')
  assert.equal(info.variant,'twice')
  assert.equal(info.dataset,dataset)
  assert.equal(p.menu,dataset)
  assert.equal(p.corpus,'mass38-count104')
  assert.equal(p.arm,'frozen')
  assert.equal(p.inputCondition,'input4')
  assert(p.sourceOrder&&p.nominalSpans&&!p.segmentValues&&!p.endpointHints&&!p.targetHints&&!p.connectHints)
  assert.equal(p.quantityMenu,menuDigest)
  assert.equal(p.quantityOverlay,overlayDigest)
  assert.equal(p.joint.menu,dataset)
  for(const key of ['quantityMenu','quantityOverlay'])if(Object.hasOwn(p.joint,key))
    assert.equal(p.joint[key],p[key])
  const data=await materials()
  assert.equal(schedule.control,data.control)
  assert.equal(schedule.quantity.menu,menuDigest)
  assert.equal(schedule.quantity.overlay,overlayDigest)
  assert.equal(schedule.quantity.selection,sha(await readFile(join(logs,'count104/packs.json'))))
  assert(['order74','blend86'].includes(schedule.parent))
  assert.equal(p.parent,schedule.parents.wireVSS)
  const path=join(repo,'models/wireVSS/weights/candidates/mass38','wireVSS-mass38-'+schedule.parent+'-731.zip')
  const parent=(await unpack(Uint8Array.from(await checked(path,p.parent)).buffer)).get('manifest.json')
  assert.equal(parent.dataset,previous)
  assert.deepEqual(roles,[...parent.roles,data.header.role])
  assert.equal(roles.length,new Set(roles).size)
  assert.deepEqual(tensors['messages.weight'].shape,[(roles.length+1)*2,parent.tensors['messages.weight'].shape[1]])
  for(const key of ['op.weight','role.weight'])assert.deepEqual(tensors[key].shape,parent.tensors[key].shape)
  return data
}

export async function putCount(studio,spec,data,put){
  assert.equal(spec.files['runtime.zip'],data.header.checks.runtime)
  assert.equal(spec.menu,dataset)
  assert.equal(spec.inputCondition,'input4')
  assert(spec.coordinates&&spec.sourceOrder&&spec.nominalSpans)
  for(const [name,bytes] of Object.entries(data.assets))await put(name,bytes)
  for(const [name,bytes] of Object.entries(data.modules)){
    await mkdir(dirname(join(studio,name)),{recursive:true})
    await writeFile(join(studio,name),bytes,{flag:'wx'})
  }
  spec.quantity=data.quantity
}

export async function verifyCount(studio,spec,data){
  assert.deepEqual(spec.quantity,data.quantity)
  assert.deepEqual((await readdir(join(studio,folder))).sort(),Object.keys(data.modules).map(k=>k.split('/').at(-1)).sort())
  assert.deepEqual((await readdir(join(studio,'build/quantity'))).sort(),Object.keys(data.assets).map(k=>k.split('/').at(-1)).sort())
  for(const [path,digest] of Object.entries(data.quantity.sources))await checked(join(studio,path),digest)
  for(const [name,bytes] of Object.entries(data.assets)){
    assert.equal(spec.files[name],sha(bytes))
    await checked(join(studio,'build',name),spec.files[name])
  }
}
