// Development-only analysis of archived calls. Never load a model or regrade a scene.
// From nlu-demo run node benchmarks/webmeet/scripts/context/decomposition90/structure.mjs
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync,gzipSync} from 'node:zlib'
import {syntaxCircuits} from '../../../../../../wireVM-webmeet/models/common/circuits.mjs'
import {sentences} from '../../../../../../wireVM-webmeet/models/common/training/translate.mjs'

const root=new URL('../../../results/context/decomposition90/',import.meta.url)
const read=path=>readFileSync(new URL(path,root))
const sha=bytes=>createHash('sha256').update(bytes).digest('hex')
const engine=new URL('../../../../../../wireVM-webmeet/models/common/',import.meta.url)
const projection=sha(readFileSync(new URL('circuits.mjs',engine)))
const translate=sha(readFileSync(new URL('training/translate.mjs',engine)))
const bins=values=>{
  const counts={}
  for(const key of values)counts[key]=(counts[key]??0)+1
  return counts
}
const count=(rows,condition)=>rows.filter(condition).length
const sum=(rows,fn)=>rows.reduce((n,row)=>n+fn(row),0)
const clause=w=>w.type==='syntax.clause'
const form=w=>w.slots.find(([role])=>role==='form')?.[2]
const finite=w=>clause(w)&&form(w)!=='nonfinite'
const mode=w=>form(w)==='imperative'||form(w)==='interrogative'
const references=w=>w.slots.filter(([,kind])=>kind==='ref')
const description=w=>clause(w)?form(w):w.type
const width=t=>t.last-t.first+1
const outcome=r=>({success:r.success,hits:r.hits,exact:r.exact,clean:r.clean,
  failure:r.failure??null,unexpected:r.unexpected.length>0,steps:r.steps.length,changed:r.changed})
const variants=['whole','circuits','oracle']
const sources={}
function archive(suite,name){
  const stem=(name==='reader'?'reader':'order74/'+name)+'/'+suite
  const bytes=gunzipSync(read(stem+'.jsonl.gz'))
  const meta=JSON.parse(read(stem+'.json'))
  assert.equal(meta.suite,suite)
  assert.equal(sha(bytes),meta.raw)
  const rows=bytes.toString().trimEnd().split('\n').map(JSON.parse)
  assert.equal(rows.length,100)
  assert.equal(new Set(rows.map(r=>r.id)).size,rows.length)
  return {meta,rows}
}

// Connected paths witness why a cut cannot sever a component. The exceptions
// correspond to the two severable links in the archived projection.
function topology(origin){
  const byId=new Map(origin.map(w=>[w.id,w]))
  const owned=new Set(origin.flatMap(w=>references(w).map(t=>t[2])))
  const heads=w=>references(w).filter(t=>t[0]==='conjunct').map(t=>byId.get(t[2]))
  const loose=new Set(origin.filter(w=>w.type==='syntax.coordination'&&!owned.has(w.id)&&
    heads(w).length>=2&&heads(w).every(finite)).map(w=>w.id))
  const edges=new Map(origin.map(w=>[w.id,[]]))
  function link(a,b,role){
    edges.get(a).push({to:b,role})
    edges.get(b).push({to:a,role})
  }
  for(const w of origin)if(!loose.has(w.id)){
    for(const [role,,id] of references(w)){
      if(role==='ellipsis'&&form(w)==='fragment'&&byId.get(id).slots.some(t=>t[0]==='verb'))continue
      link(w.id,id,role)
    }
  }
  const anchors=new Map(origin.map(w=>[w.id,[]]))
  for(const t of origin.sourceOrder)for(const id of t.wires){
    anchors.get(id).push(t)
    if(t.wires[0]!==id)link(t.wires[0],id,'shared coordinate')
  }
  // Multi-source breadth first search also finds bridges via unanchored relations.
  function witness(cut){
    const left=origin.filter(w=>anchors.get(w.id).some(t=>t.last<cut)).map(w=>w.id)
    const right=new Set(origin.filter(w=>anchors.get(w.id).some(t=>t.first>=cut)).map(w=>w.id))
    const queue=left.map(id=>({id,path:[description(byId.get(id))]}))
    const visited=new Set(left)
    for(const {id,path} of queue){
      if(right.has(id))return path
      for(const {to,role} of edges.get(id))if(!visited.has(to)){
        visited.add(to)
        queue.push({id:to,path:[...path,role,description(byId.get(to))]})
      }
    }
    return []
  }
  return (cut,start,end)=>{
    const anchored=(a,b)=>origin.filter(w=>finite(w)&&anchors.get(w.id).some(t=>a<=t.first&&t.last<b)).map(form)
    const left=anchored(start,cut),right=anchored(cut,end)
    const path=witness(cut)
    const reason=origin.filter(finite).length<2?'fewerThanTwoFinite':
      path.length===1?'straddlingWire':path.length?'joinedWires':
      !left.length||!right.length?'noLocalFiniteAnchor':'noCrossingPath'
    return {cut,reason,path,left,right}
  }
}

