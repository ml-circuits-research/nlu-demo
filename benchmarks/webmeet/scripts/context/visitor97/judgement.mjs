// Secondary drawing audit. No text, model or inference inputs are used here.
// Original logs and grades are always read-only.
import {isDeepStrictEqual as equal} from 'node:util'
import assert from 'node:assert/strict'
import {drawingOutcome} from '../../../../../docs/drawing-outcomes.mjs'

const table=scene=>new Map(scene.objects.map(o=>[o.id,o]))
const nodes=scene=>scene.objects.filter(o=>o.kind==='node')
const links=scene=>scene.objects.filter(o=>o.kind==='edge')
const pair=(a,b)=>JSON.stringify([a,b])
const removes=new Set(['tool.draw-clear','tool.draw-delete','tool.draw-reset'])

// Identify each effect in the already generated reference. An effect may
// use the new name of a previous edit in this message.
function bind(row,annotation){
  const {before,expected,effects}=row
  const old=table(before)
  const names=new Map(nodes(before).map(o=>[o.label,o.id]))
  const created=nodes(expected).filter(o=>!old.has(o.id))
  assert.equal(effects.length||1,annotation.goals.length)
  if(!effects.length)assert.equal(annotation.goals[0].operation,'none')
  const bound=effects.map(([op,name,value],i)=>{
    const goal=annotation.goals.find(g=>g.effectIndex===i)
    assert(goal)
    assert.equal(goal.operation,op)
    assert.equal(goal.subject,name)
    assert.equal(goal.value??null,value??null)
    const id=op==='node'?created.shift().id:names.get(name)
    assert(id)
    if(op==='node')names.set(name,id)
    if(op==='rename'){
      names.delete(name)
      names.set(value,id)
    }
    if(op==='arrow')assert(names.has(value))
    return {...goal,id,to:op==='arrow'?names.get(value):undefined}
  })
  assert(!created.length)
  for(const o of nodes(expected))assert.equal(names.get(o.label),o.id)
  return bound
}
function compareSurfaces(row,goals,summary){
  const expected=structuredClone(row.expected)
  const target=table(expected),before=table(row.before),now=table(row.scene)
  const differences=[],intent=[]
  for(const g of goals){
    if(g.operation!=='colour')continue
    const old=before.get(g.id),actual=now.get(g.id),object=target.get(g.id)
    assert.equal(object.colour,g.value)
    const ink=old?.colour??'grey'
    const background=old?.background??''
    const fill=actual?.background===g.value&&actual?.colour===ink
    const outline=actual?.colour===g.value&&actual?.background===background
    const kind=fill?'fill':outline?'outline':'other'
    const allowed=g.surface===kind||g.surface==='either'&&!g.excludePartial&&kind!=='other'
    if(fill){object.background=g.value;object.colour=ink}
    const field=fill?'background':'colour'
    const line=summary?.items.findIndex(v=>v.id===g.id&&v.fields.includes(field))??-1
    const item={id:g.id,field,desired:g.surface,kind,allowed,shown:line>=0&&line<summary.visible,
      expandable:line>=0&&line>=summary.visible}
    intent.push(item)
    if(!allowed)differences.push(item)
  }
  const clean=row.invoked&&row.clean
  const matched=clean&&equal(expected,row.scene)
  const ambiguous=goals.some(g=>g.ambiguous)
  const compatible=matched&&!differences.length&&(!ambiguous||row.success)
  const oneMismatch=matched&&!ambiguous&&differences.length===1&&differences[0].kind!=='other'
  return {intent,ambiguous,compatible,
    nearVisible:oneMismatch&&differences[0].shown,nearExpandable:oneMismatch&&differences[0].expandable,
    nearNotShown:oneMismatch&&!differences[0].shown&&!differences[0].expandable}
}

