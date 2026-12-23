// Typed archival observations only. No model, execution or visitor text.
import assert from 'node:assert/strict'
import {isDeepStrictEqual as same} from 'node:util'
import {handle, get, all} from '../../../../../../wireVM-webmeet/wireVMTools/common/wires.mjs'
import {retry} from '../capacity117/trace.mjs'

export const FIND='tool.draw-find', ARROW='tool.draw-arrow'
export const requested=direction=>direction==='goal'||direction==='bothDirections'
export const literal=name=>'literal.'+handle(name)
export const board=scene=>new Map(scene.objects.filter(o=>o.kind==='node').map(o=>[o.id,o.label]))
const one=xs=>xs.length===1?xs[0]:null
const labels=nodes=>[...nodes.values()]
const live=x=>x?.origin==='initial'||x?.origin==='new'||x?.origin==='renamed'
const pair=(edges,a,b)=>edges.some(([x,y])=>a===x&&b===y)
const failed=new Set(['failed','skipped','missing','conflict','ambiguous','incomplete'])

function role(name,edges){
  if(name==null)return 'unknown'
  const source=edges.some(([a])=>a===name),destination=edges.some(([,b])=>b===name)
  return source&&destination?'both':source?'source':destination?'destination':'other'
}

function view(id,nodes,initial,goals){
  const label=nodes.get(id)
  const origin=label==null?'notLive':labels(nodes).filter(x=>x===label).length>1?'duplicate':
    !initial.has(id)?'new':initial.get(id)===label?'initial':'renamed'
  return {id,label,origin,role:label==null?'unknown':origin==='duplicate'?'ambiguous':role(label,goals)}
}

// Exact label identity only. A hint with no exact label can resolve later,
// but the result cannot fill in or improve this earlier observation.
function hint(key,nodes,initial,goals){
  const ids=[...nodes].filter(([,name])=>literal(name)===key).map(([id])=>id)
  if(ids.length===1)return view(ids[0],nodes,initial,goals)
  if(ids.length>1)return {ids,origin:'duplicate',role:'ambiguous'}
  const name=goals.flat().find(v=>literal(v)===key)
  return name!==undefined?{label:name,origin:'missingName',role:role(name,goals)}:
    {origin:key?'unidentified':'unrecorded',role:'unknown'}
}

export function direction(a,b,goals){
  if(!a||!b)return 'noPair'
  if(a.id!=null&&a.id===b.id)return 'sameId'
  if(a.label!=null&&a.label===b.label)return 'sameName'
  if([a,b].some(x=>x.origin==='duplicate'))return 'duplicateLabel'
  if(!live(a)||!live(b))return 'unknown'
  const forward=pair(goals,a.label,b.label),backward=pair(goals,b.label,a.label)
  return forward&&backward?'bothDirections':forward?'goal':backward?'reverse':'unrelated'
}

function lookup(cmd,rc,emitted,nodes,initial,goals){
  const key=cmd.args.query
  const raw=hint(key,nodes,initial,goals)
  const proof=rc?.resolution
  const detail=proof?.rule==='lookup'?proof.hint:undefined
  // This is the tool's provisional result, never a neural decision.
  const direct=detail?.status==='found'&&detail.objects?.length===1?
    view(detail.objects[0],nodes,initial,goals):undefined
  const outcome=one(emitted.filter(w=>w.type==='draw.outcome'))
  const call=one(emitted.filter(w=>w.type===FIND))
  const linked=!!(outcome&&call&&get(outcome,'by')===call.id&&get(call,'query')===key&&
    rc?.type===FIND&&get(outcome,'status')===rc.status&&same(all(outcome,'object'),rc.matches))
  const confirmed=linked&&!rc.issue&&rc.status==='found'&&rc.matches?.length===1?
    view(rc.matches[0],nodes,initial,goals):undefined
  return {key,raw,direct,directStatus:detail?.status??'unrecorded',
    directObjects:detail?.objects,scopeFallback:!!proof?.guessed,guess:!!(outcome&&get(outcome,'guessed')),
    matches:rc?.matches,linked,confirmed,indirect:!!confirmed&&(raw.id!==confirmed.id),
    altered:!!detail&&!!confirmed&&(direct?.id!==confirmed.id)}
}