function alignment(proj,reading){
  const {origin,units,joins}=proj,coords=origin.sourceOrder
  const labels=new Map(units.flatMap((u,k)=>u.map(w=>[w.id,k])))
  const ids=coords.map(t=>labels.get(t.wires[0]))
  const spans=units.map((u,k)=>[ids.indexOf(k),ids.lastIndexOf(k)])
  const groups=units.map(u=>({
    forms:u.filter(clause).map(form),
    directive:u.some(w=>clause(w)&&mode(w)),imperative:u.some(w=>clause(w)&&form(w)==='imperative'),
    finite:u.filter(finite).length,
    roles:bins(u.flatMap(w=>references(w).map(t=>t[0])))
  }))
  const positions=[0]
  for(const part of reading.slices)positions.push(positions.at(-1)+part.sourceOrder.at(-1).last+1)
  assert.equal(positions.at(-1),coords.at(-1).last+1)
  const sameWidths=JSON.stringify(coords.map(width))===JSON.stringify(reading.slices.flatMap(t=>t.sourceOrder.map(width)))
  const gold=positions.slice(1,-1)
  for(const b of gold)assert(coords.some(t=>t.first===b))
  const cuts=spans.slice(1).map(([k],j)=>{
    const lo=coords[spans[j][1]].last+1,hi=coords[k].first
    assert(lo<=hi)
    const join=joins.filter(x=>x.units.includes(j)&&x.units.includes(j+1))
    const kinds=join.map(x=>x.ellipsis?'ellipsis':'coordination')
    const flag=!!coords[k].boundary&&!coords[k].literal
    const match=gold.filter(b=>lo<=b&&b<=hi)
    assert(match.length<=1)
    return {lo,hi,kinds,flag,matched:match[0]??null,
      basis:kinds.length?(flag?'linkAndBoundary':'link'):(flag?'boundary':'neither')}
  })
  const witness=topology(origin)
  const missed=gold.flatMap((b,j)=>cuts.some(t=>t.matched===b)?[]:[witness(b,positions[j],positions[j+2])])
  const extra=cuts.filter(t=>t.matched===null).length
  const shape=extra?(missed.length?'extraAndMissed':'extra'):(missed.length?'missed':'aligned')
  const directiveUnits=count(groups,g=>g.directive)
  const guards={
    twoDirectiveUnits:directiveUnits>=2,
    twoImperativeUnits:count(groups,g=>g.imperative)>=2,
    everyUnitDirective:groups.every(g=>g.directive),
    anyCoordinationOrEllipsis:cuts.some(t=>t.kinds.length),
    allCutsMarked:cuts.every(t=>t.kinds.length||t.flag),
    singleFiniteInEachUnit:groups.every(g=>g.finite===1)
  }
  return {shape,sameWidths,forms:origin.filter(clause).map(form),groups,directiveUnits,
    joins:joins.map(j=>({kind:j.ellipsis?'ellipsis':'coordination',units:j.units})),
    cuts,gold,missed,extra,guards}
}

// Keep postconditions and tool receipts separate. A final hit does not say
// which step achieved it. Never compare utterances, labels or argument hints.
// A unique property change or single expected edge supplies an address,
// independent of labels. Added IDs are only positional hints if earlier edits
// diverged. Never assume the current focus is the correct referent.
function expectedAddresses(run,kind){
  const nodes=run.expected.objects.filter(o=>o.kind==='node')
  if(kind==='arrow'){
    const edges=run.expected.objects.filter(o=>o.kind==='edge')
    if(edges.length===1)return [edges[0].start,edges[0].end]
  }
  if(kind==='colour'||kind==='size'){
    const old=run.before.objects.filter(o=>o.kind==='node')
    assert(old.length&&old.every(o=>o[kind]===old[0][kind]))
    const changed=nodes.filter(o=>o[kind]!==old[0][kind])
    if(changed.length===1)return [changed[0].id]
  }
  return []
}
function followups(run){
  return run.steps.slice(1).map((step,j)=>{
    const prev=run.steps[j],focus=prev.scene.objects.find(o=>o.id===prev.focus)
    const receipts=step.receipts??[]
    const searches=receipts.filter(r=>r.type==='tool.draw-find')
    const unresolved=searches.some(r=>r.status==='missing'||r.status==='ambiguous')
    const priorHold=run.hits.slice(0,j+1).every(Boolean)
    const previousClean=!prev.error&&!prev.partial&&!prev.interrupted
    const kind=run.effects[j+1][0],addresses=expectedAddresses(run,kind)
    return {step:j+2,kind,priorHold,previousClean,hit:run.hits[j+1],
      expectedSlots:addresses,priorSlot:focus?.id??null,slotOverlap:addresses.length?addresses.includes(focus?.id):null,
      priorFocus:focus?.kind??null,unresolved,
      lookups:searches.map(r=>({status:r.status,basis:r.basis??[],matchPrior:!!focus&&r.matches?.includes(focus.id)})),
      statuses:receipts.map(r=>[r.type,r.status])}
  })
}

