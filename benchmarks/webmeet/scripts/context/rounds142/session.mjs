// The model keeps its real session object. These snapshots are receipts
// only and cannot reconstruct or replace a missing model response.
import {get} from '../../../../../../wireVM-webmeet/wireVMTools/common/wires.mjs'
import {SOPWorldInstance} from '../../../../../../wireVM-webmeet/wireVMTools/common/sop-world-instance.mjs'
import {initial,start} from '../../../../../../wireVM-webmeet/wireVMTools/diagram/scene.mjs'
import {confirmModelReset} from '../../../../../docs/model-comparison/reset-consent.mjs'
import {sha,digest} from './io.mjs'

export const empty=()=>start(initial([]))
export const scoped=(rows,prefix)=>rows.map(w=>({...w,id:prefix+w.id,
  slots:w.slots.map(([k,t,v])=>[k,t,t==='ref'?prefix+v:v])}))
export const region=syntax=>digest(syntax.map(words=>[words,words.sourceOrder??[]]))
export const drawing=rows=>digest(rows.filter(w=>w.type.startsWith('draw.')))

// Private fields are invisible to JSON. Include the ordered wires of each
// immutable SOP instance rather than hashing an empty object.
const frozen=new WeakMap()
function structured(_,v){
  if(v instanceof SOPWorldInstance){
    if(!frozen.has(v))frozen.set(v,digest([...v]))
    return {sop:frozen.get(v)}
  }
  return v instanceof Map?{map:[...v]}:v instanceof Set?{set:[...v]}:v
}
const content=value=>sha(JSON.stringify(value,structured))
export function snapshot(state){
  const {back,forward,...body}=state
  const transcript=body.transcript??[]
  const wires=transcript.flatMap(t=>[...t.request,...t.reply])
  const mark={core:content(body),back:back.map(content),forward:forward.map(content),
    scene:digest(body.scene),focus:body.focus,index:body.index,history:wires.length,
    historyIds:digest(wires.map(w=>w.id)),
    speakers:wires.filter(w=>w.type==='channel.turn').map(w=>get(w,'speaker')),
    transcript:transcript.map(digest),last:body.last,pendingData:body.pending,pending:!!body.pending,clarification:!!body.world?.clarification?.length,
    profile:body.interviewView?.observations?.length??0}
  return {...mark,identity:digest(mark)}
}
export const stackEntry=(scene,focus)=>content([scene,focus])

export async function decision(before,proposal){
  const prompts=[]
  const adopted=await confirmModelReset(before,proposal,(count,action,names)=>{
    prompts.push({count,action,names})
    return false
  })
  return {prompts,blocked:adopted!==proposal,adopted}
}
