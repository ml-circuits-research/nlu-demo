// Aggregate by the original assignment. The independent unit for a pair
// transition is a pair with a returned outcome on all four recordings.
import assert from 'node:assert/strict'

export const stages=['repair112','contrast138']
const add=(group,key,n=1)=>{group[key]=(group[key]??0)+Number(n)}
const every=f=>Object.fromEntries(stages.map(k=>[k,f(k)]))
const label=b=>b?'yes':'no'
const replay=r=>r.phase??'verified'

export function dimensions(p,syntax){
  const l=p.provenance,x=p.exposure
  const flags={publicMatch:!!x.public.length,priorText:!!x.priorText.length,
    retainedText:!!x.retainedText.length,retainedNormalized:!!x.retainedNormalized.length,
    priorPhysical:!!x.priorPhysical.length,retainedPhysical:!!x.retainedPhysical.length,
    priorFamily:x.priorThemeRows>0}
  flags.lexical=flags.priorText||flags.retainedText||flags.retainedNormalized
  flags.physical=flags.priorPhysical||flags.retainedPhysical
  return {operation:l.operation,category:l.category,question:label(l.question),aside:l.aside,
    writer:l.writer,reference:l.references,order:l.orderCell,phase:replay(l),
    delivery:label(l.verified.delivered),quarantine:label(l.quarantine),
    negation:label(syntax.marked),scope:syntax.scope,
    ...Object.fromEntries(Object.entries(flags).map(([k,v])=>[k,label(v)]))}
}

const common=['operation','category','question','aside','writer','reference','order']
const keys=dimensions=>['all',...Object.entries(dimensions).map(([k,v])=>k+'/'+v)]
function pairDimensions(a,b){
  const fields={}
  for(const k of common){
    assert.equal(a[k],b[k],k)
    fields[k]=a[k]
  }
  for(const k of ['phase','negation','scope'])fields[k]=a[k]+'|'+b[k]
  for(const k of Object.keys(a))if(!(k in fields)){
    fields[k]=label(k==='delivery'?a[k]==='yes'&&b[k]==='yes':a[k]==='yes'||b[k]==='yes')
  }
  return fields
}

export function pairResult(edit,remark){
  if(!edit.observed||!remark.observed)return {observed:false}
  const a=edit.flags,b=remark.flags
  const x=a.cleanSuccess,y=b.cleanSuccess
  return {observed:true,flags:{
    both:x&&y,editOnly:x&&!y,remarkOnly:!x&&y,neither:!x&&!y,
    edit:x,remark:y,commandHit:a.correctCommand,commandExact:a.exactCommand,
    remarkPreserved:b.remarkPreserved,remarkAck:b.ackPreserved,
    commandError:!x,remarkChanged:b.changed,postRemarkChanged:b.postChanged,
    commandUnasked:a.unasked,remarkUnasked:b.unasked,anyUnasked:a.unasked||b.unasked,
    anyPostUnasked:a.postUnasked||b.postUnasked,loss:a.loss||b.loss,postLoss:a.postLoss||b.postLoss,
    prompted:a.prompted||b.prompted,anyBlocked:a.blockedByGate||b.blockedByGate
  }}
}

const transitions=['cleanSuccess','correctCommand','commandMiss','commandIgnored','commandError',
  'wrongTarget','wrongProperty','wrongValue','reversed','unasked','postUnasked','changed',
  'postChanged','unchanged','ackPreserved','unchangedUnacknowledged','loss','postLoss','question',
  'rejected','executionError','focusChanged','profileChanged']
function track(t,results,pair=false){
  add(t,'assigned')
  for(const k of stages){
    const r=results[k],s=t[k]??={}
    add(s,'observed',r.observed)
    if(!pair){
      add(s,'invoked',r.invoked)
      add(s.status??={},r.status)
    }
    if(!r.observed)continue
    for(const [metric,v] of Object.entries(r.flags)){
      assert.equal(typeof v,'boolean',metric)
      add(s,metric,v)
    }
    for(const [metric,v] of Object.entries(r.numbers??{}))add(s.totals??={},metric,v)
  }
  const [a,b]=stages.map(k=>results[k])
  add(t,'matched',a.observed&&b.observed)
  add(t,'dropped',a.observed&&!b.observed)
  add(t,'restored',!a.observed&&b.observed)
  add(t,'absentBoth',!a.observed&&!b.observed)
  if(!a.observed||!b.observed)return
  for(const k of pair?Object.keys(a.flags):transitions){
    if(!Object.hasOwn(a.flags,k))continue
    const f=(t.transitions??={})[k]??={both:0,repairOnly:0,contrastOnly:0,neither:0}
    add(f,a.flags[k]?(b.flags[k]?'both':'repairOnly'):(b.flags[k]?'contrastOnly':'neither'))
  }
}

export function summarize(rows){
  const grouped=new Map(),sides={edit:{},remark:{}},pairs={},blocks={},outcomes=[]
  const issues={teacher:{},...every(()=>({}))}
  for(const r of rows){
    const entry=grouped.get(r.pair)??{}
    assert(!entry[r.kind])
    entry[r.kind]=r
    grouped.set(r.pair,entry)
    for(const k of keys(r.dimensions))track(sides[r.kind][k]??={},r)
    for(const family of r.blockedBy)add(blocks,family)
    if(r.teacherError)add(issues.teacher,r.teacherError)
    for(const k of stages){
      const s=r[k]
      if(s.error)add(issues[k],s.error)
      for(const e of s.errors??[])add(issues[k],e)
    }
  }
  for(const [pair,{edit:a,remark:b}] of grouped){
    assert(a&&b&&a.twin===b.id&&b.twin===a.id&&a.packet===b.packet)
    const dimensions=pairDimensions(a.dimensions,b.dimensions)
    const result=every(k=>pairResult(a[k],b[k]))
    for(const key of keys(dimensions))track(pairs[key]??={},result,true)
    outcomes.push({pair,edit:a.id,remark:b.id,packet:a.packet,dimensions,...result})
  }
  return {sides,pairs,issues,blocks,outcomes}
}
