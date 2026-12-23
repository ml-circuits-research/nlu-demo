// Score board changes against the actual incoming state. These comparisons
// never choose a tool or adapt a plan for execution.
import assert from 'node:assert/strict'
import {isDeepStrictEqual as same} from 'node:util'
import {dimensions,initial} from '../../../../../../wireVM-webmeet/wireVMTools/diagram/scene.mjs'

const item=(s,id)=>s.objects.find(o=>o.id===id)
const matches=(s,label)=>s.objects.filter(o=>o.kind==='node'&&o.label===label)
const arrows=(s,start,end)=>s.objects.filter(o=>o.kind==='edge'&&o.start===start&&o.end===end)
const motion=(a,b)=>[Math.sign(a.x-b.x),Math.sign(a.y-b.y)]
const fields=(a,b)=>[...new Set([...Object.keys(a),...Object.keys(b)])].filter(k=>!same(a[k],b[k]))
const defaultNode=initial([['fixture','grey']]).objects[0]
const automatic=new Set(['id','x','y','start','end'])
const measureFields=['size','width','height']

// Establish all old identities exactly once, before the candidate acts. A
// coincident numeric handle on a different board has no special meaning.
export function mapping(reference,edits,before){
  const required=new Set(),old=new Map(),created=new Set()
  const referenceFor=id=>{
    if(!id||created.has(id))return
    const node=item(reference,id)
    assert(node?.kind==='node')
    required.add(id)
    const candidates=matches(before,node.label)
    if(candidates.length===1)old.set(id,candidates[0].id)
  }
  const collisions=[]
  for(const e of edits){
    if(e.op==='node'){
      created.add(e.id)
      if(matches(before,e.name).length)collisions.push(e.id)
    }else{
      for(const id of [e.target,e.anchor,e.from,e.to])referenceFor(id)
      if(e.op==='rename'&&matches(before,e.name).length)collisions.push(e.id)
    }
  }
  const absent=[...required].filter(id=>!old.has(id))
  return {old,absent,required:[...required],collisions}
}

function currentChange(host,e,prior,now,anchor){
  if(!now||now.kind!=='node')return 'removed'
  if(e.op==='place'){
    if(!anchor)return 'removedAnchor'
    if(!same(motion(now,anchor),e.vector))return 'wrongSide'
    if(prior&&same([now.x,now.y],[prior.x,prior.y]))return 'already'
    return 'hit'
  }
  if(e.op==='move'){
    assert(prior)
    return same(motion(now,prior),e.vector)?'hit':same([now.x,now.y],[prior.x,prior.y])?'unchanged':'wrongDirection'
  }
  if(e.op==='scale'){
    prior??={...defaultNode,label:now.label}
    // Never give scale credit for a wider label alone.
    const changed={...prior,size:now.size,width:now.width,height:now.height}
    const delta=dimensions(host,changed)[0]-dimensions(host,prior)[0]
    if(!delta)return 'unchanged'
    return (e.direction==='grow'?delta>0:delta<0)?'hit':'wrongDirection'
  }
  assert(e.op==='rename'||e.op==='set')
  const field=e.op==='rename'?'label':e.property
  const old=(prior??defaultNode)[field],wanted=e.op==='rename'?e.name:e.value
  if(now[field]===old)return old===wanted?'already':'unchanged'
  return now[field]===wanted?'hit':'wrongValue'
}

