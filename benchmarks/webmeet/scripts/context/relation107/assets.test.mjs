// Structural checks only. No visitor, language reader or policy execution.
import assert from 'node:assert/strict'
import test from 'node:test'
import {materials,sha} from './build.mjs'
import {activate,declaration,menuName} from './portable.mjs'
import * as adapter from '../../../../../../wireVM-webmeet/tools/simulation/relation107/runtime.mjs'
import {operation,introduce} from '../../../../../../wireVM-webmeet/tools/simulation/relation107/relation.mjs'
import {allowedPointer} from '../../../../../../wireVM-webmeet/wireVMTools/common/policy-contract.mjs'
import legacy from '../../../../../../wireVM-webmeet/wireVMTools/common/effect-profile.mjs'

const data=await materials()
const {baseline,menu,catalog,bytes}=data
const fixture=()=>{
  const types=baseline.ops.map(op=>op===operation?Object.fromEntries(
    Object.entries(legacy.profile.fields[op]).map(([key,slot])=>[key,slot.to[0]])):{})
  const config={...structuredClone(baseline),types,classes:menu.classes.slice(0,-1),public:structuredClone(catalog)}
  const active={host:{},lib:{profile:structuredClone(legacy.profile),config}}
  const review={item:{mode:'wireVSS'},mode:'wireVSS',arm:'frozen',inputCondition:'input4',menu:adapter.dataset,
    coordinates:{},nominalSpans:true,sourceOrder:true,relation:structuredClone(data.relation),files:{[menuName]:sha(bytes)}}
  const loads=[]
  const load=async key=>{
    loads.push(key)
    assert.equal(key,menuName)
    assert.equal(review.files[key],sha(bytes))
    return Uint8Array.from(bytes).buffer
  }
  return {config,active,review,load,loads}
}

test('the public review data excludes the overlay, training vectors and old inventory',()=>{
  assert.deepEqual(Object.keys(JSON.parse(bytes)),['checks','catalog','menu'])
  assert.equal(sha(bytes),declaration.publicMenu)
  assert.equal(data.role,3158072376)
  assert.deepEqual(Object.keys(data.modules).sort(),['portable.mjs','relation.mjs','runtime.mjs'])
  assert.equal(menu.dataset,adapter.dataset)
  assert.equal(baseline.dataset,adapter.previous)
  assert.equal(menu.ops.length,72)
})

test('only from and to are widened and original public value constants are ineligible',async()=>{
  const {active,review,config,load,loads}=fixture()
  const before=structuredClone(config)
  await activate(active,review,load,adapter)
  assert.deepEqual(loads,[menuName])
  assert.strictEqual(active.lib.config,config)
  assert.equal(active.inputCondition,'input4')
  assert.equal(config.dataset,declaration.dataset)
  assert.equal(typeof active.host.relation.prepare,'function')
  assert.equal(active.host.quantity,undefined)
  assert.deepEqual(config.classes,[...before.classes,introduce])
  assert.deepEqual(config.ops,before.ops)
  assert.deepEqual(config.slots,before.slots)
  assert.deepEqual(config.public,before.public)
  assert.deepEqual(config.domain,menu.domain)
  assert.deepEqual(config.currentSlots,menu.currentSlots)
  const changed=[]
  const literal=config.classes.indexOf('vm.value'),node=config.classes.indexOf('draw.node')
  const at=catalog.length,types=[...catalog.map(x=>config.classes.indexOf(x.type)),literal,node,config.classes.indexOf(introduce)]
  const constant=types.indexOf(literal)
  assert(constant>=0&&constant<at)
  for(const [i,rows] of config.domain.entries())for(const [j,row] of rows.entries()){
    const old=before.domain[i][j],role=config.slots[i][j]
    if(!row.at(-1)){
      assert.deepEqual(row.slice(0,-1),old)
      assert.equal(config.currentSlots[i][j],false)
      continue
    }
    changed.push([config.ops[i],role])
    assert.deepEqual(row,[...old.map((flag,k)=>flag||k===literal),true])
    assert.deepEqual(active.lib.profile.fields[operation][role].to,['draw.node','vm.value',introduce])
    assert.equal(config.currentSlots[i][j],true)
    assert(!allowedPointer(config,i,j,types,constant))
    for(const p of [at,at+1,at+2])assert(allowedPointer(config,i,j,types,p))
  }
  assert.deepEqual(changed,[[operation,'from'],[operation,'to']])
  await assert.rejects(()=>activate(active,review,load,adapter),/Incompatible relation input/)
  assert.equal(fixture().active.host.relation,undefined)
})

test('current alias candidates are after the current input and live markers',async()=>{
  const {active,review,load}=fixture()
  await activate(active,review,load,adapter)
  const early={type:'syntax.nominal'},hint={type:'vm.value'},marker={type:'profile.live-source'}
  const a={type:introduce},b={type:introduce}
  const current=[early,a,hint,b]
  assert.deepEqual(active.host.relation.currentInputs(current,[marker]),[early,hint,marker,a,b])
  assert.deepEqual(current,[early,a,hint,b])
})

test('the declared stage cannot stack, silently downgrade or use another asset set',async()=>{
  for(const change of [
    r=>{r.mode='toolVSS'},r=>{r.arm='copy'},r=>{r.inputCondition='input5'},
    r=>{r.quantity={}},r=>{r.endpointHints=true},r=>{r.targetHints=true},
    r=>{r.connectHints=true},r=>{r.segmentValues=true},r=>{delete r.coordinates},
    r=>{r.sourceOrder=false},r=>{r.nominalSpans=false},r=>{r.menu=adapter.previous},
    r=>{r.files[menuName]='altered'},...Object.keys(declaration).map(k=>r=>{r.relation[k]='altered'})
  ]){
    const {config,active,review,load}=fixture()
    change(review)
    await assert.rejects(()=>activate(active,review,load,adapter))
    assert.equal(config.dataset,adapter.previous)
    assert.equal(active.host.relation,undefined)
  }
})
