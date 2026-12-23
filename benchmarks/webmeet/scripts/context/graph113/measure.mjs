// Post-hoc only. The only language parsed here is the archived VM program.
import assert from 'node:assert/strict'
import {isDeepStrictEqual as same} from 'node:util'
import {parseProgram} from '../../../../../../wireVM-webmeet/wireVMTools/common/vm.mjs'
import {handle} from '../../../../../../wireVM-webmeet/wireVMTools/common/wires.mjs'

const draw='tool.draw-'
const op=x=>x.type.slice(draw.length)
const roles=['from','to']
const pair=x=>[x.from,x.to]
const literal=name=>'literal.'+handle(name)
const count=(xs,test)=>xs.filter(test).length
const names=xs=>xs.filter(x=>x.kind==='node').map(x=>x.label)
const reversed=([a,b])=>[b,a]
const has=(xs,p)=>xs.some(x=>same(x,p))
const tally=xs=>{
  const out={}
  for(const x of xs)out[x]=(out[x]??0)+1
  return out
}

function board(scene){
  const all=scene.objects
  const index=new Map(all.map(o=>[o.id,o]))
  assert.equal(index.size,all.length)
  const key=o=>o.kind==='edge'?{kind:'edge',from:index.get(o.start).label,to:index.get(o.end).label}:
    {kind:o.kind,label:o.label}
  const find=k=>all.filter(o=>same(key(o),k))
  return {all,index,key,find,names:names(all),edges:all.filter(o=>o.kind==='edge')}
}

function decisions(r,before,after,catalog){
  const emitted=(r.program?parseProgram(r.program):[]).map((x,i)=>({...x,at:i+1}))
  const drawing=x=>x.type.startsWith(draw)
  const calls=emitted.filter(drawing),receipts=(r.receipts??[]).filter(drawing)
  const full=receipts.filter(x=>x.status!=='incomplete')
  const aligned=same(calls.map(c=>c.type),full.map(c=>c.type))
  const trail=[],slots=[]
  const current=new Map(before.all.filter(x=>x.kind==='node').map(x=>[x.id,x.label]))
  const label=(p,hint)=>catalog.get(p)??(typeof hint==='string'&&literal(hint)===p?hint:undefined)
  function propose(at,role,p,hint){
    const pointer=p?.startsWith('new.')?p.slice(4):p
    slots.push({at,role,pointer,name:label(pointer,hint),literal:!!pointer?.startsWith('literal.')})
  }
  for(const [i,{type,args,at}] of calls.entries()){
    const receipt=aligned?full[i]:undefined
    const {status='unrecorded',resolution:q,rows=[],circuit,position}=receipt??{}
    const action=op({type}),committed=status==='changed'
    const newIds=rows.filter(id=>!before.index.has(id)&&after.index.has(id))
    const ids=kind=>newIds.filter(id=>after.index.get(id).kind===kind)
    const event={at,action,args,status,position,circuit}
    if(q)Object.assign(event,{rule:q.rule,overrode:q.overrode,resolved:q.resolved})
    if(action==='node'){
      if(args.name?.startsWith('num.')||q?.rule==='quantity')event.quantity=true
      else propose(at,'name',args.name,q?.hint?.name)
      if(committed){
        const created=ids('node')
        event.created=created
        if(created.length===1)current.set(created[0],q?.resolved?.name??label(args.name,q?.hint?.name))
      }
    }
    if(action==='rename'&&committed){
      const id=q?.resolved?.target??args.target
      if(current.has(id))current.set(id,q?.resolved?.name??label(args.name,q?.hint?.name))
      else current.clear() // The identity of a changed name was not retained.
    }
    if(action==='arrow'){
      assert(args.from&&args.to)
      event.ends=roles.map(k=>{
        const p=args[k],end=q?.endpoints?.[k]
        const form=p.startsWith('new.')?'new':p.startsWith('literal.')?'lookup':'handle'
        if(form==='new')propose(at,k,p,end?.proof?.label)
        const proposed=form==='handle'?current.get(p):label(form==='new'?p.slice(4):p,end?.proof?.label)
        const bound=q?.resolved?.[k]??end?.id
        return {form,proposed,bound,label:end?.label??current.get(bound)}
      })
      if(committed){
        for(const end of event.ends)if(end.form==='new'&&end.bound)current.set(end.bound,end.label)
        const edges=ids('edge')
        if(edges.length===1)event.edge=edges[0]
      }
    }
    if(committed&&['reset','clear','undo','redo'].includes(action))current.clear()
    trail.push(event)
  }
  const incomplete=receipts.filter(x=>x.status==='incomplete').map(x=>({position:x.position,action:op(x)}))
  return {trail,slots,incomplete,aligned,empty:!emitted.length,all:emitted.length,
    archived:typeof r.program==='string',receipts:(r.receipts??[]).length}
}

