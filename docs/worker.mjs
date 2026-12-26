import {createSession} from './session.mjs?v=e59c5a700141f59c'
let session
const stage=message=>postMessage(typeof message==='string'?{type:'stage',message}:{type:'part',...message.part})
self.onmessage=async ({data})=>{
  try {
    if(data.type==='open') {
      session=await createSession(data.reader,data.spelling,stage,data.mode,data.api,{contextSize:data.contextSize,planSize:data.planSize})
      if(data.blank)session.reset([])
      postMessage({type:'ready',board:session.snapshot?.()})
    } else if(data.type==='saveWorld') {
      postMessage({type:'saved',sop:session.saveWorld()})
    } else if(data.type==='loadWorld') {
      postMessage({type:'loaded',board:session.loadWorld(data.sop)})
    } else if(data.type==='reset') {
      session.reset(data.blank?[]:undefined)
      postMessage({type:'ready',board:session.snapshot?.()})
    } else if(data.type==='setting') {
      postMessage({type:'setting',board:session.setSketching?session.setSketching(data.sketching):session.snapshot?.()})
    } else if(data.type==='ask') {
      postMessage({type:'reply',reply:await session.respond(data.text,data.command)})
    }
  } catch(error) {
    postMessage({type:'error',message:error.message??String(error)})
  }
}
