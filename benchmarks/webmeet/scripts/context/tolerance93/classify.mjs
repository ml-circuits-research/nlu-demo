// A descriptive view of saved end states only. Execution, effects and
// visitor interpretations keep their own independent grades.
import {isDeepStrictEqual as same} from 'node:util'
import assert from 'node:assert/strict'

const byId=s=>new Map(s.objects.map(o=>[o.id,o]))
const nodes=s=>s.objects.filter(o=>o.kind==='node')
const edges=s=>s.objects.filter(o=>o.kind==='edge')
const keys=(...objects)=>new Set(objects.flatMap(Object.keys))
const automatic=new Set(['id','x','y'])
const tip=new Set(['id','start','end'])

export function classify(row){
  const {before,expected,scene}=row
  const old=byId(before),goal=byId(expected),out=byId(scene)
  const deleted=[],unasked=[],touched=[],wrong=[],reversed=[],uncertainNames=[]
  const exact=same(expected,scene)
  assert.equal(exact,row.exact)
  assert.equal(row.hits.length,row.effects.length)
  // An initial board can contain existing edges. Never match a lost edge
  // with a visually similar new one.
  const alias=new Map()
  for(const [id,a] of old){
    alias.set(id,id)
    const b=goal.get(id),c=out.get(id)
    assert.equal(a.kind,b?.kind,'Only requests preserving initial objects are in this suite')
    if(a.kind!==c?.kind){
      deleted.push(id)
      unasked.push(id+'.removed')
      continue
    }
    for(const key of keys(a,b,c)){
      if(same(c[key],a[key]))continue
      const path=id+'.'+key
      if(same(a[key],b[key]))unasked.push(path)
      else{
        touched.push(path)
        if(!same(c[key],b[key]))wrong.push(path)
      }
    }
  }
  const wanted=nodes(expected).filter(o=>!old.has(o.id))
  const free=new Set(nodes(scene).filter(o=>!old.has(o.id)))
  const pair=(w,o)=>{
    assert(free.delete(o))
    alias.set(w.id,o.id)
    touched.push(o.id+'.created')
    if(o.label!==w.label)uncertainNames.push({slot:w.id,object:o.id,expected:w.label,observed:o.label})
    // New items inherit neutral properties. A later requested change can
    // leave them at their default, or give the wrong value (a slip).
    const neutral=nodes(before)[0]
    for(const k of keys(o,w)){
      if(automatic.has(k)||k==='label'||same(o[k],w[k]))continue
      const field=o.id+'.'+k
      if(neutral&&same(w[k],neutral[k]))unasked.push(field)
      else if(!neutral||!same(o[k],neutral[k]))wrong.push(field)
    }
  }
  for(const w of wanted){
    const o=[...free].find(o=>o.label===w.label)
    if(o)pair(w,o)
  }
  for(const w of wanted)if(!alias.has(w.id)&&free.size)pair(w,free.values().next().value)
  for(const o of free)unasked.push(o.id+'.added')
  const proposed=new Set(edges(scene).filter(o=>!old.has(o.id)))
  const slots=new Set(edges(expected).filter(o=>!old.has(o.id)))
  for(const reverse of [false,true]){
    for(const e of slots){
      const start=alias.get(reverse?e.end:e.start),end=alias.get(reverse?e.start:e.end)
      const edge=[...proposed].find(o=>o.start===start&&o.end===end)
      if(!edge)continue
      proposed.delete(edge)
      slots.delete(e)
      touched.push(edge.id+'.connected')
      if(reverse)reversed.push(edge.id)
      for(const k of keys(edge,e))if(!tip.has(k)&&!same(e[k],edge[k]))unasked.push(edge.id+'.'+k)
    }
  }
  for(const e of proposed)unasked.push(e.id+'.edge')
  for(const o of scene.objects)if(!old.has(o.id)&&!['edge','node'].includes(o.kind))
    unasked.push(o.id+'.'+o.kind)
  if(!same(scene.bars,before.bars))unasked.push('bars')
  const order=s=>s.layout.order.filter(id=>old.has(id))
  if(scene.layout.axis!==before.layout.axis||scene.layout.manual!==before.layout.manual||
     !same(order(scene),order(before)))unasked.push('layout')
  const visualExact=exact||(!row.effects.length&&!unasked.length&&!touched.length)
  const outcome=unasked.length?'unasked':visualExact?'exact':touched.length?'slip':'ignored'
  if(exact)assert.equal(outcome,'exact')
  return {id:row.id,effects:row.effects.length,hits:row.hits.filter(Boolean).length,execution:row.success,
    exact,visualExact,outcome,touched,deleted,unasked,reversed,uncertainNames,wrong}
}

export function summarize(rows){
  const n=test=>rows.filter(test).length
  const category=key=>n(r=>r.outcome===key)
  const exact=category('exact'),slip=category('slip'),ignored=category('ignored'),unasked=category('unasked')
  assert.equal(rows.length,exact+slip+ignored+unasked)
  const slips=predicate=>n(r=>r.outcome==='slip'&&predicate(r))
  return {n:rows.length,execution:n(r=>r.execution),exactScene:n(r=>r.exact),exact,slip,acceptable:exact+slip,
    ignored,unasked,removed:n(r=>r.deleted.length),uncertainNewNames:n(r=>r.uncertainNames.length),
    reversals:n(r=>r.reversed.length),slipsWithReversal:slips(r=>r.reversed.length),
    slipsWithUncertainName:slips(r=>r.uncertainNames.length),slipsWithoutCompleteEffect:slips(r=>!r.hits),
    slipsWithMostMissing:slips(r=>2*r.hits<r.effects),incidentalOnly:n(r=>r.visualExact&&!r.exact)}
}
