// A read-only join of ordered graph goals, current SOP positions and retained evidence.
import assert from 'node:assert/strict'
import {isDeepStrictEqual as same} from 'node:util'
import {literalSpans} from '../../../../../../wireVM-webmeet/tools/simulation/spans132/literals.mjs'
import {ARROW,board,literal,trace} from '../first145/trace.mjs'
import {allocate,evidence,relation} from './match.mjs'

const sum=xs=>xs.reduce((n,x)=>n+Number(x),0)
const labelCount=(map,label)=>sum([...map.values()].map(v=>v===label))
const availability=(names,[a,b])=>Number(names.has(a))+Number(names.has(b))
const returned=(run,plan,q)=>!plan.text?'missingMessage':!q.whole?.syntax?'readingError':
  run.failure?run.reason:!run.invoked?'notInvoked':!run.scene?'missingScene':'observed'
const turnNames=labels=>!labels.length?'none':labels.includes(null)?'unknown':
  labels.includes(0)?'absent':labels.some(n=>n>1)?'repeat':'once'

export function assign(q,p,packet=0,offset=0){
  assert.equal(q.id,p.id)
  const before=new Set(board(q.scene).values())
  const all=p.arrows.flat(),unique=[...new Set(all)]
  const wanted=new Set(unique.map(literal))
  const order=q.whole?.sourceOrder
  const spans=order?.length?literalSpans([{sourceOrder:order}],wanted):null
  const seen=name=>spans?.length?spans.spans.get(literal(name))??[]:null
  const mentions=name=>seen(name)?.length??null
  const shared=name=>all.filter(k=>k===name).length>1
  const goals=p.arrows.map(([a,b],index)=>{
    const names=[a,b],intervals=names.map(seen),counts=names.map(mentions)
    const graph=names.map(shared),repeat=turnNames(counts)
    const first=repeat!=='once'?repeat:intervals[0][0][1]<=intervals[1][0][0]?'source':
      intervals[1][0][1]<=intervals[0][0][0]?'destination':'overlap'
    return {index,names,initial:availability(before,names),graph,
      share:graph.some(Boolean)?'shared':'independent',counts,repeat,first,
      reciprocal:p.arrows.some(([x,y])=>a===y&&b===x)}
  })
  return {id:p.id,family:p.family,program:p.program,packet,offset,kind:p.kind,graph:p.graph,
    teacher:!!p.teacher.whole,via:p.via,edits:p.edits,nodes:p.nodes,
    initialNodes:board(q.scene).size,initialObjects:q.scene.objects.length,
    size:!goals.length?'none':goals.length===1?'one':'several',
    setup:!goals.length?'none':goals.every(g=>g.initial===2)?'existing':
      goals.every(g=>g.initial===0)?'new':'mixed',
    graphNames:!goals.length?'none':all.some(shared)?'shared':'independent',
    textNames:turnNames(unique.map(mentions)),goals}
}

function result(q,p,run,grade){
  const original=new Map(q.scene.objects.map(o=>[o.id,o]))
  const scene=run.scene,map=new Map(scene.objects.map(o=>[o.id,o]))
  assert.equal(map.size,scene.objects.length)
  const now=board(scene)
  const removed=[],changed=[]
  for(const [id,o] of original){
    const actual=map.get(id)
    if(!actual||actual.kind!==o.kind)removed.push({id,kind:o.kind})
    else if(!same(o,actual))changed.push(id)
  }
  const fresh=scene.objects.filter(x=>!original.has(x.id))
  const added=fresh.filter(o=>o.kind==='node')
  const nodes=p.nodes.map(name=>added.some(o=>o.label===name))
  const expected=new Set(p.nodes)
  const extraLabels=added.filter(o=>!expected.has(o.label)).map(o=>o.label)
  const extraNodes=added.length-sum(nodes)
  const extraDuplicates=extraNodes-extraLabels.length
  const edges=fresh.filter(o=>o.kind==='edge').map(o=>{
    const labels=[now.get(o.start),now.get(o.end)]
    assert(labels.every(x=>typeof x==='string'))
    return {id:o.id,ids:[o.start,o.end],labels,self:o.start===o.end,identified:true,
      duplicate:labels.some(x=>labelCount(now,x)>1)}
  })
  const names=new Set(now.values())
  const final=p.arrows.map(([a,b])=>{
    const pair=([u,v])=>edges.some(o=>same(o.labels,[u,v]))
    const present=availability(names,[a,b]),hit=pair([a,b]),reverse=pair([b,a])
    const missing=[a,b].filter(k=>!names.has(k))
    return {present,hit,reverse,missing,duplicated:[a,b].some(k=>labelCount(now,k)>1)}
  })
  const lostBars=q.scene.bars.filter(([key])=>!new Map(scene.bars).has(key)).length
  const tally={nodeHits:sum(nodes),extraNodes,lostNodes:removed.filter(o=>o.kind==='node').length,
    lostEdges:removed.filter(o=>o.kind==='edge').length,lostObjects:removed.length,lostBars,
    changedObjects:changed.length,originalChanged:!!changed.length,lost:!!removed.length||!!lostBars,
    arrowHits:sum(final.map(e=>e.hit)),extraArrows:edges.length-sum(final.map(e=>e.hit)),
    missingEndpoint:sum(final.map(e=>e.present!==2)),reverse:sum(final.map(e=>!e.hit&&e.reverse)),
    missedWithBothPresent:sum(final.map(e=>!e.hit&&e.present===2))}
  if(grade){
    for(const [key,v] of Object.entries(tally))assert.equal(grade[key],v,p.id+' '+key)
    assert.deepEqual(grade.detail.node,nodes)
    assert.deepEqual(grade.detail.arrow,final.map(x=>x.hit))
    assert.deepEqual(grade.detail.absent,final.flatMap(({hit,missing,reverse},index)=>
      hit?[]:[{index,missing,reverse}]))
  }
  const absent=p.nodes.filter((_,i)=>!nodes[i])
  const bars=!same(q.scene.bars,scene.bars)
  const damage=tally.lost||tally.originalChanged||extraNodes>0||tally.extraArrows>0||bars
  return {edges,final,nodes:{absent,extraLabels,extraDuplicates,removed,changed},tally:{...tally,bars,
    missingNodes:absent.length,knownDamage:damage,extraDuplicates,wrongNewLabels:extraLabels.length,
    unchanged:same(q.scene,scene),partialHits:tally.arrowHits>0&&tally.arrowHits<p.arrows.length,
    allArrows:p.arrows.length>0&&tally.arrowHits===p.arrows.length}}
}

