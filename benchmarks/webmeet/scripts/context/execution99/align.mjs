// Evaluation after the frozen run only. No request, model, executor or replay.
import assert from 'node:assert/strict'
import {isDeepStrictEqual as same} from 'node:util'
import {parse} from '../../../../../../wireVM-webmeet/wireVMTools/common/parser.mjs'
import {grade} from '../decomposition90/grade.mjs'
import {judge} from '../visitor97/judgement.mjs'

const nodes=s=>s.objects.filter(o=>o.kind==='node')
function targets(row,notes){
  const {before,expected,scene}=row
  const names=new Map(nodes(before).map(o=>[o.label,o.id]))
  const actual=new Map(nodes(before).map(o=>[o.id,o.id]))
  const created=nodes(expected).filter(o=>!actual.has(o.id))
  const fresh=nodes(scene).filter(o=>!actual.has(o.id))
  for(const o of created){
    const match=fresh.find(n=>n.label===o.label)
    if(match)actual.set(o.id,match.id)
  }
  const wanted=row.effects.map(([kind,name,value],index)=>{
    const goal=notes.goals.find(g=>g.effectIndex===index)
    assert(goal&&goal.operation===kind&&goal.subject===name&&(goal.value??null)===(value??null))
    assert(goal.after.every(i=>i>=0&&i<index))
    const id=kind==='node'?created.shift().id:names.get(name)
    const to=kind==='arrow'?names.get(value):undefined
    assert(id&&(kind!=='arrow'||to))
    if(kind==='rename')names.delete(name)
    if(kind==='node'||kind==='rename')names.set(kind==='node'?name:value,id)
    return {kind,name,value,id,to,after:goal.after,ambiguous:!!goal.ambiguous}
  })
  assert(!created.length)
  // Bind only IDs and check the historical pure grader, never create a board.
  for(const [k,v] of Object.entries(grade(before,scene,{target:expected,wanted})))assert.deepEqual(row[k],v,row.id+' '+k)
  return wanted.map((g,i)=>({...g,index:i,hit:row.hits[i],target:actual.get(g.id),end:actual.get(g.to),
    missingNewObject:g.kind!=='node'&&(!actual.has(g.id)||!!g.to&&!actual.has(g.to)),
    failedBefore:g.after.filter(k=>!row.hits[k])}))
}

const draw='tool.draw-'
const actions=new Set(('arrow at bar bend clear clear-chart complete-link copy delete dimensions group layout '+
  'move node place reconnect redirect redo remove rename reset reverse scale set shape shift stretch swap undo ungroup')
  .split(' ').map(v=>draw+v))
const attr=(w,k)=>{
  const value=w?.attrs[k]?.[0]
  if(!value)return
  return value.startsWith('$')?value.slice(1):value.startsWith('"')?JSON.parse(value):value
}
const keyOf=op=>op?.startsWith('p.')?op.slice(2):op
const lookupResult=r=>({status:r.status,ids:r.matches??r.objects??[],usable:r.status==='found'&&(r.matches??r.objects)?.length===1})
function mutation(c,obs,pending,committed){
  const {type,args,position,status,resolution}=c
  const output=obs.filter(w=>w.type==='draw.result')
  const available=committed&&status==='changed'&&output.length===1
  const id=attr(output[0],'object')
  const views=obs.filter(w=>w.type==='draw.view'&&attr(w,'object')===id)
  const view=available&&views.length===1?views[0]:undefined
  const resolved=resolution?.resolved
  const property=keyOf(resolved?.property??args?.property)
  const operation=type.slice(draw.length)
  const field=operation==='set'?property:operation==='scale'?'size':operation==='complete-link'?'arrow':operation
  const from=field==='arrow'?attr(view,'from')??resolved?.from??args?.from:undefined
  const to=field==='arrow'?attr(view,'to')??resolved?.to??args?.to:undefined
  const target=field==='arrow'?from:available?id:resolved?.target??args?.target
  const value=attr(view,field==='node'||field==='rename'?'label':field==='background'?'fill':field)
  const endpoints=Object.fromEntries(Object.entries(resolution?.endpoints??{}).flatMap(([k,v])=>
    v.result?[[k,lookupResult(v.result)]]:[]))
  return {position,status,type,field,target,to,value,committed:available,view:!!view,
    endpointLookups:endpoints,lookups:pending}
}
function evidence(row){
  const events=[],steps=[]
  for(const [s,t] of row.steps.entries()){
    const step={decisions:t.decisions,calls:[],partial:!!t.partial,error:!!t.error,interrupted:!!t.interrupted}
    const committed=!t.error&&!t.cancelled
    const observations=parse(t.observations.join('\n'))
    let pending=[]
    const orphan=()=>{
      if(!pending.length)return
      events.push({position:pending[0].position,type:'lookupOnly',lookups:pending})
      pending=[]
    }
    for(const [i,r] of t.receipts.entries()){
      const call=t.calls[i]
      assert.equal(i+1,r.position)
      assert(call?call.type===r.type:r.status==='incomplete')
      const position=(s+1)+'.'+(i+1)
      const {type,status,resolution}=r
      const refs=new Set(r.rows)
      const obs=observations.filter(w=>refs.has(w.id))
      const c={position,type,status,args:call?.args}
      if(resolution){
        const {rule,decision,confidence,overrode,guessed,hint,resolved}=resolution
        c.resolution={rule,decision,confidence,overrode,guessed,hint,resolved}
      }
      const prev=step.calls.at(-1)
      step.calls.push(c)
      if(status==='skipped'&&prev?.status==='failed'&&prev.type===type&&same(prev.args,c.args)){
        c.repeatOf=prev.position
        continue
      }
      if(type==='tool.draw-find'){
        const record={position,...lookupResult(r)}
        pending.push(record)
        c.lookup=record
      }else if(actions.has(type)||status==='changed'){
        events.push(mutation({...c,resolution},obs,pending,committed))
        pending=[]
      }else{
        orphan()
      }
    }
    orphan()
    assert(t.receipts.length>=t.calls.length)
    steps.push(step)
  }
  return {events,steps}
}

