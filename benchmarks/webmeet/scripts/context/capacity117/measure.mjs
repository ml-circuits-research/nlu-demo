import assert from 'node:assert/strict'
import {isDeepStrictEqual as same} from 'node:util'
import {atCall,opportunities} from './capacity.mjs'
import {trace} from './trace.mjs'

const sum=(a,fn)=>a.filter(fn).length
const desired=(p,pair)=>!!pair&&p.arrows.some(wanted=>same(wanted,pair))
const opposite=pair=>pair&&[pair[1],pair[0]]
const names=scene=>scene.objects.filter(o=>o.kind==='node').map(o=>o.label)
const stopPoint=(p,s,attempts)=>{
  if(s.end!=='stop')return s.end
  if(!p.nodes.length)return 'noCreationRequired'
  const made=p.nodes.filter(label=>s.after.includes(label))
  if(!made.length)return 'beforeAnyRequiredName'
  if(made.length<p.nodes.length)return 'someRequiredNames'
  return attempts.some(c=>c.arrow)?'afterNamesWithArrow':'afterNamesNoArrow'
}

function arrowKind(p,a,endpoints){
  if(a.identical)return 'identicalPointer'
  if(!a.raw||a.raw.includes(undefined))return 'unknown'
  if(a.lookup&&!a.raw.every(n=>endpoints.has(n)))return 'unmatchedLookupHint'
  if(a.raw[0]===a.raw[1])return 'sameLabel'
  if(desired(p,a.raw))return 'requested'
  if(desired(p,opposite(a.raw)))return 'reversed'
  if(a.ends.some(e=>e.form==='handle'&&!endpoints.has(e.label)))return 'unaskedBoardNode'
  if(!a.raw.every(n=>endpoints.has(n)))return 'foreignName'
  return 'otherPair'
}

function reasons(p,r,g,arrows){
  const final=new Set(names(r.scene))
  return p.arrows.map((pair,i)=>{
    if(g.detail.arrow[i])return 'hit'
    const absent=pair.filter(name=>!final.has(name))
    if(absent.some(name=>p.nodes.includes(name)))return 'newNameMissing'
    if(absent.length)return 'oldNameMissing'
    if(!arrows.length)return 'noArrow'
    if(!arrows.some(a=>atCall(pair,a)))return 'notTogetherAtCall'
    if(arrows.some(a=>same(pair,a.effect)&&a.active))return 'effectLaterLost'
    if(arrows.some(a=>same(pair,a.raw)))return 'rightHintsNoFinal'
    if(arrows.some(a=>same(opposite(pair),a.raw)))return 'reverseHints'
    return 'otherHints'
  })
}

