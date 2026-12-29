import {committedReplies} from './committed-replies.mjs?v=4994ad871d98aaa8'
import {confirmModelReset} from './reset-consent.mjs?v=763f9fba14dc56f7'
import {loadPolicy} from './loader.mjs?v=70d41cf2a977ee77'
import {evidence} from './wireVMTools/common/inference.mjs'
import {initial,start,dimensions,layouts} from './wireVMTools/diagram/scene.mjs'
import {render,verifyImage} from './wireVMTools/diagram/svg.mjs'
import {get,reading,serialize} from './wireVMTools/common/wires.mjs'
import {activeMemory,dump,restore,clock,openState} from './wireVMTools/common/state.mjs'

export async function createStudio({active,parse,stage,seed,api,limits}){
  const {runtime,model}=await loadPolicy(active.name,parse,stage,active.sha256,api,limits)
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
      canRedo:!!s.forward.length&&!s.pending,pending:s.pending?.[0]||'',sketching:!s.story?.off}
  }
  function reset(nodes=seed){
    model.reset?.()
    s=start(initial(nodes))
    s.current=openState(c,s)
    const interview=model.interview??runtime.interview
    if(interview)s.interviewView=interview.snapshot()
    return snapshot()
  }
  async function respond(input,text,expected){
    const before=s
    let result,calls='',modelInvoked=false
    try{
      const syntax=input.chunked??input.map((sop,i)=>reading(parse,sop,input.coordinates?.[i]))
      runtime.progress=expected?null:({part,of,result:r})=>{
        let board
        if(!r.error&&!r.cancelled&&!r.consent&&r.session){
          const keep=s
          s=r.session
          try{board=snapshot()}catch{}finally{s=keep}
        }
        const said=r.error?r.response||r.error:r.interviewQuestion&&r.presentation?.body!==undefined?r.presentation.body:r.presentation?.text??r.response??''
        stage({part:{index:part,of,text:said,board}})
      }
      try{result=['apiLLM','toolLLM'].includes(model.mode)?await model.run(runtime,s,syntax,text):await model.run(runtime,s,syntax)}
      finally{runtime.progress=null}
      modelInvoked=!!result.decisions||model.mode==='apiLLM'&&!!result.apiLines?.length
      if(!modelInvoked)throw Error(result.error||'No model decision was made.')
      if(!result.error&&expected)validateGesture(before,result,expected)
      result=await confirmModelReset(before,result)
      if(s!==before)throw Error("Session changed during this request.")
      calls=result.calls.map(({type,args},i)=>'@t'+(i+1)+' '+type+' '+Object.entries(args).map(([k,v])=>k+'=$'+v).join(' ')).join('\n')
      if(result.error)throw Error(result.error)
      const {text:answer,sources,speech}=result.presentation??committedReplies(result,{get,activeMemory,evidence,catalog:c.public})
      s=result.session
      const output=result.reply?[result.reply]:[]
      const status=result.changed?'changed':result.reply?'chat':s.pending?'question':'answer'
      const knowledge=result.observations.some(w=>w.type==='knowledge.answer')
      const citations=result.presentation?result.presentation.citations:knowledge?sources.map(s=>({title:s})):[]
      const readable=result.presentation?answer:knowledge?answer.replace(/ \[[^\]\n]+\](?= \/ |$)/gm,''):answer
      const follow=result.interviewQuestion
      const reply=follow&&!readable.endsWith(follow)?[readable,follow].filter(Boolean).join('\n'):readable
      return {knowledge,citations,text:reply,modelInvoked,circuits:result.circuits,links:result.links,partial:result.partial,decisions:result.decisions,rawResponse:result.response,
        receipts:result.receipts,apiLines:result.apiLines,program:calls,bindings:result.bindings??[],sources,status,board:snapshot(),output,
        trace:result.observations.map(w=>({action:serialize(w)})),
        sentences:output.length?[speech]:[],wires:result.calls.length}
    }catch(error){
      if(s!==before&&s===result?.session)s=before
      return {modelInvoked,decisions:result?.decisions??0,text:result?.receipts?.some(r=>r.resolution?.decision==='ask')?result.response:'No change. '+error.message,status:'refused',program:result?.raw||calls,
        circuits:result?.circuits,receipts:result?.receipts,apiLines:result?.apiLines,trace:[],board:snapshot(),output:[],sentences:[],wires:0,sources:[result?.cancelled?'Cancelled before applying any changes.':'Rejected by the executor.']}
    }
  }
  reset()
  return {reset,respond,snapshot,setSketching(on){s={...s,story:{...s.story,off:!on}};return snapshot()},saveWorld:()=>dump(c,s),
    loadWorld:text=>{s=reconcile(restore(c,text));model.reset?.();return snapshot()},
    close:async()=>{await model.close?.();await runtime.lib?.close?.()}}
}

// A gesture supplies a postcondition only. It can veto a wrong prediction,
// never generate a call, choose its arguments or supply a substitute state.
function validateGesture(before,result,request){
  const after=result.session.scene.objects
  const previous=before.scene.objects
  const old=previous.find(o=>o.id===request.target)
  const item=after.find(o=>o.id===request.target)
  const added=after.filter(o=>!previous.some(p=>p.id===o.id))
  const {kind,fields}=request
  const same=(k,v)=>v==='auto'?!item[k]||item[k]==='auto':String(item[k])===String(v)
  const ok=kind==='properties'?item&&Object.entries(fields).every(([k,v])=>same(k,v)):
    kind==='layout'?result.session.scene.layout?.axis===request.preset:
    kind==='select'?result.session.focus===request.target&&!result.changed:
    kind==='delete'?old&&!item:
    kind==='reverse'?item&&old&&item.start===old.end&&item.end===old.start:
    kind==='arrow'?added.some(o=>o.start===request.target&&o.end===request.to):
    kind==='node'?added.some(o=>o.kind==='node'&&o.label===request.label&&(!request.shape||o.shape===request.shape)):
    result.calls.some(c=>c.type==='tool.draw-'+kind&&(!request.target||Object.values(c.args).includes(request.target)))
  const refused=result.receipts?.find(r=>r.issue&&r.status==='failed')?.issue??result.circuits?.find(c=>c.error)?.error
  if(!ok)throw Error(refused||'The prediction did not match the requested board action.')
}