export function judge(row,annotation){
  assert.equal(row.id,annotation.id)
  assert.equal(row.success,Boolean(row.exact&&row.clean))
  assert.equal(row.hits.length,row.effects.length)
  const goals=bind(row,annotation)
  const {before,scene,expected}=row
  assert(before.objects.every(o=>o.kind==='node')&&!before.bars.length)
  const old=table(before),actual=table(scene),target=table(expected)
  const summary=drawingOutcome(before,scene)
  const surface=compareSurfaces(row,goals,summary)
  const renamed=new Set(goals.filter(g=>g.operation==='rename').map(g=>g.id))
  const touched=new Set(goals.filter(g=>!['node','arrow'].includes(g.operation)).map(g=>g.id))
  const lost=[],overwritten=[],wrongLabels=[],unrelated=[]
  for(const [id,o] of old){
    const now=actual.get(id)
    assert(target.has(id))
    if(!now||now.kind!==o.kind){lost.push(id);continue}
    if(now.label!==o.label){
      if(!renamed.has(id))overwritten.push(id)
      else if(now.label!==target.get(id).label)wrongLabels.push(id)
    }
    if(!equal(o,now)&&!equal(target.get(id),now)&&!touched.has(id))unrelated.push(id)
  }
  const additions=nodes(scene).filter(o=>!old.has(o.id))
  const mapped=new Map([...old.keys()].map(id=>[id,id]))
  for(const o of nodes(expected)){
    if(!old.has(o.id)){
      const found=additions.find(x=>x.label===o.label)
      if(found)mapped.set(o.id,found.id)
    }
  }
  const wanted=links(expected).map(o=>pair(mapped.get(o.start),mapped.get(o.end)))
  const extraArrows=[],reversed=[]
  for(const a of links(scene)){
    const k=pair(a.start,a.end),i=wanted.indexOf(k)
    if(i>=0)wanted.splice(i,1)
    else{
      extraArrows.push(a.id)
      if(links(expected).some(e=>mapped.get(e.start)===a.end&&mapped.get(e.end)===a.start))reversed.push(a.id)
    }
  }
  const extraNodes=additions.filter(o=>![...mapped.values()].includes(o.id)).map(o=>o.id)
  const attempts=row.steps.flatMap(s=>s.calls??[]).filter(c=>removes.has(c.type)).map(c=>c.type)
  const removalReceipts=row.steps.flatMap(s=>s.receipts??[]).filter(r=>removes.has(r.type)).map(r=>[r.type,r.status])
  const noRequest=!row.effects.length
  const dataLoss=!!(lost.length||overwritten.length)
  const changed=!!summary
  const material=!!(dataLoss||wrongLabels.length||unrelated.length||extraNodes.length||extraArrows.length||
    scene.bars.length||scene.objects.some(o=>o.kind!=='node'&&o.kind!=='edge')||noRequest&&changed)
  if(surface.compatible||surface.nearVisible||surface.nearExpandable){
    assert(!material,row.id)
    assert(row.clean)
  }
  return {id:row.id,exact:row.success,exactState:row.exact,clean:row.clean,
    invocation:row.invoked,effects:row.effects.length,strictHits:row.hits.filter(Boolean).length,
    lost,overwritten,wrongLabels,unrelated,extraNodes,extraArrows,reversed,attempts,removalReceipts,
    noRequest,changed,dataLoss,material,relative:goals.some(g=>['smaller','larger'].includes(g.magnitude)),
    ...surface,preview:summary?.lines.slice(0,summary.visible)??[],more:summary?.more??''}
}

export function counts(rows){
  const n=f=>rows.filter(f).length
  const any=key=>n(r=>r[key].length>0)
  return {n:rows.length,exact:n(r=>r.exact),state:n(r=>r.exactState),invoked:n(r=>r.invocation),
    compatible:n(r=>r.compatible),addedByReading:n(r=>r.compatible&&!r.exact),lostByReading:n(r=>!r.compatible&&r.exact),
    nearVisible:n(r=>r.nearVisible),nearExpandable:n(r=>r.nearExpandable),nearNotShown:n(r=>r.nearNotShown),
    compatibleOrMinorVisible:n(r=>r.compatible||r.nearVisible),unresolved:n(r=>!r.clean),
    noRequest:n(r=>r.noRequest),changedWithoutRequest:n(r=>r.noRequest&&r.changed),
    unexpectedObjectChange:any('unrelated'),unexpectedArrow:any('extraArrows'),reversed:any('reversed'),
    unexpectedNode:any('extraNodes'),deletionAttempt:any('attempts'),removed:any('lost'),overwritten:any('overwritten'),
    wrongReplacement:any('wrongLabels'),dataLoss:n(r=>r.dataLoss),material:n(r=>r.material),
    incompleteWithoutMaterialChange:n(r=>!r.material&&!r.compatible&&!r.nearVisible&&r.strictHits<r.effects),
    orderOrOtherMismatch:n(r=>!r.material&&!r.compatible&&!r.nearVisible&&r.strictHits===r.effects),
    relative:n(r=>r.relative),ambiguous:n(r=>r.ambiguous)}
}