function intervention(events,run){
  for(const [index,t] of events.entries()){
    const resolved=run.steps[t.part].receipts?.find(x=>x.position===t.position)?.resolution
    if(t.overrode||resolved?.decision==='ask'||t.lookup?.altered||t.lookup?.scopeFallback||
        t.lookup?.indirect||t.arrow&&t.effect&&!same(t.arrow.ids,t.effect.ids))
      return {index,part:t.part,position:t.position,type:t.type,overrode:t.overrode,rule:resolved?.rule,
        decision:resolved?.decision,indirect:t.lookup?.indirect,changedLookup:t.lookup?.altered,
        raw:t.lookup?.key??t.arrow?.ids,confirmed:t.lookup?.confirmed?.id??t.effect?.ids}
  }
  return null
}

function proposals(q,p,run){
  const available=Array.isArray(run.steps)&&run.steps.length>0&&run.steps.every(x=>Array.isArray(x.calls))
  const log=available?trace(q,p,run):{events:[],parts:[],incomplete:[],uncertain:[[null,null,'noTrace']]}
  const {events,parts,incomplete,uncertain}=log
  const arrows=[],effects=[]
  for(const [index,t] of events.entries()){
    const where={index,part:t.part,position:t.position,type:t.type}
    if(t.arrow){
      const changed=t.effect?!same(t.arrow.ids,t.effect.ids):null
      arrows.push({...where,...evidence(t.arrow),direction:t.arrow.direction,status:t.status,issue:t.issue,
        retry:t.retry,rolledBack:t.rolledBack,prior:t.prior,overrode:t.overrode,changed,
        view:t.effect?.ids,viewDirection:t.effect?.direction,preceding:t.preceding})
    }
    if(t.effect&&!t.rolledBack)
      effects.push({...where,...evidence(t.effect),id:t.effect.id,direction:t.effect.direction})
  }
  const choices=arrows.filter(x=>!x.retry)
  const unlinked=incomplete.filter(x=>x.type===ARROW).length+Number(!available)
  const missingViews=uncertain.filter(x=>x[2]==='unlinkedEffect').length
  const firstLookup=events.findIndex(x=>x.lookup),firstFailure=events.findIndex(x=>x.issue||x.rolledBack)
  const firstCorrection=intervention(events,run)
  const interventionCount=events.filter(x=>x.overrode).length
  const failedArrow=choices.filter(x=>x.issue).length
  const pivot=choices[0]
  return {available,parts,incomplete,uncertain,arrows,choices,effects,unlinked,missingViews,
    first:{operation:events[0]?.type,lookup:firstLookup<0?null:{index:firstLookup,...events[firstLookup].lookup},
      failure:firstFailure<0?null:{index:firstFailure,type:events[firstFailure].type},
      correction:firstCorrection,proposal:pivot?.index??null,retained:effects[0]?.index??null},
    tallies:{traceMissing:Number(!available),uncertain:uncertain.length,rawArrows:arrows.length,
      retries:arrows.length-choices.length,choices:choices.length,refusedArrows:failedArrow,
      self:choices.filter(x=>x.self).length,refusedSelf:choices.filter(x=>x.self&&x.issue).length,
      rolledBack:choices.filter(x=>x.rolledBack).length,retainedViews:effects.length,
      firstSelf:!!pivot?.self,firstRefused:!!pivot?.issue,
      interventionCount,indirectLookups:events.filter(x=>x.lookup?.indirect).length,
      alteredLookups:events.filter(x=>x.lookup?.altered).length,firstIntervention:!!firstCorrection,
      earlierIntervention:!!pivot&&!!firstCorrection&&firstCorrection.index<pivot.index,
      changedArrow:choices.filter(x=>x.changed).length,
      viewGained:choices.filter(x=>x.changed&&!x.rolledBack&&!goal(x.direction)&&goal(x.viewDirection)).length,
      viewLost:choices.filter(x=>x.changed&&!x.rolledBack&&goal(x.direction)&&!goal(x.viewDirection)).length,
      firstRequested:!!pivot&&goal(pivot.direction),firstEffectRequested:!!effects[0]&&goal(effects[0].direction),
      refusedCalls:events.filter(x=>x.issue).length+incomplete.filter(x=>x.issue).length}}
}
const goal=x=>x==='goal'||x==='bothDirections'

