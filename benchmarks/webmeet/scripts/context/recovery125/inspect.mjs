// Post-run counts for Review 97. This file has no inference or tool imports.
// Never send its labels, spans, flags or estimates to the policy.
import assert from 'node:assert/strict'
const fold=x=>x.normalize('NFC').toLowerCase()
const phrase=(parts,value)=>{
  if(typeof value!=='string'||!value.length)return false
  const wanted=fold(value)
  for(let start=0;start<parts.length;start++){
    let found=''
    for(let j=start;j<parts.length;j++){
      if(j>start&&parts[j].boundary)break
      found+=(j===start?'':' ')+fold(parts[j].value)
      if(found===wanted)return true
      if(found.length>=wanted.length)break
    }
  }
  return false
}
const flags=(parts,labels,lexicon)=>{
  const categories=[]
  if(labels.some(t=>phrase(parts,t)))categories.push('board')
  for(const [category,terms] of Object.entries(lexicon))
    if(terms.some(k=>phrase(parts,k)))categories.push(category)
  return categories
}

// Use the writer delimiter only to measure hypothetical exposure to loss.
// Separately count SOP boundaries, which can mark commas as well as sentences.
export function exposure(source,cut,labels,lexicon){
  if(!source?.length||cut===null||cut===undefined)return {available:false}
  assert(Number.isInteger(cut)&&cut>0&&cut<source.length)
  const before=flags(source.slice(0,cut),labels,lexicon)
  const after=flags(source.slice(cut),labels,lexicon)
  const ranges=[]
  let start=0
  for(let i=1;i<=source.length;i++)if(i===source.length||source[i].boundary){
    ranges.push({start,end:i,hits:flags(source.slice(start,i),labels,lexicon)})
    start=i
  }
  const active=ranges.some(r=>r.hits.length)
  const affected=ranges.filter(r=>active&&!r.hits.length)
  return {available:true,cut,before,after,dropIntro:!before.length&&!!after.length,
    dropRequest:!!before.length&&!after.length,keepAll:!before.length&&!after.length,
    segments:ranges,unmarked:!source[cut].boundary,
    fragmentLoss:affected.some(r=>r.end>cut),
    onlyIntro:affected.length>0&&affected.every(r=>r.end<=cut)&&
      ranges.every(r=>r.start>=cut||affected.includes(r))}
}

function reviewValue(receipt,parts,naming){
  const {type,resolution}=receipt
  if(type!=='tool.draw-set'&&type!=='tool.draw-rename')return {scope:'other'}
  const rename=type==='tool.draw-rename'
  const value=rename?resolution?.resolved?.name:resolution?.resolved?.value
  const raw=rename?resolution?.hint?.name:resolution?.hint?.value
  const evidence=resolution?.used??[]
  const occurrence=phrase(parts,value)
  const supplied=phrase(parts,raw)
  const recorded=evidence.length>0&&evidence.every(s=>phrase(parts,s))
  const named=naming.some(k=>phrase(parts,k))
  // Count occurrences of the replacement, allowing the editor's recorded
  // spelling for a property. Separate direct and indirect support.
  const supported=occurrence||!rename&&(supplied||recorded)
  const known=!!parts.length&&typeof value==='string'
  return {scope:rename?'rename':'set',raw,value,occurrence,supplied,recorded,named,
    known,unsupported:known&&!supported,missingCue:known&&rename&&!named,
    check:known&&(!supported||rename&&!named)}
}

export function recover(record,body,terms){
  const changes=[],found=[],checks=[],incomplete=[]
  for(const [i,step] of (record?.steps??[]).entries()){
    const seen=new Map()
    const region=record.regions?.[i]?.flat()??[]
    for(const r of step.receipts??[]){
      const call=step.calls[r.position-1]
      if(!call&&r.status==='incomplete'){
        incomplete.push({step:i,position:r.position,type:r.type,issue:r.issue})
        continue
      }
      assert.equal(r.type,call.type)
      if(r.type==='tool.draw-find'){
        const matches=r.matches??[]
        for(const id of matches)seen.delete(id)
        if(matches.length===1&&r.status==='found'&&r.resolution?.arm==='place111'&&
           r.resolution.overrode&&r.resolution.confidence==='weak'){
          const hit={id:matches[0],step:i,position:r.position,reason:r.resolution.reason}
          found.push(hit)
          seen.set(hit.id,hit)
        }
        continue
      }
      if(r.status!=='changed')continue
      const operation={step:i,position:r.position,type:r.type}
      changes.push(operation)
      const origin=seen.get(call.args?.target)
      if(!origin)continue
      checks.push({...operation,origin,scope:reviewValue(r,region,terms.naming),
        authored:reviewValue(r,body,terms.naming)})
    }
  }
  return {changes,found,checks,incomplete}
}

export function compare(base,after,trace,view){
  if(!base.observed||!after.observed)return {paired:false}
  const check=trace.checks.filter(r=>r[view].check)
  return {paired:true,won:after.complete&&!base.complete,lost:base.complete&&!after.complete,
    newUnasked:after.unrequested&&!base.unrequested,removedUnasked:base.unrequested&&!after.unrequested,
    newDamage:after.destructive&&!base.destructive,
    recovered:!!trace.found.length,flagged:!!check.length,onlyChange:!!check.length&&trace.changes.length===1,
    missingCue:check.some(r=>r[view].missingCue),unsupported:check.some(r=>r[view].unsupported)}
}
