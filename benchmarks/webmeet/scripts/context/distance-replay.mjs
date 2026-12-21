// Browser-compatible fixture and audit. No policy, labels, or graded calls are
// supplied to request(). The only stepped calls are unscored setup operations.
// Import this file under its workspace path in browser runners.
import {request} from '../../../../../wireVM-webmeet/wireVMTools/common/inference.mjs'
import {openState} from '../../../../../wireVM-webmeet/wireVMTools/common/state.mjs'
import {initial,start} from '../../../../../wireVM-webmeet/wireVMTools/diagram/scene.mjs'
import {serialize,handle,reading} from '../../../../../wireVM-webmeet/wireVMTools/common/wires.mjs'

const check=(ok,why)=>{if(!ok)throw Error(why)}
const message=e=>String(e?.message??e)
const text=new TextEncoder()
async function hash(data){
  const bytes=text.encode(typeof data==='string'?data:JSON.stringify(data))
  const digest=await crypto.subtle.digest('SHA-256',bytes)
  return Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,'0')).join('')
}
const wireList=rows=>Array.from(rows,serialize)
const syntaxOf=(runtime,row)=>row.syntax.split(' || ').map(x=>reading(runtime.parse,x))
const node=(scene,name)=>scene.objects.find(o=>o.kind==='node' && o.label===name)
function fixture(scene,{op,target,value}){
  const id=node(scene,target).id
  if(op==='grow')return {type:'tool.draw-scale',args:{target:id,direction:'p.grow'}}
  if(op==='connect')return {type:'tool.draw-arrow',args:{from:id,to:node(scene,value).id}}
  check(op==='colour','Unknown setup operation')
  return {type:'tool.draw-set',args:{target:id,property:'p.colour',value:'literal.'+handle(value)}}
}

function effect(runtime,prior,state,work){
  const {op,target,value}=work
  const old=node(prior.scene,target),now=node(state.scene,target)
  const last=state.scene.objects.at(-1)
  check(now?.id===old.id && state.scene.revision===prior.scene.revision+1,'Wrong drawing revision')
  check(state.index===prior.index+2 && state.back.length===prior.back.length+1,'Incorrect setup clock')
  if(op==='connect'){
    check(last.kind==='edge' && last.start===old.id && last.end===node(state.scene,value).id,'Wrong setup arrow')
  }else if(op==='grow'){
    const scale=Object.keys(runtime.host.book.scale)
    check(scale.indexOf(now.size)===scale.indexOf(old.size)+1,'Wrong setup scale')
  }else check(now.colour===value && old.colour!==value,'Wrong setup colour')
}

const contains=(w,name)=>w.type.startsWith('syntax.') &&
  w.slots.some(([,kind,s])=>kind==='str' && s.split(/[^A-Za-z]+/).includes(name))

// Audit only. These observations and digests never go into a policy.
// Compare against the physically encoded handles as well as the proposed markers.
async function visibility(runtime,state,syntax,cueTurn,card){
  const tx=request(runtime,state,syntax)
  const {features,handles,types}=tx.enc
  const positions=features.length
  const offset=handles.length-positions
  const locations=new Map(handles.slice(offset).map((id,i)=>[id,i]))
  const markers=new Map(tx.markers.map(w=>[w.id,w]))
  const past=state.interviewHistory??[]
  const packed=[],omitted=[],partial=[]
  const included=w=>locations.has(w.id) && markers.has(w.id) && serialize(markers.get(w.id))===serialize(w)
  for(const [i,block] of past.entries()){
    const n=block.filter(included).length
    if(!n)omitted.push(i+1)
    else if(n===block.length)packed.push(i+1)
    else partial.push({turn:i+1,kept:n,total:block.length})
  }
  const block=cueTurn?past[cueTurn-1]??[]:[]
  const retained=block.filter(included)
  const refs=rows=>rows.map(w=>[w.id,locations.get(w.id)])
  const mention=(rows,label)=>refs(rows.filter(w=>contains(w,label)))
  const cards=[card.expected.target,card.foil].map(label=>{
    const id=node(state.scene,label).id
    return {label,id,handle:locations.get(id),view:locations.get('view.'+id),
      stored:wireList(block.filter(w=>contains(w,label))),
      inHistory:mention(retained,label),inCurrent:mention(tx.inputWires,label)}
  })
  return {positions,publicWires:offset,menu:runtime.lib.config.dataset,
    budget:runtime.lib.config.positions,conversation:runtime.conversation??false,
    featuresSha256:await hash({features,handles,types}),stateSha256:await hash(wireList(tx.stateWires)),
    currentSha256:await hash(wireList(tx.inputWires)),markersSha256:await hash(wireList(tx.markers)),
    storedTurns:past.length,packed,omitted,partial,cueTurn,
    status:!cueTurn?'noHistoryCue':!block.length?'notStored':!retained.length?'notPacked':
      retained.length===block.length?'packed':'partial',
    storedCueWires:block.length,retainedCueWires:refs(retained),cards}
}

