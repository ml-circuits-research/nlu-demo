// Offline tracing of typed choices. Neither the editor nor the policy executes here.
import assert from 'node:assert/strict'
import {isDeepStrictEqual as same} from 'node:util'
import {literalSpans} from '../../../../../../wireVM-webmeet/tools/simulation/spans132/literals.mjs'
import {get,all,handle} from '../../../../../../wireVM-webmeet/wireVMTools/common/wires.mjs'
import {retry} from '../capacity117/trace.mjs'
import {matching} from '../capacity117/capacity.mjs'

const add='tool.draw-node'
const literal=x=>'literal.'+handle(x)
const one=items=>items.length===1?items[0]:null
const includes=(a,b)=>a[0]<=b[0]&&a[1]>=b[1]
const sum=values=>values.reduce((n,v)=>n+Number(v),0)
const tally=(items,f)=>sum(items.map(f))
const distinct=xs=>[...new Set(xs)]
const state=scene=>new Map(scene.objects.filter(x=>x.kind==='node').map(o=>[o.id,o.label]))
const status=(q,p,r)=>!p.text?'missingMessage':!q.whole?.syntax?'readingError':
  r.failure?r.reason:!r.invoked?'notInvoked':!r.scene?'missingScene':'observed'
const terminal=s=>s.interrupted?'interrupted':s.error?'failed':
  s.receipts?.some(x=>x.status==='incomplete')?'incomplete':
    s.decisions===s.calls.length+1?'stop':'unknown'
const words=(parts,names)=>literalSpans(parts.map(sourceOrder=>({sourceOrder})),new Set(names.map(literal)))
const intervals=(data,name)=>data?.length?data.spans.get(literal(name))??[]:null

export function assignment(q,p,packet,index){
  const names=p.nodes
  assert.equal(new Set(names).size,names.length)
  assert(!q.scene.objects.length&&names.length)
  const spans=q.whole?.sourceOrder?words([q.whole.sourceOrder],names):null
  const goals=names.map((name,i)=>{
    const times=intervals(spans,name)
    const widths=times&&distinct(times.map(([a,b])=>b-a))
    const degree=p.arrows.filter(edge=>edge.includes(name)).length
    return {i,name,times,degree,mention:!times?'unknown':!times.length?'absent':times.length>1?'repeat':'once',
      width:!times?'unknown':!times.length?'absent':widths.length===1?String(widths[0]):'varied'}
  })
  return {id:q.id,family:p.family,packet,index,program:p.program,phase:p.phase,teacher:p.teacher.whole,
    graph:p.graph,arrows:p.arrows.map(edge=>edge.map(name=>{
      const loc=names.indexOf(name)
      assert(loc>=0)
      return loc
    })),goals}
}

function linked(call,receipt,rows){
  const pick=t=>one(rows.filter(w=>w.type===t))
  if(!receipt||receipt.issue||receipt.status!=='changed'||receipt.type!==call.type)return
  const head=pick(call.type),rev=pick('draw.revision'),out=pick('draw.result')
  if(!head||!rev||!out||get(rev,'by')!==head.id||get(out,'by')!==head.id||
      get(out,'revision')!==rev.id||get(out,'status')!=='changed')return
  if(Object.entries(call.args).some(([key,id])=>get(head,key)!==id))return
  return {revision:rev.id,object:get(out,'object')}
}

// A shorter selected span can coincide with part of several requested names.
// Preserve every supported comparison instead of assigning the call to one.
export function alternatives(chosen,required){
  if(!chosen?.length||!required?.length)return []
  const findings=new Set()
  for(const c of chosen)for(const t of required){
    if(same(c,t))findings.add('equal')
    else if(includes(t,c))findings.add('shorter')
    else if(includes(c,t))findings.add('longer')
    else if(c[0]<t[1]&&t[0]<c[1])findings.add('crossing')
  }
  return [...findings].sort()
}

