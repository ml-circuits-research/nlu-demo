// All broad denominators are assignments or their original ordered edge indices.
// Proposal counts are supplemental and never replace an assignment.
import assert from 'node:assert/strict'
import {ARROW,requested} from './trace.mjs'

const add=(o,k,n=1)=>o[k]=(o[k]??0)+n
const tag=(o,table,value)=>add(o[table]??={},value)
const yes=(o,values)=>{for(const [k,v] of Object.entries(values))add(o,k,Number(!!v))}
const unique=x=>['initial','new','renamed'].includes(x?.origin)
const compatible=x=>unique(x)&&['source','both'].includes(x.role)
const role=x=>x?unique(x)?x.role:x.origin:'none'
const proposal=x=>x?x.arrow.direction:'none'
const accepted=x=>!x?'none':x.rolledBack?'rollback':x.effect?.direction??(x.issue?'rejected':'unknown')
const status=x=>x?.status??'none'
const funnel=x=>x.join(' > ')
const initial=(o,t)=>o.choice.beforeAny?t:undefined

function groups(row){
  return row.requested?
    ['all','arrows',row.size,row.start,row.start+'/'+row.size,'setup/'+row.kind]:['all','zero','setup/'+row.kind]
}

function edgeGroups(row,e){
  const place=e.index===0?'firstDeclared':'laterDeclared'
  return ['all',row.size,'present/'+e.old,'present/'+e.old+'/'+row.size,row.start+'/'+row.size,
    place,place+'/'+row.start+'/'+row.size]
}

function decision(o){
  const {events,choice:c}=o
  const t=events[c.first],first=t?.lookup,a=events[c.proposal]
  const pair=c.pair
  return {openedWithLookup:c.beforeAny,
    initialHint:compatible(initial(o,first?.raw)),initialConfirmed:compatible(initial(o,first?.confirmed)),
    anyLookup:!!t,firstHint:compatible(first?.raw),provisional:compatible(first?.direct),
    firstConfirmed:compatible(first?.confirmed),sourceOnly:first?.confirmed?.role==='source',
    firstPairHint:requested(pair?.raw),continuation:requested(pair?.continuation),
    provisionalContinuation:requested(pair?.provisional),firstPairConfirmed:requested(pair?.confirmed),
    nextArrow:requested(c.third),anyProposal:!!a,firstProposal:requested(proposal(a)),
    firstEffect:requested(accepted(a)),anyRetry:events.some(t=>t.arrow&&t.retry),
    anyIdentical:events.some(t=>t.arrow?.direction==='sameId'),
    anyRejection:events.some(t=>t.issue),anyLookupFailure:events.some(t=>t.lookup&&!t.lookup.confirmed),
    complete:o.completeSemantic,allHits:o.allArrows,unasked:o.unasked,lost:o.lost}
}

function transition(out,field,before,after){
  const table=out[field]??={both:0,gained:0,lost:0,neither:0}
  add(table,before?after?'both':'lost':after?'gained':'neither')
}

