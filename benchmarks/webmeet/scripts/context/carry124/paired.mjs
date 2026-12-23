// Analysis of frozen grades. Changes are paired by story, turn and effect index.
// The unit of a turn is the original whole visitor message.
import assert from 'node:assert/strict'
import {isDeepStrictEqual as same} from 'node:util'
import {modes} from './inputs.mjs'

const count=(rows,f)=>rows.filter(f).length
const sum=(rows,f)=>rows.reduce((n,row)=>n+f(row),0)
const table=(keys,f)=>Object.fromEntries(keys.map(key=>[key,f(key)]))
const selectors={
  all:()=>true,
  openings:r=>!r.at,
  followups:r=>r.at>0,
  priorBoardWrong:r=>r.at>0&&!r.before.semantic,
  priorBoardRight:r=>r.at>0&&r.before.semantic,
  priorBoardRightFocusOrPendingWrong:r=>r.at>0&&r.before.semantic&&(!r.before.focus||!r.before.noPending),
  priorBoardExact:r=>r.at>0&&r.before.scene&&r.before.focus&&r.before.noPending,
  firstLoss:r=>r.firstLoss,
  afterLoss:r=>r.afterLoss
}

export function turnGrade(raw,gold,placements,{compare,changed}){
  const view=compare(raw.scene,gold.after.scene,placements)
  const edited=raw.before.revision!==raw.scene.revision
  const moves=gold.effects.map(e=>changed(e,raw.before,raw.scene))
  return {id:raw.id,first:!gold.before.index,edited,pass:raw.clean&&edited&&view.semantic,
    ...view,required:moves.length,achieved:moves.filter(Boolean).length,moves,
    removed:raw.before.objects.filter(o=>!raw.scene.objects.some(p=>p.id===o.id)).map(o=>o.id)}
}

export function stateBefore(raw,audit,gold,placements,compare){
  const {scene,focus,pending}=gold.before
  assert(!pending)
  return {...compare(raw.before,scene,placements),scene:same(raw.before,scene),focus:audit.priorFocus===focus,
    noPending:!audit.priorPending,priorFocus:audit.priorFocus,referenceFocus:focus,
    priorPending:audit.priorPending,historySame:audit.prior.transcriptHash===gold.before.history}
}

export function extra(raw,audit,gold){
  const pieces=audit.detail.circuits?.length??1
  return {clean:raw.clean,refused:raw.status==='refused',question:!!raw.pending,partial:!!raw.partial,
    confirmations:raw.approval.length,decisions:raw.decisions,circuits:pieces,focus:raw.focus===gold.after.focus,
    scene:same(raw.scene,gold.after.scene),historyTurns:audit.prior.transcript.length,
    nonDrawing:(raw.receipts??[]).filter(t=>t.type&&!t.type.startsWith('tool.draw-')).map(t=>t.type)}
}

export function effects(rows,a,b){
  const groups={}
  for(const row of rows)for(const [j,type] of row.effects.entries()){
    const bin=groups[type]??={both:0,leftOnly:0,rightOnly:0,neither:0}
    const x=row[a].moves[j],y=row[b].moves[j]
    bin[x?(y?'both':'leftOnly'):(y?'rightOnly':'neither')]++
  }
  return groups
}
function summary(rows,mode){
  const data=rows.map(r=>r[mode])
  return {n:data.length,cleanCorrect:count(data,r=>r.pass),semantic:count(data,r=>r.semantic),
    coordinates:count(data,r=>r.coordinates),sceneAndFocus:count(data,r=>r.scene&&r.focus),
    required:sum(data,r=>r.required),achieved:sum(data,r=>r.achieved),allEffects:count(data,r=>r.achieved===r.required),
    edited:count(data,r=>r.edited),removals:count(data,r=>r.removed.length),questions:count(data,r=>r.question),
    refused:count(data,r=>r.refused),partial:count(data,r=>r.partial),consent:sum(data,r=>r.confirmations),
    nonDrawing:count(data,r=>r.nonDrawing.length),historyExchanges:sum(data,r=>r.historyTurns)}
}

export function paired(rows,left,right){
  const pass=(r,key)=>r[key].pass
  const leftOnly=rows.filter(r=>pass(r,left)&&!pass(r,right))
  const rightOnly=rows.filter(r=>!pass(r,left)&&pass(r,right))
  const both=count(rows,r=>pass(r,left)&&pass(r,right))
  const neither=rows.length-both-leftOnly.length-rightOnly.length
  const matched=rows.map(r=>{
    const x=r[left],y=r[right]
    assert.equal(x.moves.length,y.moves.length)
    return x.moves.map((done,j)=>Number(y.moves[j])-Number(done))
  }).flat()
  return {left,right,n:rows.length,both,neither,leftOnly:leftOnly.length,rightOnly:rightOnly.length,
    effects:{n:matched.length,rightOnly:count(matched,x=>x===1),leftOnly:count(matched,x=>x===-1)},
    allLeftEffectsButLostBoard:count(rightOnly,r=>r[left].achieved===r[left].required&&!r[left].semantic),
    allRightEffectsButLostBoard:count(leftOnly,r=>r[right].achieved===r[right].required&&!r[right].semantic)}
}

export function summarise(rows){
  const groups=table(Object.keys(selectors),key=>{
    const selected=rows.filter(selectors[key])
    return {conditions:table(modes,m=>summary(selected,m)),
      ownToCertified:paired(selected,'own','certified'),
      ownToLoadWorld:paired(selected,'own','loadWorld'),
      loadWorldToCertified:paired(selected,'loadWorld','certified')}
  })
  const patterns={}
  for(const row of rows.filter(selectors.followups)){
    const key=modes.map(m=>Number(row[m].pass)).join('')
    ;(patterns[key]??=[]).push(row.id)
  }
  const stories=table([...new Set(rows.map(r=>r.story))],id=>{
    const selected=rows.filter(r=>r.story===id)
    return {firstOwnLoss:selected.find(r=>r.firstLoss)?.id??null,
      count:table(modes,m=>count(selected,r=>r[m].pass)),ownFinal:selected.at(-1).own.semantic}
  })
  const remaining=rows.filter(r=>r.at>0)
  return {groups,followupPatterns:{key:modes,ids:patterns},stories,
    actuallyComplete:count(Object.values(stories),s=>!s.firstOwnLoss),
    finalBoard:count(Object.values(stories),s=>s.ownFinal),
    followupEffects:{ownToCertified:effects(remaining,'own','certified'),
      loadWorldToCertified:effects(remaining,'loadWorld','certified')}}
}