function references(effect,old){
  // Follow gold identities between the TWO REFERENCE boards only. They
  // must never be matched to real board IDs across different executions.
  const labels=effect.goal?.kind==='edge'?pair(effect.goal):[]
  const prior=[effect.prior]
  if(effect.anchor&&old.index.has(effect.anchor))prior.push(old.key(old.index.get(effect.anchor)))
  return {labels,prior:prior.filter(Boolean)}
}

function describeFirst(failed,t,g){
  if(g.pass)return 'pass'
  if(!failed)return !t.clean?'unclean':'sceneDrift'
  if(failed.blocked.length)return 'priorMissing'
  if(failed.action==='node')return failed.reason
  if(failed.action==='arrow')return failed.reason
  if(failed.currentMissing)return 'subjectMissingNow'
  if(!t.log.archived)return 'noProgramRecord'
  if(!t.log.trail.some(x=>x.action===failed.action))return 'otherNoSameOperation'
  return 'otherEffectMissed'
}

export function examine(r,proof,g,storyLabels){
  const before=board(r.before),after=board(r.scene)
  const old=board(proof.before.scene),goal=board(proof.after.scene)
  const catalog=new Map([...storyLabels,...before.names,...after.names].map(s=>[literal(s),s]))
  const log=decisions(r,before,after,catalog)
  const calls=log.trail.filter(c=>c.action==='arrow')
  const added=after.all.filter(o=>!before.index.has(o.id))
  const removed=before.all.filter(o=>!after.index.has(o.id))
  assert.deepEqual(removed.map(o=>o.id),g.removed)
  const effects=proof.effects
  const creation=effects.filter(e=>op(e)==='node').map(e=>e.goal.label)
  const arrows=effects.filter(e=>op(e)==='arrow').map(e=>pair(e.goal))
  assert.equal(creation.length,new Set(creation).size)
  assert.equal(arrows.length,new Set(arrows.map(x=>JSON.stringify(x))).size)
  const renames=effects.filter(e=>op(e)==='rename')
  const priorName=name=>renames.find(e=>e.goal.label===name)?.prior.label??name
  const named=creation.filter(s=>log.slots.some(x=>x.name===s))
  const shortage=Math.max(0,creation.length-log.slots.length)
  const unknown=count(log.slots,x=>!x.literal&&x.name===undefined)
  const mismatch=Math.min(creation.length,log.slots.length)-named.length
  const newNodes=added.filter(o=>o.kind==='node').map(({id,label})=>({id,label,
    requested:creation.includes(label),inGoal:goal.names.includes(label),everInStory:storyLabels.has(label)}))
  const newEdges=added.filter(o=>o.kind==='edge').map(o=>{
    const p=pair(after.key(o))
    return {id:o.id,pair:p,requested:has(arrows,p),reverse:has(arrows,reversed(p)),inGoal:!!goal.find(after.key(o)).length}
  })
  const losses=removed.map(o=>({id:o.id,key:before.key(o),
    intended:effects.some(e=>op(e)==='delete'&&same(e.prior,before.key(o))&&before.find(e.prior).length===1)}))
  const retitled=[]
  for(const o of before.all.filter(x=>x.kind==='node')){
    const next=after.index.get(o.id)
    if(next&&next.label!==o.label)retitled.push({id:o.id,from:o.label,to:next.label,
      intended:renames.some(e=>e.prior.label===o.label&&e.goal.label===next.label&&before.find(e.prior).length===1)})
  }
  function absence(label){
    if(after.names.includes(label))return null
    if(creation.includes(label))return 'creation'
    if(!before.names.includes(priorName(label)))return 'prior'
    if(priorName(label)!==label)return 'rename'
    return 'lost'
  }
  const observations=effects.map((e,i)=>{
    const {labels,prior}=references(e,old)
    const blocked=prior.filter(k=>before.find(k).length!==1)
    for(const label of labels){
      const s=priorName(label)
      if(old.names.includes(s)&&count(before.names,x=>x===s)!==1)blocked.push({kind:'node',label:s})
    }
    const hit=g.moves[i],action=op(e),result={i,action,hit,blocked}
    if(action==='node'){
      const label=e.goal.label,exact=named.includes(label)
      const reason=hit?'hit':before.names.includes(label)?'nameAlreadyPresent':
        after.names.includes(label)?'duplicateName':!log.archived?'noProgramRecord':
        exact?'nameProposedNoEffect':unknown?'unknownNameHint':!log.slots.length?'noNameSlot':
        shortage?(mismatch?'nameOrSlot':'notEnoughNameSlots'):'wrongName'
      return {...result,label,exact,reason}
    }
    if(action==='arrow'){
      const p=pair(e.goal),missing=p.map(absence)
      const reverse=newEdges.find(x=>same(x.pair,reversed(p)))
      const present=after.find(e.goal),priorPair=before.find(e.goal)
      const id=present.length===1?present[0].id:undefined
      const reason=hit?'hit':priorPair.length?'pairAlreadyPresent':present.length?'duplicatePair':
        missing.includes('prior')?'priorEndpoint':missing.includes('creation')?'newEndpoint':
        missing.includes('rename')?'renamedEndpoint':missing.includes('lost')?'lostEndpoint':
        reverse?'reverse':!log.archived?'noProgramRecord':!calls.length?'noArrowSlot':
        calls.length<arrows.length?'bindingOrSlot':'bindingOrExecution'
      return {...result,pair:p,missing,id,reason,reverse:reverse?.id,
        opportunity:!present.length&&!priorPair.length&&!missing.some(Boolean)}
    }
    const currentMissing=!e.prior&&!!e.goal&&!after.find(e.goal).length||
      !!e.origin&&!after.find(e.origin).length
    return {...result,currentMissing}
  })
  const links=observations.filter(e=>e.action==='arrow')
  const hits=links.filter(x=>x.hit)
  // Reserve one slot for each confirmed surviving success. If an edge
  // cannot be linked to its creator we deliberately leave the ceiling loose.
  const reserved=new Set(hits.filter(x=>calls.some(c=>c.edge===x.id)).map(x=>x.id))
  const opportunities=count(links,x=>x.opportunity)
  const eligible=c=>c.ends.every(end=>end.form!=='new'||
    (c.status==='changed'&&after.index.has(end.bound))||c.status==='unrecorded')
  const free=calls.filter(c=>!reserved.has(c.edge)&&eligible(c))
  const swaps=links.filter(x=>x.opportunity&&x.reverse&&free.some(c=>{
    if(c.edge!==x.reverse||c.ends.some(end=>end.form!=='handle'))return false
    const edge=after.index.get(c.edge)
    return !goal.find(after.key(edge)).length&&edge.start===c.args.from&&edge.end===c.args.to
  }))
  const proposed=calls.map(c=>c.ends.map(x=>x.proposed))
  const known=proposed.filter(p=>p.every(x=>x!==undefined))
  const upper=log.archived?Math.min(opportunities,free.length):opportunities
  const turn={story:r.story,id:r.id,opening:g.first,clean:r.clean,status:r.status,invoked:r.invoked,
    declined:r.approval.length,pass:g.pass,semantic:g.semantic,log,observations,newNodes,newEdges,losses,retitled}
  const first=observations.find(e=>!e.hit)
  turn.first={i:first?.i,reason:describeFirst(first,turn,g)}
  turn.metrics={
    turns:1,required:g.required,achieved:g.achieved,pass:+g.pass,invoked:+r.invoked,
    emptyProgram:+log.empty,missingProgram:+!log.archived,withoutReceipts:+!log.receipts,
    unalignedDrawing:+!log.aligned,declined:turn.declined,
    priorLabelsAbsent:count(old.names,x=>!before.names.includes(x)),
    priorDependenciesMissing:+observations.some(x=>x.blocked.length),
    requestedNodes:creation.length,nodeHits:count(observations,x=>x.action==='node'&&x.hit),
    nodeCalls:count(log.trail,x=>x.action==='node'),quantityCalls:count(log.trail,x=>x.quantity),
    newEndSlots:count(log.slots,x=>x.role!=='name'),nameSlots:log.slots.length,
    requestedNameHints:named.length,nameSlotShortfall:shortage,
    wrongNameLower:Math.max(0,mismatch-unknown),wrongNameUpper:mismatch,unreadableNames:unknown,
    addedNodes:newNodes.length,unrequestedNewLabels:count(newNodes,x=>!x.requested),
    labelsOutsideBoardGoal:count(newNodes,x=>!x.inGoal),labelsNeverInStory:count(newNodes,x=>!x.everInStory),
    removed:losses.length,unrequestedLoss:count(losses,x=>!x.intended),
    lostNodes:count(losses,x=>x.key.kind==='node'),wrongRetitles:count(retitled,x=>!x.intended),
    requestedArrows:arrows.length,arrowHits:hits.length,arrowCalls:calls.length,
    incompleteArrows:count(log.incomplete,x=>x.action==='arrow'),
    skippedArrows:count(calls,x=>x.status==='skipped'),unknownArrows:count(calls,x=>x.status==='unrecorded'),
    arrowSlotShortfall:Math.max(0,arrows.length-calls.length),arrowHintsKnown:known.length,
    requestedPairHints:count(arrows,p=>has(known,p)),reverseHints:count(known,p=>!has(arrows,p)&&has(arrows,reversed(p))),
    sameEndHints:count(known,p=>p[0]===p[1]),addedEdges:newEdges.length,
    reversedAdded:count(newEdges,x=>!x.requested&&x.reverse),edgesOutsideBoardGoal:count(newEdges,x=>!x.inGoal),
    priorEndMissing:count(links,x=>x.missing.includes('prior')),newEndMissing:count(links,x=>x.missing.includes('creation')),
    fixedNodeOpportunities:opportunities,reservedArrows:reserved.size,reverseWitnesses:swaps.length,
    extraArrowsLower:0,extraArrowsUpper:upper,arrowHitsUpper:hits.length+upper
  }
  assert(swaps.length<=upper&&hits.length+upper<=links.length)
  return turn
}

export function summarize(rows){
  const metrics={}
  for(const row of rows)for(const [key,n] of Object.entries(row.metrics))metrics[key]=(metrics[key]??0)+n
  const observations=rows.flatMap(r=>r.observations)
  return {metrics,first:tally(rows.map(x=>x.first.reason)),
    nodes:tally(observations.filter(e=>e.action==='node').map(e=>e.reason)),
    arrows:tally(observations.filter(e=>e.action==='arrow').map(e=>e.reason))}
}