function arrow(cmd,nodes,initial,goals){
  const ids=[cmd.args.from,cmd.args.to]
  const ends=ids.map(id=>view(id,nodes,initial,goals))
  return {ids,ends,direction:direction(...ends,goals)}
}

function effect(cmd,rc,emitted,nodes,initial,goals){
  if(!rc||rc.issue||rc.status!=='changed')return
  const edge=one(emitted.filter(w=>w.type==='draw.edge'))
  const call=one(emitted.filter(w=>w.type===cmd.type))
  if(!edge||!call)return
  const v=one(emitted.filter(w=>w.type==='draw.view'&&get(w,'object')===edge.id))
  const change=one(emitted.filter(w=>w.type==='draw.result'&&get(w,'by')===call.id&&
    get(w,'status')==='changed'&&get(w,'object')===edge.id))
  if(!v||!change||get(v,'revision')!==get(change,'revision'))return
  if(cmd.type===ARROW&&(get(call,'from')!==cmd.args.from||get(call,'to')!==cmd.args.to))return
  const ids=['from','to'].map(k=>get(v,k)),ends=ids.map(id=>view(id,nodes,initial,goals))
  return {id:edge.id,ids,ends,direction:direction(...ends,goals)}
}

function publish(events,nodes){
  const added=[]
  for(const w of events){
    if(w.type==='draw.node'&&!nodes.has(w.id)){
      nodes.set(w.id,get(w,'label'))
      added.push(w.id)
    }
    if(w.type==='draw.view'&&nodes.has(get(w,'object')))nodes.set(get(w,'object'),get(w,'label'))
    if(w.type==='draw.result'||w.type==='draw.changes')for(const id of all(w,'removed'))nodes.delete(id)
  }
  return added.map(id=>({id,label:nodes.get(id)}))
}

function terminal(step){
  if(step.interrupted)return 'interrupted'
  if(step.error)return 'failed'
  if(step.decisions===step.calls.length+1)return 'stop'
  return 'unknown'
}

function pairOf(a,b,goals){
  return {raw:direction(a.lookup.raw,b.lookup.raw,goals),
    direct:direction(a.lookup.direct,b.lookup.direct,goals),
    continuation:direction(a.lookup.confirmed,b.lookup.raw,goals),
    provisional:direction(a.lookup.confirmed,b.lookup.direct,goals),
    confirmed:direction(a.lookup.confirmed,b.lookup.confirmed,goals),
    sameHint:a.lookup.key===b.lookup.key}
}

function previousPair(events,t,goals){
  const a=events.at(-2),b=events.at(-1)
  if(!a?.lookup||!b?.lookup||a.part!==t.part||b.part!==t.part)return
  const observed=pairOf(a,b,goals)
  const ids=[a.lookup.confirmed?.id,b.lookup.confirmed?.id]
  const order=ids.some(v=>v==null)?'missing':ids[0]===ids[1]?'same':
    same(ids,t.arrow.ids)?'kept':same([...ids].reverse(),t.arrow.ids)?'swapped':'different'
  return {...observed,ids,order}
}