function summary(out,o){
  add(out,'assigned')
  tag(out,'status',o.status)
  yes(out,{invoked:o.invoked,observed:o.observed})
  if(!o.observed){add(out,'unobserved');return}
  yes(out.counts??={},decision(o))
  yes(out.final??={},{
    semantic:o.semantic,completeSemantic:o.completeSemantic,strict:o.strict,completeStrict:o.completeStrict,
    clean:o.clean,failed:o.failed,partial:o.partial,question:o.question,blocked:o.blocked,
    unasked:o.unasked,originalChanged:o.originalChanged,lost:o.lost})
  for(const key of ['arrowHits','reverse','extraArrows','extraNodes','missingEndpoint',
    'missedWithBothPresent','refusedCalls'])add(out.final,key,o[key]??0)
  const {choice:c,events}=o
  const a=events[c.proposal],t=events[c.first],f=t?.lookup
  const initialRaw=role(initial(o,f?.raw))
  const raw=role(f?.raw),direct=role(f?.direct),actual=role(f?.confirmed)
  const end=requested(proposal(a))?'requested':proposal(a)
  tag(out,'opening',c.opening)
  tag(out,'initialHint',initialRaw)
  tag(out,'initialConfirmed',role(initial(o,f?.confirmed)))
  tag(out,'firstHint',raw)
  tag(out,'firstHintOrigin',f?.raw.origin??'none')
  tag(out,'firstProvisional',direct)
  tag(out,'firstConfirmed',actual)
  tag(out,'firstConfirmedOrigin',f?.confirmed?.origin??'none')
  tag(out,'firstReceipt',status(t))
  tag(out,'firstProvisionalStatus',f?.directStatus??'none')
  tag(out,'firstHintToConfirmed',funnel([raw,actual]))
  tag(out,'firstDirectToConfirmed',funnel([direct,actual]))
  tag(out,'firstConfirmedToNext',funnel([actual,c.next]))
  tag(out,'firstConfirmedToProposal',funnel([actual,end]))
  tag(out,'firstPairRaw',c.pair?.raw??'noAdjacentPair')
  tag(out,'afterFirstConfirmation',c.pair?.continuation??'noAdjacentPair')
  tag(out,'afterFirstProvisional',c.pair?.provisional??'noAdjacentPair')
  tag(out,'firstPairConfirmed',c.pair?.confirmed??'noAdjacentPair')
  tag(out,'secondHintToConfirmed',funnel([c.pair?.continuation??'none',c.pair?.confirmed??'none']))
  tag(out,'secondHintToFollowingArrow',funnel([c.pair?.continuation??'none',c.third??'none']))
  tag(out,'afterPair',c.following)
  tag(out,'firstArrow',proposal(a))
  tag(out,'firstEffect',accepted(a))
  tag(out,'firstArrowToEffect',funnel([proposal(a),accepted(a)]))
  tag(out,'firstHintToFinal',funnel([raw,actual,o.allArrows?'all':o.arrowHits?'some':'none']))
  tag(out,'firstArrowToFinal',funnel([end,o.allArrows?'all':o.arrowHits?'some':'none']))
  tag(out,'firstTrace',!t?'noLookup':!f.confirmed?'unconfirmed':!c.pair?'noImmediateSecond':
    c.pair.confirmed==='noPair'?'secondUnconfirmed':c.following!==ARROW?'noImmediateArrow':
    funnel([c.pair.confirmed,c.third]))
  for(const [name,test] of [['initial',c.beforeAny],['first',true]])if(test){
    const x=out[name+'LookupChange']??={}
    transition(x,'hintToConfirmed',compatible(f?.raw),compatible(f?.confirmed))
    transition(x,'provisionalToConfirmed',compatible(f?.direct),compatible(f?.confirmed))
  }
  transition(out.changes??={},'secondHintToConfirmed',requested(c.pair?.continuation),requested(c.pair?.confirmed))
  transition(out.changes,'provisionalSecondToConfirmed',requested(c.pair?.provisional),requested(c.pair?.confirmed))
  transition(out.changes,'proposalToEffect',requested(proposal(a)),requested(accepted(a)))
  yes(out.context??={},{
    priorFailure:t?.prior.failure,priorArrow:t?.prior.earlierArrow,priorWrite:t?.prior.earlierWrite,
    firstLookupIndirect:f?.indirect,firstLookupAltered:f?.altered,firstLookupGuess:f?.guess,
    firstLookupOverride:t?.overrode,firstLookupFallback:f?.scopeFallback,
    firstArrowAfterFailure:a?.prior.failure,firstArrowAfterFailedLookup:a?.prior.failedLookup,
    firstArrowAfterWrongNode:a?.prior.unrequestedNode,firstArrowDirect:a&&!a.preceding,
    noProposal:!a,uncertain:o.uncertain.length,incomplete:o.incomplete.length})
  for(const t of o.incomplete)tag(out,'incompleteType',t.type)
  for(const [, , code] of o.uncertain)tag(out,'uncertainReason',code)
  const arrows=events.filter(e=>e.arrow)
  tag(out,'proposalsPerTurn',arrows.length)
  tag(out,'attemptsPerTurn',arrows.filter(e=>!e.retry).length)
  for(const e of events){
    if(e.lookup){
      const l=e.lookup,t=out.lookups??={}
      add(t,'emitted')
      tag(t,'raw',role(l.raw))
      tag(t,'confirmed',role(l.confirmed))
      tag(t,'status',e.status)
      yes(t,{overrode:e.overrode,indirect:l.indirect,altered:l.altered,guessed:l.guess,
        scopeFallback:l.scopeFallback,unlinked:!l.linked,duplicate:l.raw.origin==='duplicate',
        provisionalAmbiguity:l.directStatus==='ambiguous',priorFailure:e.prior.failure})
      continue
    }
    if(e.effect&&!e.arrow)tag(out,'otherProducers',e.type)
    if(!e.arrow)continue
    const t=out.proposals??={}
    add(t,'emitted')
    tag(t,'status',e.status)
    tag(t,'direction',proposal(e))
    tag(t,'effect',accepted(e))
    tag(t,'afterTwo',e.preceding?.confirmed??'noAdjacentPair')
    tag(t,'order',e.preceding?.order??'noAdjacentPair')
    tag(t,'orderAfterLookup',funnel([e.preceding?.confirmed??'none',e.preceding?.order??'none']))
    tag(t,'lookupToProposal',funnel([e.preceding?.confirmed??'none',proposal(e)]))
    tag(t,'proposalToEffect',funnel([proposal(e),accepted(e)]))
    tag(t,'history',funnel([e.retry?'retry':e.prior.failure?'priorFailure':'noPriorFailure',proposal(e)]))
    yes(t,{retry:e.retry,refused:e.issue,rolledBack:e.rolledBack,priorFailure:e.prior.failure,
      priorFailedLookup:e.prior.failedLookup,priorOffGoal:e.prior.offGoalArrow,
      priorWrongNode:e.prior.unrequestedNode,priorArrow:e.prior.earlierArrow,overrode:e.overrode,
      newEndpoint:e.arrow.ends.some(x=>x.origin==='new'),sameHint:e.preceding?.sameHint,
      changedEndpoints:e.effect&&e.arrow.ids.some((v,i)=>e.effect.ids[i]!==v)})
  }
}

