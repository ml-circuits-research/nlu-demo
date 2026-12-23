// Score only archived predictions. No reader, policy or message inspection.
import assert from 'node:assert/strict'
import {isDeepStrictEqual as same} from 'node:util'
import {confirmModelReset} from '../../../../../docs/model-comparison/reset-consent.mjs'
import {compare} from '../stories35/effects.mjs'

function graph(scene){
  const map=new Map(scene.objects.map(o=>[o.id,o]))
  assert.equal(map.size,scene.objects.length)
  const key=o=>o.kind==='edge'?[map.get(o.start).label,map.get(o.end).label]:o.label
  const matches=(kind,name)=>scene.objects.filter(o=>o.kind===kind&&same(key(o),name))
  const focus=id=>id?[map.get(id).kind,key(map.get(id))]:null
  return {map,key,matches,focus}
}

const omit=new Set(['id','start','end','x','y'])
const fields=(a,b)=>[...new Set([...Object.keys(a),...Object.keys(b)])].filter(k=>!same(a[k],b[k]))
const old=s=>s.objects.map(o=>o.id)
const all=xs=>xs.every(Boolean)
const n=xs=>xs.filter(Boolean).length

export function effects(input,p,target,actual,focus){
  const before=input.scene
  const source=graph(before),want=graph(target),got=graph(actual)
  const removed=[],changed=[],extra=[],unaskedAttributes=[]
  const kept=new Set(old(before))
  for(const o of before.objects){
    const a=got.map.get(o.id)
    if(!a||a.kind!==o.kind)removed.push({id:o.id,kind:o.kind})
    else if(!same(o,a))changed.push({id:o.id,fields:fields(o,a)})
  }
  const fresh=(kind,name)=>got.matches(kind,name).filter(o=>!kept.has(o.id))
  const additions=actual.objects.filter(o=>!kept.has(o.id))
  const intended=new Map()
  const match=(kind,name)=>{
    const expected=want.matches(kind,name)
    assert.equal(expected.length,1)
    assert(!kept.has(expected[0].id))
    const delivered=fresh(kind,name)
    if(!delivered.length)return false
    // A duplicate is an extra object. Use the first occurrence only.
    intended.set(delivered[0].id,expected[0])
    return true
  }
  const node=p.nodes.map(label=>match('node',label))
  const arrow=p.arrows.map(pair=>match('edge',pair))
  const style=p.styles.map(({label,property})=>{
    const item=fresh('node',label)[0]
    const goal=want.matches('node',label)[0]
    return !!item&&item[property]===goal[property]
  })
  const absent=[]
  for(const [i,[from,to]] of p.arrows.entries()){
    if(arrow[i])continue
    const missing=[from,to].filter(label=>!got.matches('node',label).length)
    const reverse=fresh('edge',[to,from]).length>0
    absent.push({index:i,missing,reverse})
  }
  for(const o of additions){
    const goal=intended.get(o.id)
    if(!goal){extra.push({id:o.id,kind:o.kind,key:got.key(o)});continue}
    const unwanted=fields(o,goal).filter(k=>!omit.has(k)&&
      !(o.kind==='node'&&p.styles.some(s=>s.label===o.label&&s.property===k)))
    if(unwanted.length)unaskedAttributes.push({id:o.id,fields:unwanted})
  }
  const layout=actual.layout?.axis!==target.layout?.axis||actual.layout?.manual!==target.layout?.manual||
    !same(actual.layout?.order.filter(k=>source.map.has(k)),before.layout?.order)
  const bars=!same(before.bars,actual.bars)
  const lostBars=before.bars.filter(([key])=>!new Map(actual.bars).has(key)).length
  const lost=!!removed.length||!!lostBars
  const unasked=lost||!!changed.length||!!extra.length||!!unaskedAttributes.length||layout||bars
  const comparable=compare(actual,target,[])
  const exactBoard=same(actual,target)
  const focusOK=focus===p.expectedFocus
  const logicalFocus=same(want.focus(p.expectedFocus),got.focus(focus))
  const unchanged=same(before,actual)
  const hit=p.kind==='remark'?unchanged:all(node)&&all(arrow)&&all(style)
  const semantic=hit&&comparable.semantic&&!unasked
  const strict=exactBoard&&focusOK
  assert(!exactBoard||semantic,'Exact board must satisfy graph '+p.id)
  const blocked=absent.filter(a=>a.missing.length)
  return {hit,semantic,exactBoard,focusOK,strict,logicalFocus,coordinates:comparable.coordinates,
    unchanged,lost,unasked,layout,bars,originalChanged:!!changed.length,extraObjects:!!extra.length,
    extraRevision:actual.revision>target.revision,allNodes:!!node.length&&all(node),
    allArrows:!!arrow.length&&all(arrow),allStyles:!!style.length&&all(style),
    nodeHits:n(node),arrowHits:n(arrow),styleHits:n(style),lostObjects:removed.length,lostBars,
    lostNodes:removed.filter(o=>o.kind==='node').length,lostEdges:removed.filter(o=>o.kind==='edge').length,
    changedObjects:changed.length,extraNodes:extra.filter(o=>o.kind==='node').length,
    extraArrows:extra.filter(o=>o.kind==='edge').length,missingEndpoint:blocked.length,
    reverse:absent.filter(a=>a.reverse).length,missedWithBothPresent:absent.length-blocked.length,
    detail:{node,arrow,style,absent,removed,changed,extra,unaskedAttributes}}
}