// Compare typed subjects and operation slots. Avoid inferring the intended
// operation from a label, a query string or the order of sentences.
function agreement(g,e){
  const from=g.target!==undefined&&g.target===e.target
  const flip=g.kind==='arrow'&&g.end!==undefined&&g.target!==undefined&&g.end===e.target&&g.target===e.to
  const subject=g.kind==='node'?false:g.kind==='arrow'?from&&g.end!==undefined&&g.end===e.to:from
  const field=g.kind===e.field
  const family=field||e.type==='tool.draw-set'&&['colour','size'].includes(g.kind)
  const value=g.kind==='node'?e.value===g.name:g.kind==='arrow'?subject:e.value===g.value
  const exact=e.committed&&e.view&&field&&value&&(g.kind==='node'||subject)
  const anchor=subject||flip||g.kind==='arrow'&&(from||!!g.end&&g.end===e.to)
  return {exact,subject,flip,family,field,anchor,value}
}

// Enumerate all tied assignments. Keep strong committed evidence first, then
// same field at the requested object. Preserve disagreements between placing
// an event by operation and placing it by object. No language or order prior.
function alignment(goals,events){
  const grid=goals.map(g=>events.map(e=>agreement(g,e)))
  const best=new Map(),assignment=[],used=new Set()
  const cmp=(x,y)=>x[0]-y[0]||x[1]-y[1]||x[2]-y[2]||x[3]-y[3]
  function visit(i,exact,agreed,linked,n){
    if(i===goals.length){
      const scores=[exact,agreed,linked,n]
      const current=best.values().next().value
      const delta=current?cmp(scores,current.scores):1
      if(delta<0)return
      if(delta>0)best.clear()
      best.set(assignment.join(','),{scores,map:[...assignment]})
      return
    }
    assignment[i]=-1
    visit(i+1,exact,agreed,linked,n)
    for(const [k,a] of grid[i].entries()){
      if(used.has(k))continue
      assignment[i]=k
      used.add(k)
      visit(i+1,exact+Number(a.exact),agreed+Number(a.subject&&a.field),linked+Number(a.anchor||a.family),n+1)
      used.delete(k)
    }
  }
  visit(0,0,0,0,0)
  const maps=[...best.values()].map(x=>x.map)
  const possible=goals.map((_,i)=>[...new Set(maps.map(m=>m[i]))])
  const unassigned=events.filter((_,k)=>!maps.some(m=>m.includes(k))).map(e=>e.position)
  return {possible,grid,unassigned,maps}
}
function attribution(g,choices,events,agreements){
  const alternatives=choices.map(k=>k<0?null:events[k].position)
  const [k]=choices
  const a=agreements[k],e=events[k]
  const unique=choices.length===1&&!!e
  const basis=choices.length>1?'ambiguous':!e?'noAttempt':a.exact?'committed':
    a.subject&&a.field?'subjectAndField':a.anchor?'subject':a.family?'operation':'residual'
  const output={...g,alternatives,basis}
  function result(reason){return {...output,reason}}
  if(unique){
    const lookups=[...e.lookups,...Object.values(e.endpointLookups??{})]
    const got=lookups.filter(l=>l.usable).flatMap(l=>l.ids)
    output.lookup={attempted:lookups.length,unusable:lookups.filter(l=>!l.usable).length,objects:got}
    if(g.target)output.lookup.offeredTarget=got.includes(g.target)
    if(g.end)output.lookup.offeredEnd=got.includes(g.end)
    output.event=e.position
  }
  if(g.hit)return result('hit')
  if(choices.length>1)return result('uncertainAlignment')
  if(!e)return result('noEditAttempt')
  if(e.type==='lookupOnly')return result(output.lookup.unusable?'lookupFailedWithoutEdit':'lookupWithoutEdit')
  if(g.missingNewObject)return result('missingCreatedObject')
  if(!a.family)return result(a.anchor?'differentOperationOnSubject':'differentOperationResidual')
  if(!e.committed){
    if(Object.values(e.endpointLookups).some(l=>!l.usable))return result('unresolvedEndpoint')
    if(output.lookup.unusable)return result('uncommittedAfterLookupFailure')
    return result(e.status==='unchanged'?'unchanged':e.status==='incomplete'?'incompleteArguments':'uncommittedEdit')
  }
  if(!e.view)return result('noObjectReceipt')
  if(g.kind==='node')return result(a.exact?'receiptOnly':'wrongNewLabel')
  if(!a.subject)return result(a.flip?'reversedEndpoints':g.kind==='arrow'?'wrongEndpoints':'wrongSubject')
  if(!a.field)return result('wrongField')
  return result(a.exact?'receiptOnly':'wrongValue')
}

