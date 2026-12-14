import {createSession} from './session.mjs?v=e17b-3'
let session
const stage=message=>postMessage({type:'stage',message})
self.onmessage=async ({data})=>{
  try {
    if(data.type==='open') {
      session=await createSession(data.reader,data.spelling,stage,data.mode)
      postMessage({type:'ready'})
    } else if(data.type==='reset') {
      session.reset()
      postMessage({type:'ready'})
    } else if(data.type==='ask') {
      postMessage({type:'reply',reply:await session.respond(data.text)})
    }
  } catch(error) {
    postMessage({type:'error',message:error.message??String(error)})
  }
}
