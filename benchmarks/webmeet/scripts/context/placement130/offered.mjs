// Verify value offers using archived SOP and release code. No policy,
// candidate network, boundary weights or language reader is opened.
import assert from 'node:assert/strict'
import {isDeepStrictEqual as same} from 'node:util'
import {hash,checked,read,receipt} from '../carry124/inputs.mjs'

export async function contract(site,name,scripts){
  const base=new URL('model-comparison/',site)
  const checkedFile=key=>checked(read(key,base),scripts['model-comparison/'+key],key)
  for(const path of ['models/common/archive','models/common/circuits','models/common/encoder',
    'wireVMTools/common/wires','wireVMTools/common/parser','wireVMTools/common/source-order',
    'wireVMTools/common/source-segments','wireVMTools/common/state-profile','wireVMTools/diagram/scene',
    'wireVMTools/diagram/ends','wireVMTools/diagram/draw','wireVMTools/diagram/parameters/index',
    'wireVMTools/common/policy-contract','wireVMTools/common/vm','tools/simulation/boundary92/scorer','review'])
    checkedFile(path+'.mjs')
  const load=key=>import(new URL(key+'.mjs',base))
  const {unpack}=await load('models/common/archive')
  const {syntaxCircuits}=await load('models/common/circuits')
  const {parse}=await load('wireVMTools/common/parser')
  const {get,reading,perception}=await load('wireVMTools/common/wires')
  const {edit}=await load('wireVMTools/diagram/scene')
  const {default:review}=await load('review')
  assert.equal(review.circuits,'boundary92')
  assert(review.sourceOrder&&review.nominalSpans&&!review.segmentValues)
  const pin=receipt(name).data.assets['model-comparison/build/runtime.zip']
  const blob=checked(read('build/runtime.zip',base),pin,'editor contract')
  const menu=(await unpack(Uint8Array.from(blob).buffer)).get('menu')
  const {host}=JSON.parse(new TextDecoder().decode(menu))
  host.nominalSpans=review.nominalSpans
  host.sourceOrder=review.sourceOrder
  const op=host.ops.indexOf('tool.draw-place')
  assert.deepEqual(host.slots[op],['target','relation','anchor'])
  const domain=host.domain[op].map(mask=>host.classes.filter((t,i)=>mask[i]))
  assert.deepEqual(domain,[['draw.node'],['vm.value'],['draw.node']])
  const palette=Object.fromEntries(host.public.filter(w=>w.type==='vm.value').map(w=>[w.id,get(w,'text')]))
  for(const d of ['above','below','up','down'])assert.equal(palette['p.'+d],d)
  const info={runtime:pin,index:op,slots:host.slots[op],domain,directions:host.book.direction,
    paletteValues:Object.keys(palette).length,limit:host.limit,rules:review.parameterRules,
    boundary:review.files['boundary92.json'],sources:scripts}
  return {host,info,palette,parse,reading,perception,get,syntaxCircuits,edit}
}

// The recorded circuit hash covers the actual perception rows including
// channel index, all syntax wires, value wires, and public drawing issues.
// Test the contiguous structural groupings supported by the release. Accept
// only a unique match to every original hash with complete source coverage.
function groups(api,entry){
  const {host,parse,reading,perception,syntaxCircuits}=api
  const {raw,audit}=entry
  const whole=reading(s=>parse(s,{ordered:true}),raw.input[0],audit.sourceOrder)
  const {units}=syntaxCircuits([whole]).original[0]
  const {projections,circuits}=audit.detail
  const index=+parse(audit.world).find(w=>w.type==='host.clock').attrs.turn[0]
  let cursor=0
  const parts=[]
  for(const [i,block] of projections.entries()){
    const clock=i?circuits[i-1].turn*2:index
    const matches=[]
    for(let end=cursor+1;end<=units.length-(projections.length-i-1);end++){
      const sentences=projections.length===1?[whole]:units.slice(cursor,end)
      if(projections.length===1&&end!==units.length)continue
      const input=perception(host,sentences,clock)
      if(hash(input)===block.request)matches.push({end,input})
    }
    assert.equal(matches.length,1,'Unverified projection '+raw.id+' part '+(i+1))
    const {end,input}=matches[0]
    parts.push({firstUnit:cursor+1,lastUnit:end,clock,input,hash:block.request})
    cursor=end
  }
  assert.equal(cursor,units.length)
  return {parts,source:perception(host,[whole],index),units:units.length}
}

function labels(api,wires,expected){
  const values=wires.filter(w=>w.type==='vm.value').map(w=>api.get(w,'text'))
  const sameName=name=>values.includes(name)?'exact':
    values.some(v=>v.toLowerCase()===name.toLowerCase())?'caseFolded':'absent'
  const syntax=wires.filter(w=>w.type.startsWith('syntax.'))
  return {count:values.length,target:sameName(expected.target),anchor:sameName(expected.anchor),
    prior:expected.prior?sameName(expected.prior):null,relation:sameName(expected.relation),
    clauses:syntax.filter(w=>w.type==='syntax.clause').length,
    coordinations:syntax.filter(w=>w.type==='syntax.coordination').length}
}

export function offers(api,entry,expected){
  const {parts,source,units}=groups(api,entry)
  return {units,whole:labels(api,source,expected),parts:parts.map(({input,...part})=>({...part,...labels(api,input,expected)}))}
}

export function documentOffers(certified,document,offers){
  assert.equal(certified.audit.hashes.input,document.audit.hashes.input)
  assert.equal(certified.audit.hashes.world,document.audit.hashes.world)
  assert(same(certified.raw.before,document.raw.before))
  const count=document.audit.detail.circuits?.length??1
  // The public session returns no internal per-part projection hashes.
  // Never pretend the certified arm's hashes are direct document evidence.
  const offered=count===offers.parts.length&&!document.raw.approval.length
  return {units:offers.units,whole:offers.whole,parts:offered?offers.parts.map(
    ({hash,clock,...part})=>part):null}
}