// A trace sink receives immutable setup events. A content-addressed store can
// deduplicate common graphs by digest. The replay uses only the actual state.
export function distanceReplay(runtime,work,cache,{record=async()=>{}}={}){
  check(work.length===50 && runtime.lib?.config,'Missing schedule or typed runtime')
  const boards=new Map()
  async function checkpoint(state){
    const graph=wireList(openState(runtime.host,state))
    const interview=state.interview?wireList(state.interview):[]
    const key=await hash({graph,interview})
    await record('state',key,{graph,interview})
    return key
  }
  async function advance(prior,unit,cue=''){
    if(prior.failure)return prior
    const say=cue?cue+' '+unit.say:unit.say
    const stored=cache.get(say)
    check(stored,'Missing scheduled setup reading')
    const call=fixture(prior.state.scene,unit)
    const event={turn:unit.turn,input:stored.input,reading:stored.index,before:prior.key,call}
    try{
      check(stored.syntax,stored.error??'Failed setup reading')
      const tx=request(runtime,prior.state,syntaxOf(runtime,stored))
      event.positions=[tx.enc.features.length]
      await tx.step(call)
      event.positions.push(tx.enc.features.length)
      const {session,response}=tx.finish()
      effect(runtime,prior.state,session,unit)
      event.response=response
      event.after=await checkpoint(session)
      const block=wireList(session.interviewHistory?.at(-1)??[])
      event.historyBlock=await hash(block)
      await record('history',event.historyBlock,block)
      return {state:session,key:event.after,trace:[...prior.trace,event]}
    }catch(e){
      event.error=message(e)
      return {...prior,trace:[...prior.trace,event],failure:stored.syntax?'setupRejected':'setupReading'}
    }
  }
  // Reuse only an identical, fully executed prefix. Never splice history
  // blocks, edit clocks, restore a gold state after failure, or switch arms.
  async function neutral(card){
    const board=JSON.stringify(card.labels)
    if(!boards.has(board)){
      const state=start(initial(card.labels.map(label=>[label,'grey'])))
      const prefix=[{state,key:await checkpoint(state),trace:[]}]
      for(const unit of work)prefix.push(await advance(prefix.at(-1),unit))
      boards.set(board,prefix)
    }
    return boards.get(board)
  }
  async function probe(card,prefix,kind,lag,cueTurn,say){
    const stored=cache.get(say)
    check(stored,'Missing scheduled final reading')
    const key=card.id+'-'+kind+(lag?'-'+lag:'')
    const audit={key,id:card.id,pair:card.pair,kind,lag,cueTurn,requestedTurn:kind==='short'?2:51,
      trace:prefix.trace,graph:prefix.key,input:stored.input,reading:stored.index,
      readingError:stored.error??null,setupCommitted:prefix.state.index/2}
    if(prefix.failure)return {audit:{...audit,failure:prefix.failure,error:prefix.trace.at(-1).error}}
    if(!stored.syntax)return {audit:{...audit,failure:'finalReading',error:stored.error}}
    const state=prefix.state
    try{
      check(state.index/2+1===audit.requestedTurn,'Unexpected final clock')
      const syntax=syntaxOf(runtime,stored)
      audit.visible=await visibility(runtime,state,syntax,cueTurn,card)
      return {audit,state,syntax}
    }catch(e){return {audit:{...audit,failure:'visibility',error:message(e)}}}
  }
  return async function* probes(card){
    const common=await neutral(card)
    const base=common.at(-1)
    yield await probe(card,base,'direct',null,null,card.direct)
    yield await probe(card,base,'immediate',null,null,card.cue+' '+card.say)
    for(const lag of [1,5,20,50]){
      const t=51-lag
      let prefix=await advance(common[t-1],work[t-1],card.cue)
      if(lag===50)yield await probe(card,prefix,'short',1,1,card.say)
      for(let i=t;i<work.length && !prefix.failure;i++)prefix=await advance(prefix,work[i])
      if(!base.failure && !prefix.failure){
        check(prefix.trace.every((e,i)=>e.after===base.trace[i].after),'A cue changed the board or profile')
      }
      yield await probe(card,prefix,'history',lag,t,card.say)
      yield await probe(card,prefix,'repeated',lag,t,card.cue+' '+card.say)
    }
  }
}