function collect(suite){
  const file=read('../../../cases/context/decomposition90/'+suite+'.jsonl')
  const inputs=archive(suite,'reader')
  const cases=file.toString().trimEnd().split('\n').map(JSON.parse)
  assert.equal(sha(file),inputs.meta.cases)
  const runs=Object.fromEntries(variants.map(k=>[k,archive(suite,k)]))
  const {weights,runner,grader,rules}=runs.whole.meta
  sources[suite]={cases:inputs.meta.cases,reader:inputs.meta.reader,readings:inputs.meta.raw,
    weights,runner,grader,rules,raw:Object.fromEntries(variants.map(k=>[k,runs[k].meta.raw]))}
  for(const k of variants){
    const m=runs[k].meta
    assert.equal(m.variant,k)
    assert.equal(m.stage,'order74')
    assert.equal(m.cases,inputs.meta.cases)
    assert.equal(m.readings,inputs.meta.raw)
    assert.deepEqual(m.reader,inputs.meta.reader)
    assert.deepEqual([m.weights,m.runner,m.grader,m.rules],[weights,runner,grader,rules])
  }
  assert.equal(runs.circuits.meta.projection,projection)
  return inputs.rows.map((reading,i)=>{
    const {id,relation,effects,parts}=cases[i]
    assert.equal(id,reading.id)
    assert.equal(parts.length,reading.slices.length)
    const {original}=syntaxCircuits(sentences(reading.whole.syntax,reading.whole.sourceOrder))
    assert.equal(original.length,1)
    const structure=alignment(original[0],reading)
    const row={suite,id,relation:relation??suite,...structure,followups:{}}
    for(const k of variants){
      const run=runs[k].rows[i]
      assert.equal(id,run.id)
      assert.equal(effects.length,run.hits.length)
      if(!run.failure)assert.equal(run.steps.length,k==='whole'?1:k==='oracle'?parts.length:structure.groups.length)
      row[k]=outcome(run)
      if(!run.failure&&suite==='dependent'&&(k==='oracle'||k==='circuits'&&structure.shape==='aligned')){
        assert.equal(run.steps.length,effects.length)
        row.followups[k]=followups(run)
      }
    }
    return row
  })
}

