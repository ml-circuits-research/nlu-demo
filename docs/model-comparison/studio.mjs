import {committedReplies} from './committed-replies.mjs?v=4994ad871d98aaa8'
import {confirmModelReset} from './reset-consent.mjs?v=a696f8c732c044f0'
// UI adapter for the full editor. The same request() drives tests and the
// side-by-side page. Direct gestures bypass prediction and still use the VM.
import {loadPolicy} from './loader.mjs'
import {evidence} from './wireVMTools/common/inference.mjs'
import {initial,start,dimensions,layouts} from './wireVMTools/diagram/scene.mjs'
import {render,verifyImage} from './wireVMTools/diagram/svg.mjs'
import {executeControl} from './wireVMTools/diagram/controls.mjs'
import {publicQuestion} from './wireVMTools/knowledge/reference.mjs'
import {verifyNamedEdit} from './wireVMTools/diagram/targets.mjs'
import {compareGesture} from './wireVMTools/diagram/intent.mjs'
import {guide,shortcut} from './wireVMTools/diagram/guide.mjs'
import {begin,control} from './wireVMTools/common/vm.mjs'
import {get,reading,serialize} from './wireVMTools/common/wires.mjs'
import {activeMemory,dump,restore,clock,openState} from './wireVMTools/common/state.mjs'

export async function createStudio({active,parse,stage,seed,api}){
  const {runtime,model}=await loadPolicy(active.name,parse,stage,active.sha256,api)
  const c=runtime.host
  let s
  const reconcile=(next,previous)=>model.reconcile?.(runtime,next,previous)??{...next,current:openState(c,next)}
  function snapshot(){
    const svg=render(c,s.scene)
    verifyImage(c,s.scene,svg)
    const objects=s.scene.objects.map(o=>o.kind==='node'?{...o,extent:dimensions(c,o),primitive:c.book.primitives[o.shape]}:o)
    return {modules:runtime.tools.snapshot(s),svg,objects,focus:s.focus,layouts,layout:s.scene.layout?.axis,manualLayout:s.scene.layout?.manual,
      ink:c.ink,outlines:c.book.outline,details:c.book.detail,shapes:Object.keys(c.book.primitives),
      styles:Object.keys(c.cat.style),bars:s.scene.bars,revision:s.scene.revision,canUndo:!!(s.back.length||s.pending),
      canRedo:!!s.forward.length&&!s.pending,pending:s.pending?.[0]||''}
  }
  function reset(nodes=seed){
    model.reset?.()
    s=start(initial(nodes))
    s.current=openState(c,s)
    return snapshot()
  }
  function history(op){
    if(op==='undo'?s.pending||s.back.length:!s.pending&&s.forward.length){
      const next=control(s,op)
      s=reconcile(next,s)
    }
    return snapshot()
  }
  function gesture(before,command,syntax){
    return executeControl(c,parse,before,syntax,command,begin,serialize)
  }
  function evaluateGesture(command){
    const before=s
    let reference
    if(command.via==='translated'){
      try{reference=gesture(before,command,[])}catch(error){reference={error:error.message}}
    }
    return result=>compareGesture(c,command.via,before,s,result,reference)
  }
  async function respond(input,text,command){
    const before=s
    let result,calls=''
    try{
      const syntax=input.map(sop=>reading(parse,sop))
      result=command?gesture(s,command,syntax):await model.run(runtime,s,syntax,text)
      if(!command&&!result.error)verifyNamedEdit(before.scene,text,result.calls)
      if(!command||command.requiresConsent)result=await confirmModelReset(before,result)
      if(s!==before)throw Error("Session changed during this request.")
      calls=result.calls.map(({type,args},i)=>'@t'+(i+1)+' '+type+' '+Object.entries(args).map(([k,v])=>k+'=$'+v).join(' ')).join('\n')
      if(result.error)throw Error(result.error)
      const {text:answer,dialogue,sources,speech}=committedReplies(result,{get,activeMemory,evidence,catalog:c.public})
      if(!command)s=result.session
      else if(result.changed||['select','cancel','ask-link'].includes(command.kind)){
        const next={...result.session,index:before.index}
        next.current=next.current.replace('clock',[clock(next)])
        s=reconcile(next,before)
      }
      const op=result.calls.at(-1)?.type
      const lesson=op==='tool.draw-help'||op==='tool.draw-examples'?guide(s.scene,text,command?.topic):null
      const output=result.reply?[result.reply]:[]
      const status=result.changed?'changed':result.reply?'chat':s.pending?'question':'answer'
      if(lesson&&dialogue.length)lesson.parts.unshift(...dialogue.map(body=>({body})))
      const knowledge=result.observations.some(w=>w.type==='knowledge.answer')
      const citations=knowledge?sources.map(s=>({title:s})):[]
      const readable=knowledge?answer.replace(/ \[[^\]\n]+\](?= \/ |$)/gm,''):answer
      return {knowledge,citations,text:lesson?lesson.parts.map(p=>p.body).join('\n'):readable,rawResponse:result.response,
        apiLines:result.apiLines,program:calls,bindings:result.bindings??[],sources,status,lesson,board:snapshot(),output,
        trace:result.observations.map(w=>({action:serialize(w)})),
        sentences:output.length?[speech]:[],wires:result.calls.length}
    }catch(error){
      if(command)s=before
      return {text:'No change. '+error.message,status:'refused',program:result?.raw||calls,
        apiLines:result?.apiLines,trace:[],board:snapshot(),output:[],sentences:[],wires:0,sources:[result?.cancelled?'Cancelled before applying any changes.':'Rejected by the executor.']}
    }
  }
  reset()
  let shelf
  async function reference(text,load){
    if(!runtime.lib?.library?.referenceShelf||!publicQuestion(text))return
    if(!shelf){
      const bytes=await load('wireVMTools/knowledge/reference.json')
      shelf=runtime.lib.library.referenceShelf(runtime,JSON.parse(new TextDecoder().decode(bytes)))
    }
    return shelf(s,text)
  }
  return {reset,respond,reference,snapshot,shortcut:text=>shortcut(text,{...s.scene,ink:c.ink,pending:s.pending,focus:s.focus}),evaluateGesture,saveWorld:()=>dump(c,s),
    loadWorld:text=>{s=reconcile(restore(c,text));model.reset?.();return snapshot()},undo:()=>history('undo'),redo:()=>history('redo'),
    close:async()=>{await model.close?.();await runtime.lib?.close?.()}}
}