function assignEdge(g,p,t,raw,view,final,seen){
  const i=g.index,r=raw.items[i],v=view.items[i],f=final.items[i],e=seen.final[i]
  assert.equal(e.hit,f.kind==='correct')
  const first=t.choices[0]
  const candidates=r.options.filter(k=>k>=0).map(k=>t.choices[k])
  const direct=t.choices.filter(x=>relation(g.names,x)==='correct')
  const opposite=t.choices.filter(x=>relation(g.names,x)==='reversed')
  return {...e,proposed:r,retained:v,delivered:f,
    first:first?(relation(g.names,first,p.arrows.length===1)??(first.identified?'unrelated':'unresolved')):
      t.unlinked?'unresolved':'noAttempt',
    firstDirect:direct[0]?.index??null,direct:direct.length,opposite:opposite.length,
    exactRefusals:direct.filter(x=>x.issue).length,refusedPossible:candidates.some(x=>x.issue),
    refusedCertain:!r.options.includes(-1)&&candidates.length>0&&candidates.every(x=>x.issue),
    assignedIntervention:candidates.some(x=>x.overrode||x.changed),
    selfOverlap:t.choices.filter(x=>x.self&&x.identified&&g.names.includes(x.labels[0])).length,
    finalClass:e.hit?'correct':e.missing.length?'missingName':e.reverse?'reversePresent':'missWithBoth'}
}

export function measure(q,p,assignment,run,grade=null){
  const status=returned(run,p,q),observed=status==='observed'
  if(grade){
    assert.equal(status,grade.status)
    assert.equal(observed,grade.observed)
    assert.equal(!!run.invoked,grade.invoked)
  }
  if(!observed)return {status,observed,invoked:!!run.invoked,edges:assignment.goals.map(()=>null)}
  const seen=result(q,p,run,grade)
  const t=proposals(q,p,run)
  const raw=allocate(p.arrows,t.choices,{proposal:true,unlinked:t.unlinked})
  const view=allocate(p.arrows,t.effects,{unlinked:t.missingViews})
  const final=allocate(p.arrows,seen.edges)
  const edges=assignment.goals.map(g=>assignEdge(g,p,t,raw,view,final,seen))
  const {choices,unlinked,missingViews,tallies,...witness}=t
  const question=!!(run.pending||run.clarification||run.question||run.steps?.some(s=>s.interviewQuestion||
    s.receipts?.some(r=>r.status==='question'||r.resolution?.decision==='ask')||
    s.observations?.some(w=>w.type==='draw.pending')))
  const refusedCalls=run.steps?.reduce((n,s)=>n+(s.receipts??[]).filter(x=>x.issue).length,0)
  const inherited=grade?Object.fromEntries(['completeSemantic','completeStrict','unasked','blocked',
    'lossAfterRefusal','prompted','exactBoard','semantic','strict','styleHits','askedToResolve','acknowledged']
    .map(k=>[k,grade[k]])):{}
  const tally={...seen.tally,...tallies,refusedCalls,question,failed:!!run.error,partial:!!run.partial,
    clean:!!run.clean,...inherited}
  if(grade){
    for(const k of ['question','refusedCalls','failed','partial','clean','unchanged','allArrows'])
      assert.equal(tally[k],grade[k],p.id+' '+k)
    assert(!tally.knownDamage||grade.unasked)
  }
  return {status,observed,invoked:true,tally,edges,initial:raw.counts,committed:view.counts,
    final:final.counts,unallocated:[raw.unused,view.unused,final.unused],nodes:seen.nodes,
    boardEdges:seen.edges,...witness}
}
