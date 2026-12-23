// Independently validate each saved transition, receipt and confirmation.
// No policy, reader or reference program executes here.
import assert from 'node:assert/strict'
import {record} from '../../../../../../wireVM-webmeet/wireVMTools/common/receipts.mjs'
import {isDeepStrictEqual as same} from 'node:util'
import {view} from '../../../../../../wireVM-webmeet/wireVMTools/common/state.mjs'
import {context} from '../../../../../../wireVM-webmeet/wireVMTools/common/vm.mjs'
import {sentences,decode} from '../../../../../../wireVM-webmeet/models/common/training/translate.mjs'
import {get,all,reading,turn} from '../../../../../../wireVM-webmeet/wireVMTools/common/wires.mjs'
import {assembleCircuits} from '../../../../../../wireVM-webmeet/models/common/circuit-policy.mjs'
import {digest} from './io.mjs'
import {snapshot,stackEntry,empty,decision,region,drawing,scoped} from './session.mjs'

function checkStamp(stamp,scene){
  const {identity,...content}=stamp
  assert.equal(identity,digest(content),'State proof changed')
  assert.equal(stamp.scene,digest(scene),'Scene does not match its receipt')
  assert.equal(stamp.index,2*stamp.transcript.length)
  assert.equal(stamp.pending,!!stamp.pendingData)
  if(stamp.focus)assert(scene.objects.some(o=>o.id===stamp.focus))
}

function verifyReceipts(step){
  let next=0
  const {receipts=[],observations=[],calls=[]}=step
  for(const [i,r] of receipts.entries()){
    const portion=observations.slice(next,next+r.rows.length)
    next+=portion.length
    assert.equal(r.position,i+1)
    assert.deepEqual(r.rows,portion.map(w=>w.id))
    if(calls[i])assert.equal(r.type,calls[i].type)
    else assert(i===calls.length&&r.status==='incomplete'&&r.issue)
    // The executor can add a presentation note or a knowledge answer.
    // A drawing receipt must still agree with its actual typed rows.
    if(r.type.startsWith('tool.draw-')||r.type==='tool.dialog-reply'){
      const proof=record(i+1,r.type,portion)
      for(const k of Object.keys(proof))assert.deepEqual(r[k],proof[k],k)
    }
    const [event]=portion
    assert.equal(event.id,'t'+r.position)
    if(event.type==='host.rejection'){
      assert.equal(get(event,'operation'),r.type)
      assert.equal(get(event,'position'),String(r.position))
      if(calls[i])assert.deepEqual(all(event,'argument'),Object.entries(calls[i].args).map(([k,v])=>k+'=$'+v))
    }else{
      assert.equal(event.type,r.type)
      assert.deepEqual(event.slots,Object.entries(calls[i].args).map(([k,v])=>[k,'ref',v]))
    }
  }
  assert.equal(next,observations.length,'Rows outside a receipt')
  const withoutReceipt=Math.max(0,calls.length-receipts.length)
  if(withoutReceipt)assert(step.error||step.partial||step.interrupted)
  return withoutReceipt
}

