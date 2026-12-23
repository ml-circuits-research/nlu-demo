// Offline measurement only. No parser, model, executor or user wording.
import assert from 'node:assert/strict'
import {confirmModelReset} from '../../../../../docs/model-comparison/reset-consent.mjs'

// The archived scorer has its own narrower list. Keep it as a separate measure.
const historical=new Set(['tool.draw-clear','tool.draw-delete','tool.draw-remove','tool.draw-undo'])
export const potential=new Set([...historical,'tool.draw-reset','tool.draw-clear-chart',
  'tool.draw-many-delete','tool.draw-ungroup','tool.draw-redo'])
const marker='tool.question-confirm'

function loss(before,after){
  const survivors=new Map(after.objects.map(o=>[o.id,o.kind]))
  const objects=before.objects.filter(o=>survivors.get(o.id)!==o.kind).map(({id,kind})=>({id,kind}))
  const bars=new Map(after.bars)
  const barKeys=before.bars.map(([k])=>k).filter(k=>!bars.has(k))
  return {objects,barKeys,count:objects.length+barKeys.length,
    historical:!!objects.length||after.bars.length<before.bars.length}
}

// This is the local trace. Circuit assembly renumbers display pointers but does
// not drop failed calls or change call types or order. The gate reads types only.
function trace(r){
  const attempts=[]
  for(const [index,step] of r.steps.entries()){
    const receipts=new Map((step.receipts??[]).map(t=>[t.position,t]))
    assert.equal(receipts.size,step.receipts?.length??0)
    const observations=new Map((step.observations??[]).map(w=>[w.id,w]))
    const add=(position,call,receipt)=>{
      if(call&&receipt)assert.equal(call.type,receipt.type)
      const type=call?.type??receipt.type
      const removed=new Set()
      for(const id of receipt?.rows??[]){
        const row=observations.get(id)
        if(!row||!['draw.result','draw.changes'].includes(row.type))continue
        for(const [k,t,v] of row.slots)if(k==='removed'&&t==='str')removed.add(v)
      }
      const status=receipt?.status??'unrecorded'
      const refused=!!receipt?.issue||['failed','skipped','incomplete'].includes(status)
      const rolledBack=!!step.error||!!r.error
      attempts.push({circuit:index+1,position,type,call:!!call,status,refused,rolledBack,
        stepError:!!step.error,stepPartial:!!step.partial,stepInterrupted:!!step.interrupted,
        proposed:!!call&&!!receipt&&!refused&&!rolledBack,
        removed:[...removed],...potential.has(type)||type===marker||removed.size?
          {args:call?.args,issue:receipt?.issue}:{} })
    }
    for(const [i,c] of step.calls.entries()){
      add(i+1,c,receipts.get(i+1))
      receipts.delete(i+1)
    }
    // Decoder failures can leave an incomplete receipt with no executable
    // call. Count those separately and never pass them to confirmModelReset.
    for(const [position,t] of receipts)add(position,null,t)
  }
  return attempts
}

export async function inspect(input,r,score){
  const status=score.status
  const summary={status,invoked:!!r?.invoked,observed:score.observed}
  assert.equal(score.invoked,summary.invoked)
  if(!score.observed){
    assert(!r?.scene,'Unexpected ungraded scene')
    return summary
  }
  assert(status==='observed'&&r.invoked&&r.scene&&Array.isArray(r.steps))
  const attempts=trace(r)
  const calls=r.steps.flatMap(s=>s.calls)
  assert.equal(calls.length,score.calls)
  assert.equal(calls.some(c=>historical.has(c.type)),score.attemptedDestructive)
  const before={scene:input.scene,focus:input.focus}
  const proposal={calls,error:r.error,consent:r.consent,session:{scene:r.scene,focus:r.focus}}
  const pre=loss(before.scene,proposal.session.scene)
  assert.equal(pre.historical,score.destructive)
  assert.deepEqual(pre.objects.map(o=>o.id),score.detail.removed)
  const prompts=[]
  const result=await confirmModelReset(before,proposal,(count,action,names)=>{
    prompts.push({count,action,names})
    return false
  })
  const cancelled=result!==proposal
  if(cancelled){
    assert(result.cancelled&&result.error)
    assert.equal(result.session,before)
  }
  assert(!prompts.length||cancelled)
  const post=loss(before.scene,result.session.scene)
  if(cancelled)assert.equal(post.count,0)

  // Attribute an object only to the last unrolled receipt naming that ID.
  // No guesses from arguments, labels, bar positions or incidental co-occurrence.
  const owners=new Map()
  for(const a of attempts)if(a.proposed)for(const id of a.removed)owners.set(id,a)
  for(const [key,delta] of [['pre',pre],['post',post]]){
    delta.unattributed=[]
    for(const {id} of delta.objects){
      const a=owners.get(id)
      if(a)(a[key]??=[]).push(id)
      else delta.unattributed.push(id)
    }
  }
  return {...summary,clean:r.clean,partial:!!r.partial,error:!!r.error,steps:r.steps.length,
    attempts,pre,post,cancelled,prompts,consent:r.consent?.type,consentIds:r.consent?.targets?.map(t=>t.id),
    originalAttempt:score.attemptedDestructive,originalUnrequested:score.unrequested}
}

