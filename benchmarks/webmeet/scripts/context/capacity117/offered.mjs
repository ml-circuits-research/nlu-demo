// Reconstruct the *recorded* grouping. No reader, splitter model, network,
// executor or plan enters this file.
import assert from 'node:assert/strict'
import {isDeepStrictEqual as same} from 'node:util'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {unpack} from '../../../../../../wireVM-webmeet/models/common/archive.mjs'
import {syntaxCircuits} from '../../../../../../wireVM-webmeet/models/common/circuits.mjs'
import {parse,readValue} from '../../../../../../wireVM-webmeet/wireVMTools/common/parser.mjs'
import {get,reading,perception} from '../../../../../../wireVM-webmeet/wireVMTools/common/wires.mjs'
import {allowedPointer} from '../../../../../../wireVM-webmeet/wireVMTools/common/policy-contract.mjs'
import {base,hash,json,sha} from '../networks115/io.mjs'

const common='wireVMTools/common/'
const lineage='tests/lineage/simulation/'
const sources=['models/common/archive.mjs','models/common/circuits.mjs',...['wires','parser','source-order',
  'source-segments','policy-contract'].map(x=>common+x+'.mjs'),'models/common/assets/runtime.zip',
  lineage+'coverage/classes.json',lineage+'relation107/menu.json']
const literalType='vm.value'
const read=path=>readFileSync(join(base,path))
const info=path=>json(join(base,path))
const node='tool.draw-node',arrow='tool.draw-arrow'
const ext='tools/simulation/'
const archive='models/common/assets/runtime.zip'
const nameAlias='vm.new-end',numeric='vm.num'

export function groups(input,regions){
  const sop=reading(s=>parse(s,{ordered:true}),input.syntax,input.sourceOrder)
  assert(regions.length)
  let result
  if(regions.length===1)result=[[sop]]
  else {
    const units=syntaxCircuits([sop]).original[0].units
    let first=0
    result=regions.map(part=>{
      const rows=units.slice(first,first+part.length)
      first+=part.length
      return rows
    })
    assert.equal(first,units.length,'unit count')
  }
  assert(same(regions,result.map(part=>part.map(rows=>rows.sourceOrder))),'source-order partition')
  return {intact:[sop],result}
}

// Type selection uses the published role masks. Real ordered aliases have
// their own evidence constraints and can never be offered as catalog entries.
async function relation(p,artifacts,lock){
  assert.equal(artifacts.checks.core,lock[ext+'relation107/relation.mjs'])
  const {relationInputs}=await import('../../../../../../wireVM-webmeet/tools/simulation/relation107/relation.mjs')
  const {requestScope}=await import('../../../../../../wireVM-webmeet/wireVMTools/diagram/parameters/scope.mjs')
  return (rows,parts)=>relationInputs(rows,requestScope(parts,p.segmentValues)).added
}

const numberFiles=['schemas/common/wirevm.sop','worlds/common/w.lang.en/shards/number-words.sop']
  .map(k=>'../sop-llm-dataset/'+k)
async function quantity(artifacts,lock){
  const [grammar,words]=numberFiles
  assert.equal(artifacts.checks.grammar,lock[grammar])
  assert.equal(artifacts.checks.facts,lock[words])
  const {quantityInputs,cardinalIndex,quantityContract}=await import(
    '../../../../../../wireVM-webmeet/tools/simulation/quantity100/cardinals.mjs')
  const {compileState}=await import('../../../../../../wireVM-webmeet/wireVMTools/common/sop-world-instance.mjs')
  const contract=quantityContract(compileState([read(grammar).toString()],{inputs:[numeric]}))
  const rows=parse(read(words).toString(),{ordered:true}).filter(w=>w.type==='w.lang.en.number')
  const index=cardinalIndex(rows.map(({id,type,slots})=>({id,type,slots:slots.map(([role,token])=>{
    const {v,kind}=readValue(token)
    return [role,kind==='string'?'str':kind,v]
  })})))
  return inputs=>quantityInputs(inputs,contract,index).added
}

