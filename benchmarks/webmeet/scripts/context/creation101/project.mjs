// Offline analysis of a recorded reading. No reader, learned splitter, policy,
// executor, development example or expected response is embedded here.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {createInterface} from 'node:readline'
import {parseCircuit,validateSyntax,wordsOf} from '../../../../../../soplang-nlu/lib/syntax.mjs'
import {sourceOrder} from '../../../../../../soplang-nlu/lib/source-order.mjs'
import {parse} from '../../../../../../wireVM-webmeet/wireVMTools/common/parser.mjs'
import {reading,perception,get} from '../../../../../../wireVM-webmeet/wireVMTools/common/wires.mjs'
import {allowedPointer} from '../../../../../../wireVM-webmeet/wireVMTools/common/policy-contract.mjs'
import {syntaxCircuits} from '../../../../../../wireVM-webmeet/models/common/circuits.mjs'
import {unpack} from '../../../../../../wireVM-webmeet/models/common/archive.mjs'
import {seed} from '../../../../../../wireVM-webmeet/models/common/encoder.mjs'

const hash=data=>createHash('sha256').update(data).digest('hex')
const read=file=>readFileSync(new URL(file,import.meta.url))
const runtime=read('../../../../../docs/model-comparison/build/runtime.zip')
assert.equal(hash(runtime),'073c67869678346144c9e1ffd9c20e2dd921b75c5f49db03ff95c4bf6a8d3f90')
const menu=JSON.parse(new TextDecoder().decode((await unpack(Uint8Array.from(runtime).buffer)).get('menu')))
const conf={...menu.host,nominalSpans:true,sourceOrder:true}
const op='tool.draw-node',old=menu.initial.config
const product=JSON.parse(read('../../../../../../wireVM-webmeet/tests/lineage/simulation/product38/menu.json'))
assert.deepEqual(product.operations.find(x=>x.op===op).slots,[{key:'name',types:['vm.value']}])
assert.deepEqual(old.slots[old.ops.indexOf(op)],['name'])
assert(allowedPointer(old,old.ops.indexOf(op),0,[old.classes.indexOf('vm.value')],0))
const catalog=Object.fromEntries(old.public.filter(w=>w.type==='vm.value').map(w=>[w.id,get(w,'text')]))
const signature=parts=>hash(JSON.stringify(parts.map(g=>[g,g.sourceOrder])))
const values=(groups,host=conf)=>perception(host,groups,0).filter(w=>w.type==='vm.value')
const valueMap=p=>Object.fromEntries(p.map(w=>[w.id,get(w,'text')]))
const encoded=rows=>rows.map(w=>seed('v'+get(w,'text')))
const folded=s=>s.toLocaleLowerCase('en')
function selectedCalls(program,receipts){
  const typed=program?parse(program,{ordered:true}):[]
  const complete=receipts.filter(t=>t.status!=='incomplete')
  assert.equal(complete.length,typed.length)
  return typed.map((w,i)=>{
    const t=complete[i]
    assert.equal(t.type,w.type)
    assert.equal(t.position,i+1)
    const args=Object.fromEntries(w.slots.map(([k,v])=>{assert(v.startsWith('$'));return [k,v.slice(1)]}))
    return {type:w.type,args,part:t.circuit??1}
  })
}
function evidence(row){
  const {syntax,say:message,labels=[],receipts=[],program='',cuts,ordered,train}=row
  const say=message.trim()
  const check=validateSyntax(say,syntax)
  if(!check.valid){
    assert(train,'Recorded delivery syntax could not be validated')
    return {error:'syntax validation',findings:check.findings.map(f=>f.code)}
  }
  const order=sourceOrder(say,{check})
  if(ordered)assert.deepEqual(order,ordered)
  const words=wordsOf(say)
  const graph=reading(parseCircuit,syntax,order)
  const [{units}]=syntaxCircuits([graph]).original
  const whole=values([graph])
  const clauses=graph.filter(w=>w.type==='syntax.clause').length
  const common={words:words.length,clauses,units:units.length,whole:whole.length}
  if(train){
    const legacy=values([graph],{...conf,sourceOrder:false})
    const prior=values([graph],{...conf,sourceOrder:false,nominalSpans:false})
    const split=units.flatMap(u=>values([u]))
    return {...common,ordered:encoded(whole),legacy:encoded(legacy),prior:encoded(prior),
      pieces:encoded(split),atomSources:order.map(p=>seed('v'+p.value)),
      names:labels.map(id=>whole.findIndex(w=>w.id===id))}
  }
  const calls=selectedCalls(program,receipts)
  // A split invokes perception separately for each part. sourceValues builds
  // pointer spans within a unit. With no split the original reading survives.
  // Recover the actual partition from its archived graph hashes when present.
  let groups
  if(cuts){
    if(!cuts.cuts.length)groups=[[graph]]
    else{
      groups=[]
      let first=0
      for(const sig of cuts.parts){
        let end=first+1
        while(end<=units.length&&signature(units.slice(first,end))!==sig)end++
        assert(end<=units.length,'No recorded unit partition for '+row.id)
        groups.push(units.slice(first,end))
        first=end
      }
      assert.equal(first,units.length)
    }
    assert.deepEqual(groups.map(signature),cuts.parts)
    if(receipts.length)assert.equal(groups.length>1,!!receipts[0].circuit)
  }
  const split=groups?groups.length>1:receipts.length?receipts.some(r=>r.circuit):row.decisions>1
  if(!groups&&!split)groups=[[graph]]
  const options=groups?[groups]:[]
  if(!groups){
    // The old story recorder retained circuit numbers on receipts but omitted
    // the boundary logits. Enumerate every compatible contiguous grouping.
    // Never use the expected name or a label to choose a grouping.
    function visit(first,parts){
      if(parts.length>row.decisions)return
      if(first===units.length){
        if(parts.length<2||parts.length<Math.max(0,...receipts.map(t=>t.circuit??1)))return
        const table=parts.map(p=>valueMap(values(p)))
        if(calls.every(c=>Object.values(c.args).filter(k=>k.startsWith('literal.'))
          .every(k=>Object.hasOwn(table[c.part-1],k))))options.push(parts)
        return
      }
      for(let end=first+1;end<=units.length;end++)visit(end,[...parts,units.slice(first,end)])
    }
    visit(0,[])
  }
  assert(options.length,'No admissible partition for '+row.id)
  const maps=options.map(option=>option.map(group=>valueMap(values(group))))
  const possible=maps.map(option=>Object.assign({},...option))
  const pool=Object.assign({},...possible)
  for(const c of calls){
    c.values={}
    for(const [key,id] of Object.entries(c.args)){
      if(id.startsWith('literal.')){
        assert(maps.every(t=>t[c.part-1]?.[id]!==undefined),'Missing actual literal '+row.id+' '+id)
        c.values[key]=pool[id]
      }else if(Object.hasOwn(catalog,id))c.values[key]=catalog[id]
    }
  }
  const slots=graph.flatMap(w=>w.slots.filter(s=>s[1]==='str').map(s=>s[2]))
  const info=labels.map(({label,fold})=>{
    const matches=v=>fold?folded(v)===folded(label):v===label
    const spans=[]
    for(let i=0;i<words.length;i++)for(let j=i;j<words.length;j++){
      const surface=say.slice(words[i].start,words[j].end)
      if(matches(surface))spans.push([i,j])
      if(surface.length>label.length)break
    }
    const pick=table=>Object.entries(table).filter(([,v])=>matches(v)).map(([id])=>id)
    const offered=possible.map(v=>pick(v).length>0)
    const at=maps.map(option=>option.flatMap((table,i)=>pick(table).length?[i+1]:[]))
    const created=calls.filter(c=>c.type===op).map(c=>c.part)
    const inCreation=at.map(indices=>indices.some(i=>created.includes(i)))
    const hints=calls.flatMap((c,i)=>c.type===op&&matches(c.values.name??'')?[i+1]:[])
    return {label,fold:!!fold,exactField:slots.some(matches),spans,
      literalAtom:order.some(p=>matches(p.value)),whole:pick(valueMap(whole)),
      pointers:pick(pool),catalog:pick(catalog),available:offered.every(Boolean)?'yes':offered.some(Boolean)?'uncertain':'no',
      inCreation:!created.length?'noCreation':inCreation.every(Boolean)?'yes':inCreation.some(Boolean)?'uncertain':'no',
      parts:[...new Set(at.map(v=>v.join(',')))],selected:hints}
  })
  return {...common,split,options:options.length,parts:[...new Set(options.map(q=>q.length))],
    available:Object.keys(pool).length,labels:info,calls}
}
for await(const line of createInterface({input:process.stdin})){
  const row=JSON.parse(line)
  try{process.stdout.write(JSON.stringify(evidence(row))+'\n')}
  catch(e){console.error('Recorded row',row.id);throw e}
}
