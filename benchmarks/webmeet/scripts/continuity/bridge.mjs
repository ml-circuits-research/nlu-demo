// Bind the archived grader's host-only reference calls to the registered tools.
import {request as transact} from '../../../../../wireVM-webmeet/wireVMTools/common/inference.mjs'
export function request(runtime,...args){
  const tx=transact(runtime.tools?runtime:{...runtime,tools:runtime.host.tools},...args)
  return {...tx,async predict(model){
    const result=await tx.predict(model)
    model.record?.(result)
    return result
  }}
}
