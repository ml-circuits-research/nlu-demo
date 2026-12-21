import {createSession} from './session.mjs?v=fe0ee9d2a28d8224'
let session
const stage=message=>postMessage({type:'stage',message})
self.onmessage=async ({data})=>{
  try {
    if(data.type==='open') {
      session=await createSession(data.reader,data.spelling,stage,data.mode,data.api)
      if(data.blank)session.reset([])
      postMessage({type:'ready',board:session.snapshot?.()})
    } else if(data.type==='saveWorld') {
      postMessage({type:'saved',sop:session.saveWorld()})
    } else if(data.type==='loadWorld') {
      postMessage({type:'loaded',board:session.loadWorld(data.sop)})
    } else if(data.type==='reset') {
      session.reset(data.blank?[]:undefined)
      postMessage({type:'ready',board:session.snapshot?.()})
    } else if(data.type==='ask') {
      postMessage({type:'reply',reply:await session.respond(data.text,data.command)})
    }
  } catch(error) {
    postMessage({type:'error',message:error.message??String(error)})
  }
}