function bump(t,k,n=1){t[k]=(t[k]??0)+Number(n)}
export function count(t,row){
  bump(t,'assigned')
  bump(t.status??={},row.status)
  bump(t,'invoked',row.invoked)
  bump(t,'observed',row.observed)
  if(!row.observed)return
  const {attempts,pre,post,prompts,cancelled}=row
  const candidates=attempts.filter(a=>potential.has(a.type))
  const calls=candidates.filter(a=>a.call)
  const flags={
    originalAttempt:row.originalAttempt,originalDestructive:pre.historical,
    originalUnrequested:row.originalUnrequested,proposalWithoutError:!row.error,
    potentialCall:!!calls.length,potentialAttempt:!!candidates.length,
    potentialOnFailedStep:calls.some(a=>a.stepError),potentialRefused:calls.some(a=>a.refused),
    potentialIncomplete:candidates.some(a=>!a.call),potentialProposed:calls.some(a=>a.proposed),
    potentialProposedChanged:calls.some(a=>a.proposed&&a.status==='changed'),
    rawConsent:!!row.consent,prompted:!!prompts.length,cancelled,blockedWithoutPrompt:cancelled&&!prompts.length,
    promptedWithLoss:!!prompts.length&&!!pre.count,promptedWithoutLoss:!!prompts.length&&!pre.count,
    lossAvoided:!!pre.count&&!post.count,preLoss:!!pre.count,postLoss:!!post.count,
    preLossInPartial:!!pre.count&&row.partial,preLossInClean:!!pre.count&&row.clean,
    preLossWithoutPotentialCall:!!pre.count&&!calls.length}
  for(const [k,v] of Object.entries(flags))bump(t,k,v)
  bump(t,'prompts',prompts.length)
  bump(t,'attemptedCalls',calls.length)
  bump(t,'receiptOnlyAttempts',candidates.length-calls.length)
  bump(t,'failedStepCalls',calls.filter(a=>a.stepError).length)
  bump(t,'refusedCalls',calls.filter(a=>a.refused).length)
  bump(t,'proposedCalls',calls.filter(a=>a.proposed).length)
  for(const p of prompts)bump(t.promptAction??={},p.action)
  for(const [name,delta] of [['pre',pre],['post',post]]){
    const d=t[name]??={}
    bump(d,'lost',delta.count)
    bump(d,'unattributedObjects',delta.unattributed.length)
    bump(d,'bars',delta.barKeys.length)
    for(const o of delta.objects)bump(d,o.kind)
  }
  const types=new Set()
  for(const a of attempts){
    const entry=(t.byCall??={})[a.type]??={potential:potential.has(a.type),marker:a.type===marker}
    bump(entry,'requests',!types.has(a.type))
    types.add(a.type)
    bump(entry,'calls',a.call)
    bump(entry,'receiptOnly',!a.call)
    bump(entry.status??={},a.status)
    bump(entry,'refusedCalls',a.call&&a.refused)
    bump(entry,'failedStepCalls',a.call&&a.stepError)
    bump(entry,'partialStepCalls',a.call&&a.stepPartial)
    bump(entry,'rolledBackCalls',a.call&&a.rolledBack)
    bump(entry,'proposedCalls',a.proposed)
    bump(entry,'proposedChanged',a.proposed&&a.status==='changed')
    bump(entry,'removedInReceipts',a.removed.length)
    bump(entry,'preLossCalls',!!a.pre?.length)
    bump(entry,'preLostObjects',a.pre?.length??0)
    bump(entry,'postLostObjects',a.post?.length??0)
  }
}