export async function grade(input,p,target,r){
  const status=!p.text?'missingMessage':!input.whole?.syntax?'readingError':!r?'missingRun':
    r.failure?r.reason:!r.invoked?'notInvoked':!r.scene?'missingScene':'observed'
  const base={status,invoked:!!r?.invoked,observed:status==='observed',available:!!input.whole?.syntax}
  if(!base.observed)return {...base,error:r?.failure??r?.error??input.whole?.error}
  const trace=r.steps.flatMap(s=>s.calls)
  const receipts=r.steps.flatMap(s=>s.receipts??[])
  const calls=trace.map(({type,args})=>({type,args}))
  const rawExact=same(calls,p.expectedCalls)
  const issued=r.steps.some(s=>s.observations?.some(o=>o.type==='draw.pending')||
    s.receipts?.some(t=>t.status==='question'))
  const askedToResolve=receipts.some(t=>t.resolution?.decision==='ask')
  const profileQuestion=!!r.question||r.steps.some(s=>!!s.interviewQuestion)
  const question=!!r.pending||!!r.clarification||issued||askedToResolve||profileQuestion
  const acknowledged=r.steps.some(s=>!s.error&&s.calls.some((c,i)=>c.type==='tool.dialog-reply'&&
    c.args.choice==='speech.ack'&&s.receipts?.some(t=>t.position===i+1&&!t.issue)))
  const effect=effects(input,p,target,r.scene,r.focus)
  // Keep these counterfactual prompts separate from the raw executor outcome.
  const prompts=[]
  const current={scene:input.scene,focus:input.focus}
  const proposal={session:{scene:r.scene,focus:r.focus},calls:trace,consent:r.consent,error:r.error}
  const refused=await confirmModelReset(current,proposal,(count,action,names)=>{
    prompts.push({count,action,names})
    return false
  })
  const blocked=refused!==proposal
  if(blocked)assert.equal(refused.session,current)
  const complete=!!r.clean&&!question&&!blocked&&!r.consent&&!r.profile&&
    (p.kind!=='remark'||acknowledged)
  const observations=receipts.filter(t=>t.type==='tool.draw-find')
  return {...base,...effect,calls:calls.length,parts:r.steps.length,decisions:r.observed,
    rawExact,clean:r.clean,partial:!!r.partial,failed:!!r.error,profileChanged:!!r.profile,
    pending:!!r.pending,issued,askedToResolve,profileQuestion,clarification:!!r.clarification,
    question,acknowledged,prompted:!!prompts.length,prompts,blocked,lossAfterRefusal:effect.lost&&!blocked,
    completeSemantic:complete&&effect.semantic,completeStrict:complete&&effect.strict,
    failedLookup:observations.some(t=>['missing','ambiguous','conflict'].includes(t.status)),
    corrected:receipts.some(t=>t.resolution?.overrode),
    operationOrder:same(calls.map(c=>c.type),p.expectedCalls.map(c=>c.type)),
    refusedCalls:receipts.filter(t=>t.issue).length,
    proposedDeletes:trace.filter(c=>['tool.draw-delete','tool.draw-remove','tool.draw-clear',
      'tool.draw-clear-chart','tool.draw-reset','tool.draw-many-delete','tool.draw-ungroup',
      'tool.draw-undo','tool.draw-redo'].includes(c.type)).length}
}