function paired(rows){
  const gain=count(rows,r=>!r.whole.success&&r.circuits.success)
  const loss=count(rows,r=>r.whole.success&&!r.circuits.success)
  const delta=fn=>sum(rows,r=>fn(r.circuits)-fn(r.whole))
  return {messages:rows.length,gain,loss,
    lossesByOutcome:bins(rows.filter(r=>r.whole.success&&!r.circuits.success).map(r=>
      r.circuits.exact?'exactButUnclean':r.circuits.unexpected?'unexpected':'otherMismatch')),
    success:Object.fromEntries(variants.map(k=>[k,count(rows,r=>r[k].success)])),
    requestedDelta:delta(v=>v.hits.filter(Boolean).length),unexpectedDelta:delta(v=>+v.unexpected)}
}
function by(rows,key,report){
  return Object.fromEntries([...new Set(rows.map(key))].map(v=>[v,report(rows.filter(r=>key(r)===v))]))
}
function links(rows){
  const attempts=rows.flat()
  const prior=attempts.filter(f=>f.priorHold)
  const misses=prior.filter(f=>!f.hit),blocked=misses.filter(f=>f.unresolved)
  return {messages:rows.length,followups:attempts.length,allMisses:count(attempts,t=>!t.hit),
    earlierEffectsPresent:prior.length,misses:misses.length,unresolved:blocked.length,
    unresolvedWithPriorNode:count(blocked,t=>t.priorFocus==='node'),
    unresolvedWithPriorCleanNode:count(blocked,t=>t.priorFocus==='node'&&t.previousClean),
    unresolvedUniqueAddress:count(blocked,t=>t.slotOverlap!==null),
    unresolvedWithFocusInExpectedSlots:count(blocked,t=>t.slotOverlap),
    missKinds:bins(misses.map(f=>f.kind)),lookupStatusesOnMiss:bins(misses.flatMap(f=>f.lookups.map(x=>x.status))),
    lookupBasisOnMiss:bins(misses.flatMap(f=>f.lookups.flatMap(x=>x.basis)))}
}
function report(rows){
  const splits=rows.filter(r=>r.cuts.length)
  const cuts=rows.flatMap(r=>r.cuts),missing=rows.flatMap(r=>r.missed)
  const pairedSplits=paired(splits)
  const filters=Object.keys(rows[0].guards).map(k=>{
    const kept=paired(splits.filter(r=>r.guards[k]))
    return [k,{...kept,gainsForfeited:pairedSplits.gain-kept.gain,lossesAvoided:pairedSplits.loss-kept.loss}]
  })
  return {all:paired(rows),splits:pairedSplits,
    failures:rows.flatMap(r=>variants.filter(k=>r[k].failure).map(k=>[r.id,k,r[k].failure])),
    byAlignment:by(rows,r=>r.shape,paired),directiveUnitsInSplits:by(splits,r=>r.directiveUnits,paired),
    forms:bins(rows.flatMap(r=>r.forms)),joins:bins(rows.flatMap(r=>r.joins.map(t=>t.kind))),
    widthMismatches:rows.filter(r=>!r.sameWidths).map(r=>r.id),
    boundaries:{gold:sum(rows,r=>r.gold.length),projected:cuts.length,missed:missing.length,
      extra:sum(rows,r=>r.extra),matched:count(cuts,t=>t.matched!==null),
      support:by(cuts,t=>t.matched===null?'extra':'matched',a=>bins(a.map(t=>t.basis))),
      witnesses:bins(missing.map(t=>t.reason)),paths:bins(missing.map(t=>t.path.join(' / ')||'none')),
      noFiniteAnchorAtOneSide:count(missing,m=>!m.left.length||!m.right.length)},
    subsets:Object.fromEntries(filters),
    byRelation:by(rows,r=>r.relation,group=>({all:paired(group),aligned:paired(group.filter(r=>r.shape==='aligned')),
      ...Object.fromEntries(['circuits','oracle'].flatMap(k=>{
        const logs=group.map(r=>r.followups[k]).filter(Boolean)
        return logs.length?[[k,links(logs)]]:[]
      }))}))}
}

const suites=['controls','independent','dependent']
const rows=suites.flatMap(collect)
const records=rows.map(r=>JSON.stringify(r)+'\n').join('')
const summary={
  scope:'Development only. This analysis and all suites are seen. The analyst wrote the controls. No independent accuracy or policy estimate.',
  stage:'wireVSS order74 with frozen rVSS readings. All three variants share weights, rules and grader per suite.',
  method:[
    'Use source coordinates only. Match an author cut anywhere in the gap between units, including omitted coordination. No cut falls inside a coordinate.',
    'Two dependent readings regroup coordinates internally. Width totals agree and both are retained.',
    'A witness is one shortest connected path between opposing sides after excluding separable links. Multiple causes may coexist.',
    'Finite follows circuits.mjs and includes fragments. A directive unit contains an imperative or interrogative. These forms alone do not establish intent.',
    'Gain and loss count paired clean success flips from whole to circuits. Deltas count requested effects and messages with unexpected changes.',
    'Subsets describe observed split messages satisfying each structural condition. No variant was selected at runtime or rescored.',
    'Only aligned circuits and completed oracle runs are compared with dependent effects by position. Relation is a message label, not a per-step pronoun annotation.',
    'Misses condition on earlier effects holding in the final scene. This does not prove step order or that the previously focused node was intended.',
    'Address overlap counts an ID in one expected edge or a unique expected property change. Newly allocated IDs can diverge. Overlap alone does not establish intent.',
    'Unresolved means at least one missing or ambiguous lookup. Status and basis bins count individual lookup receipts on misses.'
  ],
  projection,translate,sources,raw:sha(records),
  suites:Object.fromEntries(suites.map(s=>[s,report(rows.filter(r=>r.suite===s))]))
}
const output=new URL('structure/',root)
mkdirSync(output,{recursive:true})
function preserve(name,bytes){
  const dest=new URL(name,output)
  if(existsSync(dest))assert.deepEqual(readFileSync(dest),Buffer.from(bytes))
  else writeFileSync(dest,bytes,{flag:'wx'})
}
preserve('records.jsonl.gz',gzipSync(records))
preserve('summary.json',JSON.stringify(summary,null,2)+'\n')
console.log(rows.length,'archived observations',summary.raw)