function calls(p,r,projection){
  const known=new Map(),parts=[],events=[],missing=[],uncertain=[],labels=new Map(p.nodes.map(x=>[literal(x),x]))
  let live=known
  for(const [part,step] of r.steps.entries()){
    const available=projection.parts?.[part]
    const group=r.regions?.[part]
    const seen=group?words(group,[...p.nodes,...(available?.names??[])]):null
    const receipts=new Map((step.receipts??[]).map(x=>[x.position,x]))
    const observed=new Map((step.observations??[]).map(w=>[w.id,w]))
    assert.equal(receipts.size,step.receipts?.length??0)
    assert.equal(observed.size,step.observations?.length??0)
    const nodes=new Map(live),before=[...nodes.values()]
    const rolledBack=!!(step.error||r.error||r.cancelled)
    for(const [j,c] of step.calls.entries()){
      const at=events.length,pos=j+1,rc=receipts.get(pos)
      if(rc)assert.equal(rc.type,c.type)
      const rows=(rc?.rows??[]).map(id=>observed.get(id)).filter(Boolean)
      if(!rc||rows.length!==rc.rows?.length)uncertain.push([at,'receipt'])
      const isRetry=retry(step,j,rc,receipts.get(j))
      const proof=linked(c,rc,rows)
      const facts={at,part,pos,type:c.type,retry:isRetry,status:rc?.status??'unknown',
        issue:!!rc?.issue,rolledBack,override:!!rc?.resolution?.overrode}
      const value=id=>available?.values.get(id)??labels.get(id)
      const args=Object.entries(c.args).flatMap(([role,id])=>{
        const index=p.nodes.indexOf(value(id))
        return index<0?[]:[[role,index]]
      })
      if(args.length)facts.requested=args
      if(c.type===add){
        const pointer=c.args.name,raw=value(pointer)
        const coords=raw==null?null:intervals(seen,raw)
        const proposed=p.nodes.indexOf(raw)
        const overlaps=[]
        if(proposed<0&&raw!=null)for(const [i,label] of p.nodes.entries()){
          const modes=alternatives(coords,intervals(seen,label))
          if(modes.length)overlaps.push([i,modes])
        }
        facts.choice={pointer,raw:raw??null,proposed,coords,overlaps,
          repeated:raw!=null&&[...nodes.values()].includes(raw),
          linked:!!proof,disclosure:rc?.resolution?.decision,confidence:rc?.resolution?.confidence}
        if(available&&!available.values.has(pointer))uncertain.push([at,'outsideOffer'])
      }
      const created=[],renamed=[],removed=[]
      for(const w of rows)if(w.type==='draw.node'&&!nodes.has(w.id)){
        const label=get(w,'label')
        const view=one(rows.filter(v=>v.type==='draw.view'&&get(v,'object')===w.id))
        const verified=!!(proof&&view&&proof.object===w.id&&proof.revision===get(view,'revision')&&
          get(view,'label')===label&&get(w,'id')===w.id)
        created.push({id:w.id,label,verified})
        if(!verified)uncertain.push([at,'unlinkedCreation'])
        nodes.set(w.id,label)
      }
      for(const w of rows)if(w.type==='draw.view'){
        const id=get(w,'object'),label=get(w,'label')
        if(nodes.has(id)&&nodes.get(id)!==label){
          const verified=!!proof&&get(w,'revision')===proof.revision
          renamed.push({id,old:nodes.get(id),label,verified})
          if(!verified)uncertain.push([at,'unlinkedRename'])
          nodes.set(id,label)
        }
      }
      for(const w of rows)if(w.type==='draw.result'||w.type==='draw.changes'){
        for(const id of all(w,'removed'))if(nodes.has(id)){
          removed.push({id,label:nodes.get(id),verified:!!proof})
          nodes.delete(id)
        }
      }
      if(created.length)facts.created=created
      if(renamed.length)facts.renamed=renamed
      if(removed.length)facts.removed=removed
      if(facts.choice&&proof&&!created.length)uncertain.push([at,'absentCreatedNode'])
      events.push(facts)
    }
    for(const rc of receipts.values())if(rc.position>step.calls.length)
      missing.push({part,pos:rc.position,type:rc.type,status:rc.status})
    if(!rolledBack)live=nodes
    const local=events.filter(e=>e.part===part),attempted=local.filter(e=>e.choice&&!e.retry)
    const offered=available?p.nodes.flatMap((name,i)=>available.direct.has(name)?[i]:[]):null
    const final=local.at(-1)
    const end=terminal(step)
    const stoppedAfterOne=end==='stop'&&attempted.length===1&&final===attempted[0]
    const stoppedAfterOneCreated=stoppedAfterOne&&!!final.created?.some(t=>t.verified)&&!rolledBack
    parts.push({part,before,after:[...live.values()],end,rolledBack,calls:local.length,decisions:step.decisions,
      attempts:attempted.map(c=>c.at),offered,stoppedAfterOne,stoppedAfterOneCreated,
      remainingAtStop:end==='stop'?offered?.filter(i=>![...live.values()].includes(p.nodes[i])):undefined})
  }
  if(!same(live,state(r.scene)))uncertain.push([null,'nodeMapMismatch'])
  return {events,parts,missing,uncertain}
}