export function trace(input,plan,run){
  const initial=board(input.scene),goals=plan.arrows
  let committed=initial
  const history={failure:false,failedLookup:false,offGoalArrow:false,unrequestedNode:false,
    earlierArrow:false,earlierWrite:false}
  const events=[],parts=[],incomplete=[],uncertain=[]
  for(const [part,step] of run.steps.entries()){
    const nodes=new Map(committed)
    const receipts=new Map((step.receipts??[]).map(r=>[r.position,r]))
    const evidence=new Map((step.observations??[]).map(w=>[w.id,w]))
    assert.equal(receipts.size,step.receipts?.length??0)
    assert.equal(evidence.size,step.observations?.length??0)
    const end=terminal(step)
    parts.push({part,end,count:step.calls.length,decisions:step.decisions,partial:!!step.partial})
    for(const [i,cmd] of step.calls.entries()){
      const position=i+1,rc=receipts.get(position)
      if(rc)assert.equal(rc.type,cmd.type)
      const emitted=(rc?.rows??[]).map(id=>evidence.get(id))
      if(!rc||emitted.some(w=>!w))uncertain.push([part,position,'receipt'])
      const available=emitted.filter(Boolean)
      const status=rc?.status??'unrecorded'
      const t={part,position,type:cmd.type,status,issue:!!rc?.issue,rolledBack:!!step.error||!!run.error,
        retry:retry(step,i,rc,receipts.get(i)),prior:{...history},overrode:!!rc?.resolution?.overrode}
      if(cmd.type===FIND){
        t.lookup=lookup(cmd,rc,available,nodes,initial,goals)
        if(status==='found'&&!t.lookup.linked)uncertain.push([part,position,'unlinkedFound'])
        if(failed.has(status)||rc?.issue)history.failedLookup=true
      }
      if(cmd.type===ARROW){
        t.arrow=arrow(cmd,nodes,initial,goals)
        t.preceding=previousPair(events,t,goals)
        history.earlierArrow=true
      }
      const added=publish(available,nodes)
      if(added.length){
        t.added=added
        if(added.some(o=>!plan.nodes.includes(o.label)))history.unrequestedNode=true
      }
      if(cmd.type===ARROW||available.some(w=>w.type==='draw.edge')){
        t.effect=effect(cmd,rc,available,nodes,initial,goals)
        if(cmd.type===ARROW&&status==='changed'&&!t.effect)uncertain.push([part,position,'unlinkedEffect'])
        if(t.effect&&['reverse','unrelated'].includes(t.effect.direction))history.offGoalArrow=true
      }
      if(status==='changed'&&!rc?.issue)history.earlierWrite=true
      if(failed.has(status)||rc?.issue)history.failure=true
      events.push(t)
    }
    for(const [position,r] of receipts)if(position>step.calls.length){
      incomplete.push({part,position,status:r.status,type:r.type})
      history.failure=true
    }
    if(step.error||step.interrupted)history.failure=true
    if(!step.error)committed=nodes
  }
  if(!same(committed,board(run.scene)))uncertain.push([null,null,'nodeMapMismatch'])
  return {events,parts,incomplete,uncertain}
}

function firstChoice(events,parts,goals){
  const first=events.findIndex(e=>e.lookup)
  const proposal=events.findIndex(e=>e.arrow)
  const raw=events[first],next=events[first+1],third=events[first+2]
  const after=(e,q)=>q?.part===e.part?q.type:'part/'+parts[e.part].end
  const opening=parts[0]?.count?events[0].type:parts[0]?'part/'+parts[0].end:'none'
  const pair=raw&&next?.part===raw.part&&next.lookup?pairOf(raw,next,goals):undefined
  return {opening,first,proposal,beforeAny:first===0&&raw.part===0,
    next:raw?after(raw,next):'noLookup',pair,
    following:pair?after(next,third):'noPair',
    third:pair&&third?.part===raw.part&&third.arrow?third.arrow.direction:undefined}
}

const matches=(x,u,v)=>x&&live(x.ends[0])&&live(x.ends[1])&&x.ids[0]!==x.ids[1]&&
  x.ends[0].label===u&&x.ends[1].label===v
