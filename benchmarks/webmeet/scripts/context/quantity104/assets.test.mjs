// Offline contract tests. No reader or policy is opened.
import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import declared from '../../../../../../wireVM-webmeet/wireVMTools/common/effect-profile.mjs'
import {activate,menuName,names} from './portable.mjs'
import {api,materials} from './build.mjs'

const sha=b=>createHash('sha256').update(b).digest('hex')
const {header,quantity,assets}=await materials()
const files={'runtime.zip':header.checks.runtime,...Object.fromEntries(Object.entries(assets).map(([k,b])=>[k,sha(b)]))}
function make(){
  const classes=header.menu.classes.slice(0,-1)
  const config={...structuredClone(header.baseline),classes,public:structuredClone(header.catalog)}
  const active={host:{},lib:{profile:structuredClone(declared.profile),config}}
  const review={item:{mode:'wireVSS'},mode:'wireVSS',arm:'frozen',inputCondition:'input4',menu:api.dataset,
    coordinates:{},nominalSpans:true,sourceOrder:true,quantity:structuredClone(quantity),files:{...files}}
  const load=async name=>{
    assert.equal(sha(assets[name]),review.files[name])
    return Uint8Array.from(assets[name]).buffer
  }
  return {config,active,review,load}
}

test('the dedicated input4 host widens exactly one existing slot, preserving the config identity',async()=>{
  const {active,review,config,load}=make()
  const original=structuredClone(config)
  await activate(active,review,load,api)
  assert.strictEqual(active.lib.config,config)
  assert.equal(config.dataset,api.dataset)
  assert.deepEqual(config.public,original.public)
  assert.deepEqual(config.classes,[...original.classes,'vm.num'])
  assert.deepEqual(config.ops,original.ops)
  assert.deepEqual(config.slots,original.slots)
  const added=[]
  for(const [i,entries] of config.domain.entries())for(const [j,slots] of entries.entries()){
    assert.deepEqual(slots.slice(0,-1),original.domain[i][j])
    if(slots.at(-1))added.push([config.ops[i],config.slots[i][j]])
  }
  assert.deepEqual(added,[['tool.draw-node','name']])
  assert.deepEqual(config.domain,header.menu.domain)
  assert.equal(active.inputCondition,'input4')
  assert.equal(typeof active.host.quantity.prepare,'function')
  await assert.rejects(()=>activate(active,review,load,api),/Incompatible baseline/)
  assert.equal(make().active.host.quantity,undefined)
})

test('incompatible strategies, mixed menus and altered source declarations fail before installation',async()=>{
  for(const alter of [
    r=>{r.mode='toolVSS'},r=>{r.inputCondition='input1'},r=>{r.arm='copy'},
    r=>{r.segmentValues=true},r=>{r.endpointHints=true},r=>{r.targetHints=true},
    r=>{r.sourceOrder=false},r=>{delete r.coordinates},r=>{r.menu=api.previous},
    r=>{r.quantity.menu='changed'},r=>{r.quantity.overlay='changed'},
    r=>{r.quantity.cardinals++},...['runtime.zip',menuName,...Object.values(names)].map(k=>r=>{r.files[k]='changed'})]){
    const {active,review,load,config}=make()
    alter(review)
    await assert.rejects(()=>activate(active,review,load,api))
    assert.equal(active.host.quantity,undefined)
    assert.equal(config.dataset,api.previous)
  }
})

test('only the numeric manifest and public SOP assets are needed for activation',async()=>{
  const {active,review,load}=make()
  const used=[]
  await activate(active,review,name=>{used.push(name);return load(name)},api)
  assert.deepEqual(used,[menuName,...Object.values(names)])
  assert.deepEqual(used,Object.keys(assets))
  assert(quantity.cardinals>0)
  assert.deepEqual(Object.keys(quantity.sources).map(file=>file.split('/').at(-1)).sort(),
    ['browser.mjs','cardinals.mjs','create.mjs','portable.mjs','runtime.mjs'])
})