const verified=(event,label)=>event.created?.some(x=>x.verified&&x.label===label)
const published=(event,label)=>verified(event,label)||event.renamed?.some(x=>x.verified&&x.label===label)

function trajectory(g,projection,t,final){
  const name=g.name
  const attempts=t.events.filter(e=>e.choice&&!e.retry)
  const picked=attempts.filter(e=>e.choice.raw===name)
  const exposed=projection.parts?.flatMap((part,i)=>part.direct.has(name)?[i]:[])??null
  const current=projection.parts?.flatMap((part,i)=>part.names.has(name)?[i]:[])??null
  const active=exposed?.filter(i=>t.parts[i].attempts.length)??null
  const born=t.events.filter(e=>published(e,name))
  const retained=born.filter(e=>!e.rolledBack)
  const accepted=picked.filter(e=>!e.rolledBack&&verified(e,name))
  const corrected=retained.filter(e=>e.choice?.raw!=null&&e.choice.raw!==name&&verified(e,name))
  const received=[...final].flatMap(([id,title])=>title===name?[id]:[])
  const used=t.events.filter(e=>!e.retry&&e.type!==add&&e.requested?.some(([,i])=>g.i===i))
  const discarded=t.events.filter(e=>!e.rolledBack&&(e.removed?.some(x=>x.label===name&&x.verified)||
    e.renamed?.some(x=>x.old===name&&x.verified)))
  const whole=projection.whole?.direct.has(name)??null
  const wholeLiteral=projection.whole?.names.has(name)??null
  const changedAway=picked.filter(e=>!e.rolledBack&&e.created?.some(x=>x.verified&&x.label!==name))
  const rejected=picked.filter(e=>e.issue)
  const hit=received.length>0
  let outcome
  if(hit){
    outcome=accepted.length?'direct':corrected.length?'correctedToName':
      retained.some(e=>e.renamed?.length)?'renamedToName':retained.length?'otherPublisher':'untracedHit'
  }else if(retained.length)outcome=discarded.length?'removedOrRenamed':'retainedThenMissing'
  else if(born.length)outcome='rolledBack'
  else if(changedAway.length)outcome='changedAway'
  else if(picked.length)outcome=picked.length===rejected.length?'refused':'selectedUnknown'
  else if(exposed===null||attempts.some(e=>e.choice.raw==null))outcome='unknownProjection'
  else if(!exposed.length)outcome=whole?'lostOnSplit':g.times===null?'unknownSpelling':
    !g.times.length?'noExactSpelling':'noWholeLiteral'
  else if(!attempts.length)outcome='noCreateCall'
  else if(!active.length)outcome='callsElsewhere'
  else outcome='otherNameSelected'
  return {hit,outcome,received,whole,wholeLiteral,exposed,current,active,
    picked:picked.map(e=>e.at),direct:accepted.map(e=>e.at),corrected:corrected.map(e=>e.at),
    changedAway:changedAway.map(e=>e.at),rejected:rejected.map(e=>e.at),
    published:born.map(e=>e.at),retained:retained.map(e=>e.at),discarded:discarded.map(e=>e.at),
    usedElsewhere:used.map(e=>e.at),
    onEarlyStop:!!exposed?.some(i=>t.parts[i].stoppedAfterOneCreated&&t.parts[i].remainingAtStop.includes(g.i))}
}