function perEdge(input,plan,run,grade,events,choice){
  const before=new Set(labels(board(input.scene))),initial=new Set(input.scene.objects.map(o=>o.id))
  const now=run?.scene?board(run.scene):null
  const final=now?new Set(labels(now)):null
  const additions=run?.scene?.objects.filter(o=>o.kind==='edge'&&!initial.has(o.id))
    .map(o=>[now.get(o.start),now.get(o.end)])??[]
  const t=events[choice.first]?.lookup
  const arrows=events.filter(e=>e.arrow)
  const details=plan.arrows.map(([a,b],index)=>{
    assert.notEqual(a,b)
    const relate=ref=>!ref?'none':!live(ref)?ref.origin:
      ref.label===a?'source':ref.label===b?'destination':'other'
    const old=Number(before.has(a))+Number(before.has(b))
    const base={index,old,bothDirections:pair(plan.arrows,b,a)}
    if(!grade.observed)return {...base,result:'unobserved'}
    const forward=pair(additions,a,b),reverse=pair(additions,b,a)
    const absent=!final.has(a)||!final.has(b)
    assert.equal(grade.detail.arrow[index],forward)
    const result=forward?'hit':absent?'missingEndpoint':reverse?'reverse':'miss'
    const raw=arrows.filter(e=>matches(e.arrow,a,b))
    const back=arrows.filter(e=>matches(e.arrow,b,a))
    const accepted=events.filter(e=>e.effect&&!e.rolledBack&&matches(e.effect,a,b))
    const first=events[choice.proposal]
    return {...base,result,initial:choice.beforeAny?relate(t.raw):'none',
      hint:relate(t?.raw),direct:relate(t?.direct),confirmed:relate(t?.confirmed),
      firstProposal:!!matches(first?.arrow,a,b),
      firstEffect:!!first&&!first.rolledBack&&!!matches(first.effect,a,b),
      raw:raw.length,opposite:back.length,retries:raw.filter(e=>e.retry).length,
      afterFailure:raw.some(e=>e.prior.failure),afterBadArrow:raw.some(e=>e.prior.offGoalArrow),
      refused:raw.filter(e=>e.issue).length,accepted:accepted.length,
      oppositeAccepted:events.filter(e=>e.effect&&!e.rolledBack&&matches(e.effect,b,a)).length,
      reverseAlso:forward&&reverse}
  })
  if(grade.observed){
    for(const [result,field] of [['hit','arrowHits'],['missingEndpoint','missingEndpoint'],
      ['reverse','reverse']])
      assert.equal(details.filter(r=>r.result===result).length,grade[field],field)
    assert.equal(details.filter(r=>r.result==='miss'||r.result==='reverse').length,grade.missedWithBothPresent)
    assert.equal(additions.length,grade.arrowHits+grade.extraArrows)
  }
  return details
}

const finalFields=['invoked','observed','available','completeSemantic','completeStrict','semantic','strict',
  'unasked','lost','extraArrows','extraNodes','originalChanged','question','failed','clean','partial',
  'refusedCalls','arrowHits','allArrows','missingEndpoint','missedWithBothPresent','reverse','blocked']
export function observe(input,plan,run,grade){
  assert.equal(input.id,plan.id)
  assert.equal(grade.observed,grade.status==='observed')
  assert.equal(grade.invoked,!!run.invoked)
  if(grade.observed)assert(run.invoked&&run.scene&&!run.failure)
  const log=grade.observed?trace(input,plan,run):{events:[],parts:[],incomplete:[],uncertain:[]}
  const choice=firstChoice(log.events,log.parts,plan.arrows)
  const effects=perEdge(input,plan,run,grade,log.events,choice)
  const scored=Object.fromEntries(finalFields.filter(k=>grade[k]!==undefined).map(k=>[k,grade[k]]))
  return {status:grade.status,...scored,choice,effects,...log}
}

export function assigned(input,plan){
  const {id,family,kind,graph,program,arrows}=plan
  const before=new Set(labels(board(input.scene)))
  const presence=arrows.flat().map(name=>before.has(name))
  return {id,family,kind,graph,program,goals:arrows,requested:arrows.length,
    size:arrows.length===0?'none':arrows.length===1?'single':'multi',
    start:!arrows.length?'none':presence.every(Boolean)?'existing':presence.some(Boolean)?'mixed':'new'}
}