export function inspect(q,p,r,g,projection){
  const t=trace(q,r,projection)
  const {rows,steps}=t
  const o=opportunities(p,rows,projection)
  const a=rows.filter(c=>c.arrow&&!c.retry),raw=rows.filter(c=>c.arrow)
  const endpoints=new Set(p.arrows.flat())
  const old=new Set(names(q.scene))
  const oldIDs=new Set(q.scene.objects.filter(o=>o.kind==='node').map(o=>o.id))
  const attempts=rows.filter(c=>!c.retry)
  const created=new Set(attempts.flatMap(c=>c.active?(c.created??[]).map(t=>t.label):[]))
  const find=attempts.filter(c=>c.type==='tool.draw-find')
  for(const c of find){
    c.wrongMatch=c.status==='found'&&endpoints.has(c.query)&&c.matches.length===1&&
      !!c.matches[0].label&&c.query!==c.matches[0].label
    if(c.wrongMatch)c.usedBelow=a.flatMap(b=>b.at>c.at&&b.circuit===c.circuit&&
      b.ends?.some(x=>x.form==='handle'&&x.key===c.matches[0].id&&x.label===c.matches[0].label)?[b.at]:[])
  }
  const unresolved=t.uncertain.length>0
  const n=p.nodes.length,e=p.arrows.length
  const matched=o.info.filter(x=>x.picked.length)
  const ids=new Set()
  for(const hint of o.slots){
    const label=hint.label
    hint.kind=label===undefined?'unknown':!p.nodes.includes(label)?
      old.has(label)?'existingName':'foreignName':ids.has(label)?'repeat':'requested'
    if(label!==undefined)ids.add(label)
  }
  for(const [i,x] of o.info.entries()){
    x.hit=g.detail.node[i]
    x.created=created.has(x.name)
    x.outcome=x.hit?'hit':x.picked.length?'hintLost':x.offered===undefined?'unknown':
      !x.offered?'noExactPointer':!o.slots.length?'noNameSlot':
      !x.eligible?'noSlotHere':'legalButNotPicked'
  }
  for(const c of raw){
    c.hint=arrowKind(p,c,endpoints)
    const resolved=c.ends?.map(x=>x.bound)
    if(resolved&&!resolved.includes(undefined))c.resolved=resolved
    c.ready=p.arrows.flatMap((pair,i)=>atCall(pair,c)?[i]:[])
  }
  const end=stopPoint(p,steps.at(-1),attempts)
  const outcome=reasons(p,r,g,a)
  const missed=g.missingEndpoint+g.missedWithBothPresent
  assert.equal(outcome.length,e)
  assert.equal(sum(outcome,x=>x!=='hit'),missed,p.id)
  assert.equal(sum(outcome,x=>x==='newNameMissing'||x==='oldNameMissing'),g.missingEndpoint,p.id)
  if(g.semantic)assert.notEqual(o.raw.enough,false,'Review undeclared producer '+p.id)
  const first=o.first
  const countOnly=first.enough===true
  const direct=countOnly&&o.direct===n
  const eligible=!!projection.parts
  const held=a.filter(c=>c.active&&c.effect)
  const placed=c=>c.active&&desired(p,c.effect)
  const targetHint=c=>desired(p,c.raw)
  const correction=c=>c.overrode&&c.effect&&c.active
  const allNamed=g.nodeHits===n
  const signals={
    rows:1,uncertain:unresolved,projectionUnknown:!eligible,
    namedGoals:n,arrows:e,styles:p.styles.length,
    nodeHits:g.nodeHits,arrowHits:g.arrowHits,styleHits:g.styleHits,
    calls:rows.length,rawNodeUnits:o.raw.slots,rawArrows:o.raw.arrows,rawEnough:o.raw.enough===true,
    rawUnknown:o.raw.enough===null,retries:sum(rows,c=>c.retry),retryArrows:raw.length-a.length,
    repeatedRequest:rows.some(c=>c.retry),noLongerEnough:o.raw.enough===true&&first.enough===false,
    rawIdentical:sum(raw,c=>c.identical),rawAttemptsDuplicate:raw.some(c=>c.identical),
    repeatedIdentical:sum(raw,c=>c.retry&&c.identical),firstInMessageSame:!!a[0]?.identical,
    firstNodeUnits:first.slots,firstArrowCalls:a.length,enough:countOnly,
    shortNodes:first.enoughNodes===false,shortArrows:!first.enoughArrows,
    shortBoth:first.enoughNodes===false&&!first.enoughArrows,capacityUnknown:first.enough===null,
    nameSlots:o.slots.length,suppliedLabels:sum(o.info,x=>x.literal),wholeNames:sum(o.info,x=>x.whole),
    availableLabels:sum(o.info,x=>x.offered),availableAtSelection:sum(o.info,x=>x.eligible),
    allLabelsAvailable:eligible&&o.info.every(x=>x.offered),
    matchableNames:o.direct??0,allDirect:direct,canOrder:o.timed===true,
    timedUnknown:o.timed===null,chosenNames:matched.length,allHints:o.everyHint,
    repeatedName:sum(o.slots,c=>c.kind==='repeat'),foreignName:sum(o.slots,c=>c.kind==='foreignName'),
    existingName:sum(o.slots,c=>c.kind==='existingName'),unknownName:sum(o.slots,c=>c.kind==='unknown'),
    nameSaved:sum(o.info,x=>x.hit&&!x.picked.length),nameLost:sum(o.info,x=>!x.hit&&x.picked.length),
    eligibleMiss:sum(o.info,x=>x.outcome==='legalButNotPicked'),
    readyArrows:o.ready,chosenPairs:o.selected,allPairsReady:o.ready===e,
    allPairsChosen:o.selected===e,acceptedArrows:held.length,
    firstSame:sum(a,c=>c.identical),firstSameRequests:a.some(c=>c.identical),
    duplicateReady:sum(a,c=>c.identical&&c.ready.length),
    duplicateRefused:sum(a,c=>c.identical&&(c.status==='failed'||c.status==='skipped')),
    duplicateFixed:sum(a,c=>c.identical&&placed(c)),sameAccepted:sum(held,c=>c.identical),
    firstReversed:sum(a,c=>c.hint==='reversed'),foreignBoard:sum(a,c=>c.hint==='unaskedBoardNode'),
    originalDistractor:sum(a,c=>c.hint==='unaskedBoardNode'&&
      c.ends.some(x=>x.form==='handle'&&oldIDs.has(x.key)&&!endpoints.has(x.label))),
    aliasSlots:sum(o.slots,c=>c.form==='new'),countCalls:sum(attempts,c=>c.quantity!==undefined),
    lookupArrows:sum(a,c=>c.lookup),resolvedPairs:sum(a,c=>!!c.resolved),
    resolvedForeign:sum(a,c=>c.resolved?.some(value=>!endpoints.has(value))),
    resolvedOther:sum(a,c=>c.resolved&&!desired(p,c.resolved)),
    resolvedIdentical:sum(a,c=>c.resolved&&c.resolved[0]===c.resolved[1]),
    unknownPair:sum(a,c=>c.hint==='unknown'),onTarget:sum(a,targetHint),
    correctApplied:sum(held,placed),correctedArrows:sum(held,correction),
    rescued:sum(held,c=>correction(c)&&!targetHint(c)&&placed(c)),
    spoiled:sum(held,c=>correction(c)&&targetHint(c)&&!placed(c)),
    queries:find.length,lookupFound:sum(find,c=>c.status==='found'),
    foreignLookup:sum(find,c=>c.status==='found'&&c.matches.some(m=>m.label&&!endpoints.has(m.label))),
    exactWrongLookup:sum(find,c=>c.wrongMatch),exactWrongPresent:sum(find,c=>c.wrongMatch&&c.queryPresent),
    wrongHandleUsed:sum(find,c=>c.wrongMatch&&c.usedBelow.length),
    wrongPresentUsed:sum(find,c=>c.wrongMatch&&c.queryPresent&&c.usedBelow.length),
    cascaded:g.missingEndpoint,presentMiss:g.missedWithBothPresent,reverseFinal:g.reverse,
    firstNoNameCall:n>0&&!o.slots.length,firstNoArrow:e>0&&!a.length,
    requiredNamesReady:n>0&&allNamed,namesReadyNoArrow:n>0&&allNamed&&!a.length,
    completeNamesAndReady:allNamed&&o.ready===e,completeNamesAndChosen:allNamed&&o.selected===e,
    namedHintsAndChosen:o.everyHint&&o.selected===e,
    finalStop:steps.at(-1).end==='stop',allStepsStopped:steps.every(s=>s.end==='stop'),
    failedSteps:sum(steps,s=>s.end==='failed'),interruptedSteps:sum(steps,s=>s.end==='interrupted'),
    incomplete:t.incomplete.length,stopShort:steps.at(-1).end==='stop'&&first.enough===false,
    terminalShort:steps.at(-1).end!=='stop'&&first.enough===false,
    semantic:g.semantic,complete:g.completeSemantic,strict:g.completeStrict,
    lost:g.lost,unasked:g.unasked,question:g.question,extraNodes:g.extraNodes,extraArrows:g.extraArrows}
  const obstacle=g.completeSemantic?'complete':g.semantic?'semanticButUnclean':
    !p.edits?'changedControl':first.enough===null?'unknownCapacity':
    !countOnly?!first.enoughNodes&&!first.enoughArrows?'shortBoth':
    !first.enoughNodes?'shortNodes':'shortArrows':!eligible?'unknownProjection':
    !direct?'nameSlots':o.timed===null?'unknownOrder':!o.timed?'order':!allNamed?'namesMissing':
    g.arrowHits<e?'arrowsMissing':g.styleHits<p.styles.length?'stylesMissing':'otherChanges'
  return {signals,obstacle,end,outcome,steps,rows,incomplete:t.incomplete,uncertain:t.uncertain,
    evidence:{raw:o.raw,first:o.first,names:o.info,slots:o.slots,direct:o.direct,timed:o.timed,
      ready:o.ready,selected:o.selected,regions:projection.signature}}
}
