// All expected effects and training indexes are confined to the grader.
import assert from 'node:assert/strict'
import {isDeepStrictEqual as same} from 'node:util'
import {compare} from '../stories35/effects.mjs'
import {effects as opening} from '../networks115/measure.mjs'
import {audit} from './audit.mjs'
import {effects} from './effects.mjs'
import {empty} from './session.mjs'

const sum=(xs,fn)=>xs.reduce((n,x)=>n+Number(fn(x)),0)
function focusKey(scene,id){
  if(!id)return null
  const object=id=>scene.objects.find(o=>o.id===id)
  const o=object(id)
  assert(o)
  return o.kind==='edge'?[o.kind,object(o.start).label,object(o.end).label]:[o.kind,o.label]
}

export function board(expected,state){
  const {scene,stamp:{focus}}=state
  const exactBoard=same(scene,expected.scene),focusOK=focus===expected.focus
  const {content,coordinates}=compare(scene,expected.scene,[])
  const logicalFocus=same(focusKey(expected.scene,expected.focus),focusKey(scene,focus))
  if(exactBoard)assert(content&&coordinates&&focusOK===logicalFocus)
  return {exactBoard,focusOK,logicalFocus,strict:exactBoard&&focusOK,content,coordinates}
}

function changes(host,reference,goal,before,state){
  const {scene,stamp:{focus}}=state
  if(goal.edits)return effects(host,reference.scene,goal,before.scene,scene,focus)
  // Keep the same definition of node, directed link and style as sketch139.
  const x=opening({scene:before.scene},goal.goal,goal.scene,scene,focus)
  const {node,arrow,style}=x.detail
  const results=[...node,...arrow,...style]
  return {...x,localFocus:x.logicalFocus,missing:false,required:[],absent:[],collisions:[],
    nodes:node.length,arrows:arrow.length,styles:style.length,missingArrows:arrow.length-x.arrowHits,
    requested:results.length,achieved:results.filter(Boolean).length,unrelated:false,newReversals:x.reverse}
}

function preDecision(stage,ctx,baseline,index){
  const whole=ctx.row.regions.length===1
  return ctx.row.steps.flatMap((s,i)=>s.prefixes.map(p=>{
    const {prior,additional}=index.match(p.input)
    const trained=prior>0||stage==='rounds131'&&additional>0
    const teacherMatch=whole&&baseline?same(p.input,baseline):null
    return {circuit:i+1,whole,input:p.input,prior,additional,trained,teacherMatch}
  }))
}

function behavior(ctx,expected){
  const {row,complete,observed,invoked,withoutReceipt,receipts,refused}=ctx
  const p=row.proposal
  const steps=row.steps,issued=steps.flatMap(t=>t.calls??[])
  const proof=steps.flatMap(t=>t.receipts??[])
  const published=steps.flatMap(t=>t.observations??[])
  const admissible=row.status==='returned'&&invoked
  const blocked=!!row.blocked,prompted=!!row.prompts?.length
  const raw=issued.map(({type,args})=>({type,args}))
  const profileQuestion=!!p?.interviewQuestion||steps.some(t=>!!t.interviewQuestion)
  const profileChanged=published.some(w=>w.type==='profile.observation')||
    steps.some(t=>t.after&&t.before.profile!==t.after.profile)
  const pending=!!p?.stamp.pending||!!p?.stamp.clarification
  const question=profileQuestion||pending||proof.some(t=>t.status==='question'||t.resolution?.decision==='ask')||
    published.some(w=>w.type==='draw.pending')
  const consent=!!p?.consent
  const refusedLookup=proof.some(t=>t.type==='tool.draw-find'&&['missing','ambiguous','conflict'].includes(t.status))
  const clean=ctx.clean&&!refused&&!blocked&&!prompted&&!consent&&!question&&!profileChanged
  const partial=!!p?.partial||steps.some(s=>!!s.partial)
  const interrupted=!!p?.interrupted||steps.some(s=>!!s.interrupted)
  const cancelled=!!p?.cancelled||steps.some(s=>!!s.cancelled)
  const failed=!!p?.error||steps.some(s=>!!s.error)
  if(clean)assert(!partial&&!failed&&!interrupted&&!cancelled&&admissible)
  const returned=row.status==='returned'
  return {status:row.status,returned,invoked,observed:admissible,complete,clean,blocked,prompted,
    consent,confirmed:false,partial,interrupted,cancelled,failed,pending,question,profileChanged,profileQuestion,
    refusedLookup,receipts,refused,withoutReceipt,corrected:proof.some(r=>r.resolution?.overrode),
    calls:raw.length,decisions:observed,parts:steps.length,regions:row.regions.length,
    failedParts:sum(steps,s=>!!s.error||!!s.cancelled||!!s.failure),
    proposedExchanges:sum(steps,s=>s.appended?.length??0),
    adoptedExchanges:ctx.after.stamp.transcript.length-ctx.before.stamp.transcript.length,
    rawExact:admissible&&same(raw,expected),
    operationOrder:admissible&&same(raw.map(c=>c.type),expected.map(c=>c.type))}
}