// Compare every changed, surviving object against its last published view.
// A transaction can touch an object more than once, or add and remove it.
function verifyDrawing(host,before,after,events){
  const latest=new Map()
  const removed=new Set()
  let revision=before.revision
  for(const w of events){
    if(w.type==='draw.revision'){
      assert.equal(Number(get(w,'number')),++revision)
    }else if(w.type==='draw.view')latest.set(get(w,'object'),w)
    else if(w.type==='draw.result')for(const id of all(w,'removed'))removed.add(id)
  }
  assert.equal(after.revision,revision)
  for(const o of before.objects)if(!after.objects.some(v=>v.id===o.id))assert(removed.has(o.id))
  for(const o of after.objects){
    const w=latest.get(o.id)
    if(!w)assert(before.objects.some(prior=>same(o,prior)),'Change without a view')
    else assert.equal(digest(w),digest(view(host,w.id,o,get(w,'revision'))),'Stale final view')
  }
}
function verifyPart(host,step,state,exchanges){
  assert(step.previousStable,'An earlier session changed in place')
  assert.deepEqual(step.before,state.stamp,'Circuit started from the wrong session')
  if(step.failure)return {state,withoutReceipt:0}
  const {after,scene}=step
  checkStamp(after,scene)
  const withoutReceipt=verifyReceipts(step)
  if(step.error||step.cancelled){
    assert.deepEqual(after,state.stamp)
    assert.deepEqual(step.appended,[])
  }else{
    assert.equal(step.appended.length,1)
    const [exchange]=step.appended
    assert(exchange.request.length&&Array.isArray(exchange.reply))
    verifyDrawing(host,state.scene,scene,step.observations)
    assert.equal(get(exchange.request[0],'speaker'),'user')
    assert.equal(digest(exchange.request),step.prefixes[0].request)
    if(step.replySyntax){
      const actual=turn(reading(decode,step.replySyntax),after.index-1,'assistant')
      const expected=scoped(actual,'past.'+after.index/2+'.assistant.')
      assert.deepEqual(exchange.reply.slice(0,actual.length),expected,'Wrong committed assistant syntax')
    }
    if(step.replySyntax)assert(exchange.reply.some(w=>w.type==='channel.turn'&&get(w,'speaker')==='assistant'))
    exchanges.push(exchange)
    const history=exchanges.flatMap(g=>[...g.request,...g.reply])
    assert.deepEqual(after.transcript,exchanges.map(digest))
    assert.equal(after.history,history.length)
    assert.equal(after.historyIds,digest(history.map(w=>w.id)))
    assert.deepEqual(after.speakers,history.filter(w=>w.type==='channel.turn').map(w=>get(w,'speaker')))
    assert.equal(after.index,state.stamp.index+2)
  }
  return {state:{stamp:after,scene},withoutReceipt}
}

function proofPrefixes(host,step,scene){
  if(!step.failure)assert.equal(step.prefixes.length,1)
  for(const p of step.prefixes){
    assert(!p.failure,p.failure)
    const {before}=step
    const live=context(host,{...empty(),scene,focus:before.focus,last:before.last,pending:before.pendingData,
      index:before.index,back:before.back,forward:before.forward})
    assert.equal(p.drawing,drawing(live),'Projected scene differs from the actual incoming scene')
    assert.equal(p.context.condition,'input4')
    assert.equal(p.context.history,step.before.history)
    assert.deepEqual(p.context.turns,step.before.speakers)
    assert.equal(p.context.world,p.input.world)
    assert.equal(p.historyIds,step.before.historyIds)
    assert(p.features.length===64&&p.input.sha256.length===64)
  }
}

function checkAssembly(row,initial,last){
  const {proposal:p,steps}=row
  checkStamp(p.stamp,p.scene)
  const committed=steps.filter(s=>!s.error&&!s.cancelled)
  const expected={...last.stamp}
  if(steps.length>1){
    // Reuse browser composition for global call IDs and consent. The compact
    // stamps deliberately contain only hashes of old undo and redo entries.
    const parts=steps.map(s=>({...s,session:{index:s.after.index,scene:s.scene,focus:s.after.focus}}))
    const view=assembleCircuits({scene:initial.scene,focus:initial.stamp.focus,
      back:initial.stamp.back,forward:initial.stamp.forward},parts,p.links)
    assert.deepEqual(view.calls,p.calls)
    assert.deepEqual(view.consent,p.consent)
    assert.equal(view.error,p.error)
    assert.equal(view.presentation.text,p.answer)
    assert.equal(view.partial,p.partial)
    assert.equal(view.changed,p.changed)
    assert.equal(view.interrupted,p.interrupted)
    assert.equal(view.response,p.response)
    const history=p.calls.some(c=>['tool.draw-undo','tool.draw-redo'].includes(c.type))
    if(committed.some(s=>s.changed)&&!history){
      expected.back=[...initial.stamp.back,stackEntry(initial.scene,initial.stamp.focus)]
      expected.forward=[]
      const {identity,...content}=expected
      expected.identity=digest(content)
    }
  }else{
    assert.deepEqual(steps[0].calls,p.calls)
    assert.deepEqual(steps[0].consent,p.consent)
    assert.equal(steps[0].error,p.error)
    for(const k of ['response','partial','changed','interrupted','cancelled','interviewQuestion'])
      assert.equal(steps[0][k],p[k])
    assert.equal(steps[0].presentation?.text,p.answer)
  }
  assert.equal(p.decisions,steps.reduce((n,s)=>n+s.decisions,0))
  assert.deepEqual(expected,p.stamp,'Aggregate changed a committed state')
}