export function bound(names,attempts,projection){
  if(!projection.parts||attempts.some(c=>c.choice.raw==null||
     !projection.parts[c.part]?.direct.has(c.choice.raw)))return null
  const accessible=names.filter(x=>projection.parts.some(p=>p.direct.has(x)))
  const rawNames=new Set(attempts.map(e=>e.choice.raw))
  const offered=names.filter(x=>rawNames.has(x)).length
  const count=Math.min(names.length,attempts.length),union=Math.min(accessible.length,count)
  const matched=matching(names,attempts,(name,t)=>projection.parts[t.part].direct.has(name))
  assert(names.length>=count&&count>=union&&union>=matched&&matched>=offered)
  return {requested:names.length,count,union,matched,selected:offered,
    tooFew:names.length-count,notAvailable:count-union,misaligned:union-matched,notChosen:matched-offered}
}

export function measure(q,p,a,r,grade,reader){
  const disposition=status(q,p,r),observed=disposition==='observed'
  if(grade)assert.equal(grade.status,disposition)
  if(!observed)return {disposition,observed,invoked:!!r.invoked,titles:p.nodes.map(()=>null)}
  const projection=reader.read(q.whole,r)
  assert(r.steps.length>0&&r.steps.every(s=>Array.isArray(s.calls)))
  const final=state(r.scene)
  const t=calls(p,r,projection)
  const titles=a.goals.map(g=>trajectory(g,projection,t,final))
  const count=tally(titles,x=>x.hit),extra=final.size-count
  const absent=titles.flatMap((x,i)=>!x.hit?[i]:[])
  const wrong=[...final].filter(([,name])=>!p.nodes.includes(name))
  const duplicates=extra-wrong.length
  const missingEdges=a.arrows.filter(pair=>pair.some(i=>!titles[i].hit))
  if(grade){
    assert.deepEqual(titles.map(x=>x.hit),grade.detail.node)
    assert.equal(count,grade.nodeHits)
    assert.equal(extra,grade.extraNodes)
    assert.equal(missingEdges.length,grade.missingEndpoint)
  }
  const attempted=t.events.filter(c=>c.choice&&!c.retry)
  const last=t.parts.at(-1)
  const capacity=bound(p.nodes,attempted,projection)
  const releases=t.parts.filter(step=>step.end==='stop'&&step.stoppedAfterOneCreated)
  const resolved=attempted.map(x=>x.choice.raw).filter(name=>name!=null)
  const one=attempted.length===1
  const facts={requested:titles.length,finalNodes:final.size,hits:count,missing:absent.length,extra,
    wrong:wrong.length,duplicates,missingEdges:missingEdges.length,
    bothEndsAbsent:tally(missingEdges,pair=>pair.every(i=>!titles[i].hit)),
    allNames:!absent.length,exactNames:!absent.length&&!extra,someNames:count>0&&!!absent.length,
    noNames:count===0,noAttempt:!attempted.length,oneAttempt:one,oneAttemptAndMissing:one&&!!absent.length,
    oneAttemptImmediateStop:one&&last.stoppedAfterOne,
    oneCreatedImmediateStop:one&&last.stoppedAfterOneCreated,
    oneCreatedImmediateStopMissing:one&&last.stoppedAfterOneCreated&&!!absent.length,
    immediateStopWithLocalGap:releases.some(step=>step.remainingAtStop?.length),
    anyIncompleteName:t.missing.some(e=>e.type===add),uncertain:t.uncertain.length>0,
    failed:!!r.error,partial:!!r.partial,clean:!!r.clean,unknownProjection:!!projection.reason,
    split:t.parts.length>1,lastStop:last.end==='stop',allStop:t.parts.every(s=>s.end==='stop'),
    attempts:attempted.length,retries:tally(t.events,e=>!!e.choice&&e.retry),
    tooFew:attempted.length<titles.length,
    selected:tally(titles,e=>!!e.picked.length),selectedLost:tally(titles,e=>!!e.picked.length&&!e.hit),
    notSelectedHit:tally(titles,e=>!e.picked.length&&e.hit),
    repeatedHint:resolved.length-distinct(resolved).length,
    ...(grade?{complete:grade.completeSemantic,unasked:grade.unasked,blocked:grade.blocked}:{})}
  return {disposition,observed,invoked:true,projection:projection.reason??null,signature:projection.signature,
    titles,final:[...final],wrong,absent,facts,capacity,...t}
}