function detail(e){
  return {initialSource:e.initial==='source',firstSource:e.hint==='source',
    firstProposal:e.firstProposal,firstEffect:e.firstEffect,
    firstConfirmed:e.confirmed==='source',proposed:e.raw>0,oppositeProposed:e.opposite>0,
    proposedAfterFailure:e.afterFailure,emitted:e.accepted>0,oppositeEmitted:e.oppositeAccepted>0,
    repeated:e.raw>1,retry:e.retries>0,rejected:e.refused>0,final:e.result==='hit',reversed:e.result==='reverse',
    missing:e.result==='missingEndpoint',noDirectionProposed:!e.raw&&!e.opposite}
}

function edgeSummary(out,e){
  add(out,'assigned')
  tag(out,'result',e.result)
  if(e.result==='unobserved')return
  add(out,'observed')
  yes(out.counts??={},detail(e))
  tag(out,'proposalVsFinal',funnel([e.raw?e.opposite?'both':'direct':e.opposite?'opposite':'neither',e.result]))
  tag(out,'confirmedVsFinal',funnel([e.confirmed,e.result]))
  tag(out,'firstThreeStages',funnel([e.initial,e.confirmed,e.firstProposal?'yes':'no',e.result]))
  yes(out,{oppositeAlsoRequested:e.bothDirections,reverseAlso:e.reverseAlso})
}

export function tables(rows){
  const turns={},edges={}
  for(const {assignment:p,result:o} of rows){
    for(const group of groups(p))summary(turns[group]??={},o)
    assert.equal(o.effects.length,p.requested)
    for(const e of o.effects)for(const group of edgeGroups(p,e))edgeSummary(edges[group]??={},e)
  }
  return {turns,edges}
}

function compare(out,before,after){
  add(out,'assigned')
  if(!before||!after){
    add(out,!before&&!after?'neitherObserved':!before?'afterOnlyObserved':'beforeOnlyObserved')
    return
  }
  add(out,'paired')
  for(const key of Object.keys(before))transition(out.changes??={},key,before[key],after[key])
}

// Processing each reference against every candidate is deterministic. The
// original index controls which two copies of a goal form a comparison.
export function paired(left,right){
  const turns={},edges={}
  assert.equal(left.length,right.length)
  for(const [i,{assignment:p,result:b}] of left.entries()){
    const {assignment:q,result:a}=right[i]
    assert.deepEqual(p,q)
    const earlier=b.observed&&decision(b),later=a.observed&&decision(a)
    for(const group of groups(p)){
      const out=turns[group]??={}
      compare(out,earlier,later)
      if(!earlier||!later)continue
      for(const k of ['initialHint','firstConfirmed','continuation','firstPairConfirmed','firstProposal','firstEffect']){
        const state=earlier[k]===later[k]?earlier[k]?'both':'neither':later[k]?'gained':'lost'
        transition(out.path??={},k+'/'+state,earlier.complete,later.complete)
      }
    }
    for(const [j,x] of b.effects.entries()){
      const y=a.effects[j]
      assert.equal(x.index,y.index)
      assert.equal(x.old,y.old)
      const previous=b.observed&&detail(x),current=a.observed&&detail(y)
      for(const group of edgeGroups(p,x)){
        const out=edges[group]??={}
        compare(out,previous,current)
        tag(out,'board',funnel([x.result,y.result]))
      }
    }
  }
  return {turns,edges}
}
