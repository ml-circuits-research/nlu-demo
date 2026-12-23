// Observe the portable model without passing in labels, goals or expected
// state. The only adoption decision is the standard confirmation flow.
import {installCircuits} from '../../../../../../wireVM-webmeet/models/common/circuit-policy.mjs'
import {sentences} from '../../../../../../wireVM-webmeet/models/common/training/translate.mjs'
import {fingerprint} from '../../../../../../wireVM-webmeet/tools/simulation/rounds131/transaction.mjs'
import {digest} from './io.mjs'
import {snapshot,decision,empty,region,drawing,scoped} from './session.mjs'

function recordPart(part,r,before){
  const {calls,receipts,observations,decisions,partial,interrupted,error,cancelled,changed,
    interviewQuestion,response,replySyntax,presentation,consent}=r
  const state=r.session
  Object.assign(part,{calls,receipts,observations,decisions,partial,interrupted,error,cancelled,changed,
    interviewQuestion,response,replySyntax,presentation,consent,after:snapshot(state),scene:state.scene,
    appended:(state.transcript??[]).slice(before.transcript.length)})
}

export function observer(){
  let message,part,firstPrior
  // The network calls this only after a real policy decision. Do not store
  // hidden activations, scores or a synthetic decision on decoder failure.
  const trace=()=>{if(part)part.signals++}
  function attach(model,runtime,project){
    const single=model.run.bind(model)
    // The circuit policy calls this exact function for each piece with
    // the preceding committed session. Return the original response intact.
    model.run=async(rt,state,input)=>{
      const before=snapshot(state)
      firstPrior=state.transcript?.[0]?.request?.[0]?.id
      part={before,signals:0,syntax:region(input),prefixes:[]}
      message.steps.push(part)
      try{
        const r=await single(rt,state,input)
        recordPart(part,r,before)
        return r
      }catch(e){
        part.failure=e.message
        throw e
      }finally{
        part.previousStable=snapshot(state).identity===before.identity
        part=null
      }
    }
    const pipeline=runtime.projection
    runtime.projection={...pipeline,encode(tx){
      const enc=pipeline.encode(tx)
      if(part){
        const prefix={context:structuredClone(enc.context)}
        part.prefixes.push(prefix)
        // Recording failure is an audit issue. It must not alter the
        // request, operation mask, chosen action or editor transaction.
        try{
          prefix.drawing=drawing(tx.state)
          const request=tx.inputs.filter(w=>w.id==='user'||w.type.startsWith('syntax.'))
          prefix.request=digest(scoped(request,'past.'+(1+part.before.index/2)+'.'))
          prefix.input=fingerprint(runtime.lib.config,enc)
          prefix.features=digest([enc.features,enc.handles])
          const count=enc.context.history
          const at=count?enc.handles.indexOf(firstPrior,runtime.lib.config.public.length+enc.worldCount):0
          prefix.historyIds=digest(enc.handles.slice(at,at+count))
        }catch(e){prefix.failure=e.message}
      }
      return enc
    }}
    installCircuits(model,reading=>{
      message.whole=region(reading)
      const result=project(reading)
      const groups=result.parts.length>1?result.parts:[reading]
      message.regions=groups.map(region)
      return result
    })

    async function visit(state,input){
      const mark=snapshot(state)
      message={before:mark,reading:digest(input),steps:[],regions:[]}
      const finish=(next,details)=>{
        const record={...message,...details,after:snapshot(next),previousStable:snapshot(state).identity===mark.identity}
        message=null
        return {record,next}
      }
      if(!input||input.error)return finish(state,{status:input?'readingError':'missingMessage',error:input?.error})
      const at=performance.now()
      let r,entered=false
      try{
        const syntax=sentences(input.syntax,structuredClone(input.sourceOrder))
        entered=true
        r=await model.run(runtime,state,syntax)
      }catch(e){
        return finish(state,{status:entered?'runtimeFailure':'decodeFailure',failure:e.message,ms:performance.now()-at})
      }
      const {blocked,prompts,adopted}=await decision(state,r)
      const proposal={stamp:snapshot(r.session),scene:r.session.scene,calls:r.calls,
        changed:r.changed,interviewQuestion:r.interviewQuestion,error:r.error,cancelled:r.cancelled,
        consent:r.consent,interrupted:r.interrupted,partial:r.partial,answer:r.presentation?.text,
        response:r.response,decisions:r.decisions,links:r.links}
      return finish(adopted.session,{proposal,blocked,prompts,status:'returned',
        displayedError:adopted.error,ms:performance.now()-at})
    }

    return async q=>{
      model.reset?.()
      let state=empty()
      const turns=[]
      for(const input of q.turns){
        const {next,record}=await visit(state,input)
        turns.push(record)
        state=next
      }
      return {id:q.id,opening:q.opening,turns}
    }
  }
  return {trace,attach}
}