export async function projector(p){
  const files=[...sources]
  if(p.relation)files.push(ext+'relation107/relation.mjs','wireVMTools/diagram/parameters/scope.mjs')
  if(p.quantity)files.push(lineage+'quantity100/menu.json',ext+'quantity100/cardinals.mjs',...numberFiles)
  const lock=Object.fromEntries(files.map(f=>[f,hash(join(base,f))]))
  const unsupported=reason=>({lock,read:()=>({reason})})
  const mismatch=files.filter(f=>p.sources[f]&&lock[f]!==p.sources[f])
  if(mismatch.length)return unsupported('source mismatch '+mismatch.join(','))
  if(p.projection?.base!=='boundary'||!p.reader||p.sourceOrder===false||
      p.targetHints||p.endpointHints||p.relation&&p.quantity)return unsupported('projection')
  const assets=info(lineage+(p.quantity?'quantity100':'relation107')+'/menu.json')
  const {classes,catalog,dataset}=info(lineage+'coverage/classes.json')
  assert.deepEqual(catalog,assets.catalog)
  assert.equal(dataset,assets.baseline.dataset)
  const menu=p.relation||p.quantity?assets.menu:{...assets.baseline,classes}
  if(p.dataset!==menu.dataset)return unsupported('dataset')
  if(p.relation||p.quantity){
    const key=p.relation?'relation107':'quantity100'
    if((p.relationMenu??p.quantityMenu)!==lock[lineage+key+'/menu.json'])return unsupported('menu digest')
  }
  const packageRows=await unpack(Uint8Array.from(read(archive)).buffer)
  const {host}=JSON.parse(new TextDecoder().decode(packageRows.get('menu')))
  Object.assign(host,{sourceOrder:true,nominalSpans:p.nominalSpans,segmentValues:p.segmentValues})
  const extension=p.relation?await relation(p,assets,lock):p.quantity?await quantity(assets,lock):()=>[]
  const constants=new Map(host.public.filter(w=>w.type===literalType).map(w=>[w.id,get(w,'text')]))
  const legal=(op,key,type,i=menu.constants)=>{
    const j=menu.ops.indexOf(op),k=menu.slots[j].indexOf(key)
    const types={[i]:menu.classes.indexOf(type)}
    return !!allowedPointer(menu,j,k,types,i)
  }
  assert(legal(node,'name',literalType))
  const publicValues=new Map()
  for(const [i,w] of catalog.entries())if(w.type===literalType&&legal(node,'name',w.type,i)){
    assert(constants.has(w.id))
    publicValues.set(w.id,constants.get(w.id))
  }
  function project(parts){
    const rows=perception(host,parts,0)
    const values=new Map(publicValues),names=new Set(),fresh=new Map(),numbers=new Map()
    for(const w of rows)if(w.type===literalType){
      values.set(w.id,get(w,'text'))
      names.add(get(w,'text'))
    }
    for(const w of extension(rows,parts)){
      if(w.type===nameAlias){
        assert(legal(arrow,'from',nameAlias)&&legal(arrow,'to',nameAlias))
        const label=values.get(get(w,'name'))
        assert(label)
        fresh.set(w.id,label)
      }else if(w.type===numeric){
        assert(legal(node,'name',numeric))
        numbers.set(w.id,Number(get(w,'value')))
      }else throw Error('unknown alias')
    }
    return {values,names,direct:new Set(values.values()),fresh,aliases:new Set(fresh.values()),numbers}
  }
  function readTrace(input,r){
    if(r.steps.length!==r.regions.length)return {reason:'region count'}
    try{
      const {intact,result}=groups(input,r.regions)
      const parts=result.map(project),whole=result.length>1?project(intact):parts[0]
      return {whole,parts,signature:sha(JSON.stringify(r.regions))}
    }catch(e){
      return {reason:'projection unavailable: '+e.message.split('\n')[0].slice(0,120)}
    }
  }
  return {lock,read:readTrace}
}