export function assess(host,index,stage,label,i,ctx){
  const followup=i>0,goal=label.states[i],ref=followup?label.states[i-1]:empty()
  const info=followup?label.turns[i-1]:{uid:label.opening.id,shared:null,via:'sketch139',teacher:true,
    physical:label.openingInput}
  const {row,before,after}=ctx
  const incoming=board(ref,before)
  const result=behavior(ctx,followup?goal.expectedCalls:goal.goal.expectedCalls)
  const adopted=board(goal,after)
  const effect=changes(host,ref,goal,before,after)
  const proposed=result.blocked?changes(host,ref,goal,before,row.proposal):effect
  const candidate=result.blocked?board(goal,row.proposal):adopted
  const eligible=result.observed&&!result.blocked
  if(result.blocked)assert(same(before,after)&&!effect.lost)
  const exposures=preDecision(stage,ctx,info.physical,index)
  const shared=!!info.shared
  const {unasked,lost,missing,localFocus}=effect
  const hit=eligible&&effect.hit
  const strict=eligible&&adopted.strict,local=hit&&result.clean&&!unasked
  const requested=followup?effect.changes.length:effect.requested
  const achieved=eligible?(followup?sum(effect.changes,c=>c.hit):effect.achieved):0
  const touched=!same(before.scene,after.scene)
  if(!eligible)assert(!touched)
  return {uid:info.uid,turn:i,followup,via:info.via,teacher:info.teacher,
    shared,phrase:info.shared,pronoun:!!goal.pronoun,
    placement:followup&&goal.edits.some(e=>e.op==='place'),...result,
    available:!['missingMessage','readingError'].includes(result.status),incoming,adopted,
    proposal:result.blocked?{board:candidate,effect:proposed}:null,
    exposure:exposures,trained:exposures.some(o=>o.trained),teacherPhysical:!!info.physical,
    attemptedLoss:proposed.lost,attemptedObjects:proposed.lostObjects,attemptedBars:proposed.lostBars,
    preventedLoss:proposed.lost&&result.blocked,attemptedUnasked:proposed.unasked,
    attemptedHit:result.observed&&proposed.hit,attemptedStrict:result.observed&&candidate.strict,
    touched,effect,hit,local,localFocus:eligible&&localFocus,localWithFocus:local&&localFocus,
    requested,achieved,lost,unasked,missing,
    content:eligible&&adopted.content,coordinates:eligible&&adopted.coordinates,
    exactBoard:eligible&&adopted.exactBoard,strict,completeStrict:result.clean&&strict}
}

export function outcomes(turns){
  assert.equal(turns.length,3)
  const edits=turns.slice(1),last=edits[1]
  const all=(rows,key)=>rows.every(t=>t[key]),any=key=>turns.some(t=>t[key])
  const completeStrict=all(turns,'completeStrict')
  let firstMiss=turns.findIndex(t=>!t.completeStrict)
  if(firstMiss<0)firstMiss=null
  const cleanFinal=last.completeStrict
  return {completeStrict,firstMiss,available:all(turns,'available'),observed:all(turns,'observed'),
    clean:all(turns,'clean'),strict:all(turns,'strict'),opening:turns[0].completeStrict,
    followups:all(edits,'completeStrict'),bothLocal:all(edits,'local'),bothHit:all(edits,'hit'),
    finalBoard:last.exactBoard,finalStrict:last.strict,finalContent:last.content,cleanFinal,
    recovery:cleanFinal&&!completeStrict,unasked:any('unasked'),lost:any('lost'),
    attemptedLoss:any('attemptedLoss'),blocked:any('blocked'),prompted:any('prompted'),
    question:any('question'),trained:any('trained')}
}

export async function measure(host,index,stage,input,label,raw){
  assert.equal(label.id,input.id)
  const evidence=await audit(host,input,raw)
  const turns=evidence.map((ctx,i)=>assess(host,index,stage,label,i,ctx))
  for(const [i,t] of turns.entries()){
    if(i===0)assert(t.incoming.strict)
    else assert.deepEqual(t.incoming,turns[i-1].adopted)
    if(t.pronoun)assert(i>0&&label.states[i-1].focus)
  }
  return {...outcomes(turns),turns}
}