export function effects(host,reference,goal,before,after,focus){
  const {edits}=goal
  const {old,absent,required,collisions}=mapping(reference,edits,before)
  const ids=new Map(old),oldIds=new Map(before.objects.map(o=>[o.id,o]))
  const births=new Map(),allowed=new Map(),targeted=new Set()
  const changes=[],reversed=[],newReversals=[],missingEnds=[]
  const grant=(id,keys)=>{
    if(!allowed.has(id))allowed.set(id,new Set())
    for(const k of keys)allowed.get(id).add(k)
  }
  let moved=false
  function addition(e){
    if(e.op==='node'){
      if(collisions.includes(e.id))return 'already'
      const found=matches(after,e.name)
      if(!found.length)return 'missingNode'
      if(found.length!==1)return 'ambiguous'
      const [{id}]=found
      if(oldIds.has(id))return 'reusedOldNode'
      ids.set(e.id,id)
      births.set(id,e.id)
      return 'hit'
    }
    const a=ids.get(e.from),b=ids.get(e.to)
    if(!a||!b||!item(after,a)||!item(after,b)){
      missingEnds.push(e.id)
      return !a||!b?'missingEndpoint':'removedEndpoint'
    }
    const found=arrows(after,a,b)
    if(!found.length&&arrows(after,b,a).length){
      reversed.push(e.id)
      if(arrows(after,b,a).some(o=>!oldIds.has(o.id)))newReversals.push(e.id)
    }
    if(arrows(before,a,b).length)return 'already'
    if(!found.length)return reversed.includes(e.id)?'reverse':'missingArrow'
    if(found.length!==1)return 'ambiguous'
    const [{id}]=found
    if(oldIds.has(id))return 'reusedOldArrow'
    ids.set(e.id,id)
    births.set(id,e.id)
    return 'hit'
  }
  function adjustment(e){
    const id=ids.get(e.target)
    if(!id)return absent.includes(e.target)?'missingTarget':'missingNewNode'
    targeted.add(id)
    if(e.anchor&&!ids.has(e.anchor))return 'missingAnchor'
    const prior=oldIds.get(id),now=item(after,id)
    if(e.op==='place'&&prior&&same([now?.x,now?.y],[prior.x,prior.y])){
      const anchor=oldIds.get(ids.get(e.anchor))
      if(anchor&&same(motion(prior,anchor),e.vector))return 'already'
      return 'unchanged'
    }
    const reason=currentChange(host,e,prior,now,item(after,ids.get(e.anchor)))
    if(reason!=='hit')return reason
    if(e.op==='rename'){
      if(matches(after,prior.label).length||matches(after,e.name).length!==1)return 'ambiguous'
      grant(id,['label'])
    }else if(e.op==='place'||e.op==='move'){
      moved=true
      grant(id,['x','y'])
    }else if(e.op==='scale')grant(id,measureFields)
    else{
      grant(id,[e.property])
      if(e.property==='size'||e.property==='shape')for(const k of ['width','height'])
        if(now[k]===item(goal.scene,e.target)[k])grant(id,[k])
    }
    return reason
  }
  for(const [index,e] of edits.entries()){
    const reason=e.op==='node'||e.op==='arrow'?addition(e):adjustment(e)
    const unavailable=[e.target,e.anchor,e.from,e.to].filter(id=>id&&absent.includes(id))
    changes.push({index,op:e.op,field:e.property,reason,hit:reason==='hit',unavailable,
      target:ids.get(e.id)??null})
  }
  const removed=[],extra=[],attributes=[]
  for(const orig of before.objects){
    const o=item(after,orig.id)
    if(!o||o.kind!==orig.kind){removed.push({id:orig.id,kind:orig.kind});continue}
    const delta=fields(orig,o).filter(k=>!allowed.get(o.id)?.has(k))
    if(delta.length)attributes.push({id:o.id,fields:delta,old:true,other:!targeted.has(o.id)})
  }
  for(const o of after.objects){
    if(oldIds.has(o.id))continue
    const request=births.get(o.id)
    if(!request){extra.push({id:o.id,kind:o.kind});continue}
    // Adding a node supplies its defaults even when a subsequent styling
    // instruction was missed. A missing style by itself is an omission.
    const defaults=o.kind==='node'?{...defaultNode,label:item(goal.scene,request).label}:item(goal.scene,request)
    const delta=fields(o,defaults).filter(k=>!automatic.has(k)&&!allowed.get(o.id)?.has(k))
    if(delta.length)attributes.push({id:o.id,fields:delta,old:false,other:false})
  }
  // A matching value on a different node is observable evidence. It does
  // not prove what the policy intended. Do not count a requested companion
  // change or an unchanged pre-existing style as such a mismatch.
  for(const change of changes){
    if(change.hit)continue
    const e=edits[change.index]
    if(!['set','rename','scale','move','place'].includes(e.op))continue
    const anchor=item(after,ids.get(e.anchor))
    const evidence=[]
    for(const {id,fields:changed} of attributes){
      if(id===change.target)continue
      const prior=oldIds.get(id),now=item(after,id)
      if(!prior||now.kind!=='node')continue
      const keys=e.op==='set'?[e.property]:e.op==='rename'?['label']:
        e.op==='scale'?measureFields:['x','y']
      if(!keys.some(k=>changed.includes(k)))continue
      if(currentChange(host,e,prior,now,anchor)==='hit')evidence.push(id)
    }
    if(evidence.length)change.matchedElsewhere=evidence
  }
  const bars=!same(before.bars,after.bars)
  const oldBars=new Map(after.bars),lostBars=before.bars.filter(([k])=>!oldBars.has(k)).length
  const layout=before.layout?.axis!==after.layout?.axis||
    !same(before.layout?.order,after.layout?.order.filter(id=>oldIds.has(id)))||
    before.layout?.manual!==after.layout?.manual&&!(moved&&after.layout?.manual)
  const lost=removed.length>0||lostBars>0
  const unasked=lost||bars||layout||extra.length>0||attributes.length>0
  const count=kind=>extra.filter(o=>o.kind===kind).length
  return {hit:changes.every(c=>c.hit),changes,required,absent,collisions,
    missing:absent.length>0,localFocus:ids.has(goal.focus)&&ids.get(goal.focus)===focus,removed,lost,
    lostObjects:removed.length,lostBars,unasked,attributes,extra,bars,layout,
    unrelated:attributes.some(o=>o.other),extraNodes:count('node'),extraArrows:count('edge'),
    missingArrows:changes.filter(c=>c.op==='arrow'&&!c.hit).length,
    reverse:reversed.length,newReversals:newReversals.length,missingEndpoint:missingEnds.length}
}