// A raw object pointer is directly comparable. An implicit endpoint search,
// a relative scale and a literal name are not interchangeable with one.
function compareHint(goal,event,command){
  const {hint,rule,overrode}=command.resolution??{}
  if(!event.committed||!event.view||!hint||goal.missingNewObject)return
  const a=agreement(goal,event)
  if(!a.family)return
  let proposed
  if(rule==='name'&&goal.kind==='node'&&typeof hint.name==='string'){
    proposed=hint.name===goal.name
  }else if(rule==='name'&&goal.kind==='rename'&&typeof hint.name==='string'){
    proposed=hint.target===goal.target&&hint.name===goal.value
  }else if(rule==='arrow'&&goal.kind==='arrow'&&hint.from&&hint.to){
    proposed=hint.from===goal.target&&hint.to===goal.end
  }else if((rule==='property'||rule==='size')&&hint.property&&hint.value!==undefined){
    proposed=hint.target===goal.target&&hint.property===goal.kind&&hint.value===goal.value
  }else return
  return {proposed,applied:a.exact,overrode:!!overrode,rule}
}

// A cut may have split a goal. An intact span may have executed several.
// Compare counts without assuming either a span or a call per sentence.
function ceilings(goals,events,grid){
  function matching(allow){
    const owner=new Map()
    function assign(i,seen){
      for(const [k,e] of events.entries()){
        if(seen.has(k)||e.type==='lookupOnly'||e.status==='incomplete'||!allow(grid[i][k],e,goals[i]))continue
        seen.add(k)
        if(!owner.has(k)||assign(owner.get(k),seen)){owner.set(k,i);return true}
      }
      return false
    }
    for(let i=0;i<goals.length;i++)assign(i,new Set())
    return owner.size
  }
  const limits={
    requested:goals.length,
    attempted:matching(()=>true),
    operation:matching(a=>a.family),
    committed:matching((a,e)=>a.family&&e.committed),
    field:matching((a,e)=>a.field&&e.committed),
    target:matching((a,e,g)=>a.field&&e.committed&&(a.subject||g.kind==='node')),
    receipt:matching(a=>a.exact)
  }
  const levels=Object.values(limits)
  assert(levels.every((v,i)=>!i||v<=levels[i-1]))
  return limits
}

// The interval for one symptom is marginal over every tied assignment.
// Minima for distinct symptoms need not happen in the same assignment.
function intervals(maps,goals,grid,events){
  const range={}
  for(const [j,map] of maps.entries()){
    const row={}
    for(const [i,g] of goals.entries())if(!g.hit){
      const {reason}=attribution(g,[map[i]],events,grid[i])
      row[reason]=(row[reason]??0)+1
    }
    for(const key of new Set([...Object.keys(range),...Object.keys(row)])){
      const n=row[key]??0
      const prior=range[key]??{min:j?0:n,max:0}
      range[key]={min:Math.min(prior.min,n),max:Math.max(prior.max,n)}
    }
  }
  return range
}

export function inspect(row,notes){
  const goals=targets(row,notes)
  const secondary=judge(row,notes)
  const {events,steps}=evidence(row)
  const {possible,grid,unassigned,maps}=alignment(goals,events)
  const results=goals.map((g,i)=>attribution(g,possible[i],events,grid[i]))
  const commands=new Map(steps.flatMap(s=>s.calls).map(c=>[c.position,c]))
  for(const g of results)if(g.event&&g.basis!=='residual'){
    const event=events.find(e=>e.position===g.event)
    g.hintComparison=compareHint(g,event,commands.get(g.event))
  }
  const {material,dataLoss,lost,overwritten,wrongLabels,unrelated,extraNodes,extraArrows,reversed,compatible}=secondary
  return {id:row.id,strict:row.success,clean:row.clean,exact:row.exact,changed:row.changed,
    invoked:row.invoked,failed:!!row.failure,unexpected:row.unexpected,wrongValues:row.wrongValues,
    collateral:{material,dataLoss,lost,overwritten,wrongLabels,unrelated,extraNodes,extraArrows,reversed},
    visitorCompatible:compatible,runs:steps.length,alignments:maps.length,goals:results,events,unassigned,steps,
    bounds:intervals(maps,goals,grid,events),capacity:ceilings(goals,events,grid)}
}