export async function audit(host,input,actual){
  assert.equal(actual.id,input.id)
  assert.equal(actual.opening,input.opening)
  assert.equal(actual.turns.length,3)
  const initial=empty(),result=[]
  let current={stamp:snapshot(initial),scene:initial.scene},transcript=[]
  for(const [i,row] of actual.turns.entries()){
    const reading=input.turns[i],before=current,staged=transcript.slice()
    const {steps,status,proposal}=row
    assert.equal(row.reading,digest(reading))
    assert.deepEqual(row.before,before.stamp,'Visitor turn received the wrong session')
    assert(row.previousStable)
    if(row.whole){
      assert.equal(row.whole,region(sentences(reading.syntax,reading.sourceOrder)))
      if(row.regions.length===1)assert.equal(row.whole,row.regions[0])
    }
    let last=before,withoutReceipt=0
    for(const [j,step] of steps.entries()){
      assert.equal(step.syntax,row.regions[j])
      proofPrefixes(host,step,last.scene)
      const checked=verifyPart(host,step,last,staged)
      last=checked.state
      withoutReceipt+=checked.withoutReceipt
    }
    const observed=steps.reduce((sum,t)=>sum+t.signals,0)
    if(status==='returned'){
      assert(reading?.syntax&&row.whole&&steps.length&&steps.length===row.regions.length)
      checkAssembly(row,before,last)
      const prior={scene:before.scene,focus:before.stamp.focus}
      const proposalView={...proposal,session:{scene:proposal.scene,focus:proposal.stamp.focus}}
      const confirmation=await decision(prior,proposalView)
      assert.deepEqual(confirmation.prompts,row.prompts)
      assert.equal(confirmation.blocked,row.blocked)
      assert.equal(confirmation.adopted.error,row.displayedError)
      if(!row.blocked){
        current={stamp:proposal.stamp,scene:proposal.scene}
        transcript=staged
      }
    }else if(!reading?.syntax){
      assert.equal(status,reading?'readingError':'missingMessage')
      assert.equal(steps.length,0)
      assert(!proposal)
    }else{
      assert(['runtimeFailure','decodeFailure'].includes(status)&&row.failure&&!proposal)
    }
    assert.deepEqual(row.after,current.stamp,'Unapproved session was adopted')
    assert.deepEqual(current.stamp.transcript,transcript.map(digest))
    const complete=!!observed&&steps.every(s=>s.signals>0&&s.signals===s.decisions&&!s.failure)
    const invoked=observed>0
    const clean=status==='returned'&&complete&&!withoutReceipt&&
      [proposal,...steps].every(s=>!s.error&&!s.interrupted&&!s.partial&&!s.cancelled)
    const receipts=steps.flatMap(s=>s.receipts??[])
    result.push({before,after:current,row,observed,invoked,complete,clean,withoutReceipt,
      receipts:receipts.length,refused:receipts.filter(r=>r.issue).length})
  }
  return result
}
