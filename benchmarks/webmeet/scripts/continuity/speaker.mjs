// Reference replay only. Count the actual addressed entity, including pending answers.
import {createInterface} from 'node:readline'
import {openModel} from '../../../../../wireVM-webmeet/models/common/release.mjs'
import {begin,parseProgram} from '../../../../../wireVM-webmeet/wireVMTools/common/vm.mjs'
import {restore} from '../../../../../wireVM-webmeet/wireVMTools/common/state.mjs'
import {get} from '../../../../../wireVM-webmeet/wireVMTools/common/wires.mjs'
import {open} from '../../../../../wireVM-webmeet/wireVMTools/profiling/frames.mjs'
import {sentences} from '../../../../../wireVM-webmeet/models/common/training/translate.mjs'
import {initial,start} from '../../../../../wireVM-webmeet/wireVMTools/diagram/scene.mjs'
import {registry} from '../../../../../wireVM-webmeet/wireVMTools/common/registry.mjs'
import diagram from '../../../../../wireVM-webmeet/wireVMTools/diagram/index.mjs'
import profiling from '../../../../../wireVM-webmeet/wireVMTools/profiling/index.mjs'
import knowledge from '../../../../../wireVM-webmeet/wireVMTools/knowledge/index.mjs'
import misc from '../../../../../wireVM-webmeet/wireVMTools/misc/index.mjs'
const {runtime}=await openModel('wireVSS',{weights:false,tools:registry([diagram,profiling,knowledge,misc])})
const {host,lib,parse}=runtime
async function replay(group){
  const ext=!!group[0].module
  let state=ext?start(initial([])):restore(host,group[0].initial_world)
  const out=[]
  for(const r of group){
    const sop=sentences(r.syntax)
    const tx=ext?open(host,lib,parse,state,sop):begin(host,parse,state,sop)
    const calls=parseProgram(r.calls)
    for(const c of calls)await tx.step(c)
    const answer=tx.finish()
    const before=state.world?.journal?.length??0
    state=answer.session
    if(ext&&answer.response!==r.expected)throw Error('Changed response '+r.session+' '+r.turn)
    if(r.example==='context')continue
    const fields=new Set(),writes=new Set(),asked=new Set()
    const objects=new Map([...host.public,...answer.events].map(w=>[w.id,w]))
    for(const w of answer.events){
      if(w.type==='dialog.finding'&&get(w,'subject')==='user')fields.add(get(w,'field'))
      if(w.type==='dialog.address'){
        const who=objects.get(get(w,'subject')),field=objects.get(get(w,'field'))
        if(who&&get(who,'key')==='user')fields.add(get(field,'name'))
      }
    }
    for(const f of state.world.journal.slice(before))if(f.subject==='user'){
      writes.add(f.field)
      fields.add(f.field)
    }
    const [user,,field]=state.world.waiting
    if(user==='user'&&calls.some(c=>c.type==='tool.dialog-ask')){
      asked.add(field)
      fields.add(field)
    }
    if(fields.size)out.push([r.source,r.session,r.originalTurn??+r.turn,[...fields],[...writes],[...asked]])
  }
  return out
}
try{
  for await(const line of createInterface({input:process.stdin})){
    const rows=[]
    for(const group of JSON.parse(line))rows.push(...await replay(group))
    console.log(JSON.stringify(rows))
  }
}finally{await lib.close()}
