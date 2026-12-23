import assert from 'node:assert/strict'
import {literalSpans} from '../../../../../../wireVM-webmeet/tools/simulation/spans132/literals.mjs'
import {handle} from '../../../../../../wireVM-webmeet/wireVMTools/common/wires.mjs'

const key=value=>'literal.'+handle(value)
const unique=arr=>[...new Set(arr)].sort()
const add=(o,k,n=1)=>{o[k]=(o[k]??0)+Number(n)}
const group=(o,k)=>o[k]??={}
const fields=['letterCase','plusFlags','plusGeometry']

// Equality on the complete SOP value. No tokenization or language test.
export function letterCase(value){
  const low=value.toLowerCase(),up=value.toUpperCase()
  if(up===low)return 'uncased'
  if(value===up)return 'upper'
  if(value===low)return 'lower'
  const first=Array.from(value)[0]
  return first===first.toUpperCase()&&first!==first.toLowerCase()?'mixedUpperStart':'mixedOtherStart'
}

export function signature(name,spans,entries){
  const windows=spans.map(([a,b])=>entries.slice(a,b))
  const shape=letterCase(name)
  const flags=unique(windows.map(w=>w.length===1&&w[0].literal?w[0].literal:
    w.some(v=>v.literal)?'containsLiteral':'plain'))
  const flag=flags.length?flags.join('+'):'unobserved'
  const geometry=unique(windows.map(w=>w.map(v=>letterCase(v.value)).join('.')))
  const plusFlags=shape+'/'+flag
  return {letterCase:shape,flag,plusFlags,plusGeometry:plusFlags+'/'+geometry.join('|')}
}

export function alternatives(available,regions,requested){
  const titleIds=new Map(requested.map((g,i)=>[g.name,i]))
  const {names,direct}=available
  const source=regions.flat()
  const wanted=new Set([...names].map(key))
  const {spans}=literalSpans(regions.map(sourceOrder=>({sourceOrder})),wanted)
  const bins=Object.fromEntries(fields.map(f=>[f,new Map()]))
  const rows=[...names].map(name=>{
    assert(direct.has(name))
    const goal=titleIds.get(name)??-1,features=signature(name,spans.get(key(name))??[],source)
    for(const field of fields){
      const groups=bins[field],tag=features[field]
      if(!groups.has(tag))groups.set(tag,{requested:0,others:0})
      const n=groups.get(tag)
      if(goal>=0)n.requested++
      else n.others++
    }
    return {name,goal,features}
  })
  for(const r of rows)r.bins=Object.fromEntries(fields.map(f=>[f,bins[f].get(r.features[f])]))
  return rows
}

function countCandidate(o,r){
  add(o,'candidates')
  const hit=r.goal>=0
  add(o,hit?'requested':'others')
  add(group(o,hit?'requestedCase':'otherCase'),r.features.letterCase)
  add(group(o,hit?'requestedFlag':'otherFlag'),r.features.flag)
  for(const k of fields){
    const j=group(o,k),n=r.bins[k]
    if(hit){
      add(j,'mixedWithOther',n.others>0)
      add(j,'requestedOnly',!n.others)
      add(j,'unique',!n.others&&n.requested===1)
    }else add(j,'mixedWithRequested',n.requested>0)
  }
}

function countAttempt(o,r,anyRequested,selected){
  add(o,'attempts')
  if(!r){
    add(o,'outsideCurrent')
    return
  }
  add(o,r.goal>=0?'requested':'others')
  add(group(o,r.goal>=0?'requestedCase':'otherCase'),r.features.letterCase)
  if(r.goal>=0)return
  if(!anyRequested){
    add(o,'noRequestedInPart')
    return
  }
  add(o,'otherWithOffer')
  add(o,'correctedToRequested',selected)
  for(const key of fields){
    const j=group(o,key)
    add(j,'otherSameClassAsRequested',r.bins[key].requested>0)
    add(j,'otherDifferentFromAllRequested',!r.bins[key].requested)
  }
}

export function observed(o,a,x,run,projection){
  const compact={id:a.id,status:x.disposition}
  add(o,'assignments')
  if(!x.observed)return compact
  add(o,'observed')
  for(const [i,t] of x.titles.entries()){
    const c=group(group(o,'titles'),letterCase(a.goals[i].name))
    add(c,'observed')
    add(c,'current',!!t.current?.length)
    add(c,'local',!!t.active?.length)
    add(c,'chosen',!!t.picked.length)
    add(c,'corrected',!!t.corrected.length)
    add(c,'hit',t.hit)
  }
  if(projection.reason){
    add(o,'unknownProjection')
    compact.unknown=projection.reason
    return compact
  }
  assert.equal(x.signature,projection.signature)
  assert.equal(x.parts.length,projection.parts.length)
  compact.parts=[]
  for(const [j,p] of x.parts.entries()){
    const part=projection.parts[j],rset=alternatives(part,run.regions[j],a.goals)
    const lookup=new Map(rset.map(r=>[r.name,r]))
    const exact=rset.filter(r=>r.goal>=0)
    const proposals=p.attempts.map(at=>x.events[at])
    add(o,'parts')
    add(o,'publicOnly',part.direct.size-part.names.size)
    add(o,'requestedPublicOnly',p.offered.length-exact.length)
    assert.equal(exact.length,a.goals.filter((_,i)=>x.titles[i].current.includes(j)).length)
    const scope={}
    for(const r of rset){
      countCandidate(group(o,'all'),r)
      countCandidate(group(o,proposals.length?'withCall':'withoutCall'),r)
      countCandidate(scope,r)
    }
    const choices=[]
    for(const e of proposals){
      assert(!e.retry&&e.part===j)
      const r=lookup.get(e.choice.raw)
      const corrected=x.titles.some(t=>t.corrected.includes(e.at))
      const first=e.at===x.events.find(t=>t.choice&&!t.retry).at
      countAttempt(group(o,'selected'),r,!!exact.length,corrected)
      if(first)countAttempt(group(o,'first'),r,!!exact.length,corrected)
      choices.push({at:e.at,first,corrected,goal:r?.goal,shape:r?.features,matching:r?.bins})
    }
    compact.parts.push({part:j,scope,requested:exact.map(({goal,features,bins})=>[goal,features,bins]),choices})
  }
  return compact
}

export function countSource(o,q){
  add(o,'assignments')
  if(!q.whole?.sourceOrder){
    add(o,'noOrder')
    return
  }
  add(o,'withOrder')
  for(const w of q.whole.sourceOrder){
    add(o,'entries')
    add(group(o,'literal'),w.literal??'none')
    add(group(o,'letterCase'),letterCase(w.value))
  }
}
