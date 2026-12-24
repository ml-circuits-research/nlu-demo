import {activeMemory} from './wire-54c314e427b3914f/model-comparison/wireVMTools/common/state.mjs'
import {committedReplies} from './committed-replies.mjs?v=4994ad871d98aaa8'
import {confirmModelReset} from './reset-consent.mjs?v=a696f8c732c044f0'
import {loadPolicy} from './wire-54c314e427b3914f/model-comparison/loader.mjs?v=66704d4d9872fad4'
import * as nlu from './wire-54c314e427b3914f/build/nlu/soplang-nlu.mjs?v=99f4299344f3ea0e'
import {verified} from './wire-54c314e427b3914f/model-comparison/wireVMTools/common/knowledge-context.mjs'
import {initial,start} from './wire-54c314e427b3914f/model-comparison/wireVMTools/diagram/scene.mjs'
import {render} from './wire-54c314e427b3914f/model-comparison/wireVMTools/diagram/svg.mjs'
import {get,reading,serialize} from './wire-54c314e427b3914f/model-comparison/wireVMTools/common/wires.mjs'
import {evidence} from './wire-54c314e427b3914f/model-comparison/wireVMTools/common/inference.mjs'

const stage=message=>postMessage({stage:message})
let runtime,model,engine,state
const board=()=>render(runtime.host,state.scene)
async function reset(){
  model.reset?.()
  state=start(initial([['Client','blue'],['API','teal'],['Cache','orange']]))
  postMessage({ready:true,svg:board()})
}
async function boot(key,api,limits){
  const files=(await (await fetch('./manifest.json',{cache:'no-cache'})).json()).files
  const path='nlu/rvss.zip'
  const bytes=await (await fetch('./build/'+path+'?v='+files[path].slice(0,12))).arrayBuffer()
  engine=await nlu.createReader({strategy:nlu.rvss,readings:1,includeSourceOrder:true,modelUrl:await verified(bytes,files[path])})
  const loaded=await loadPolicy(key,nlu.parseCircuit,stage,undefined,api,limits)
  runtime=loaded.runtime
  model=loaded.model
  await reset()
}
async function run(text){
  const now=performance.now()
  const syntax=await engine.propose(text)
  if(!syntax.candidates?.length)throw Error(syntax.error||'No valid syntax reading.')
  const inputs=[reading(nlu.parseCircuit,syntax.candidates[0].sop,syntax.candidates[0].sourceOrder)]
  const before=state
  const proposal=model.mode==='apiLLM'?await model.run(runtime,state,inputs,text):await model.run(runtime,state,inputs)
  const result=await confirmModelReset(before,proposal)
  if(before!==state)return
  const presented=result.circuits?result.presentation:committedReplies(result,{get,activeMemory,evidence,catalog:runtime.host.public})
  state=result.session
  const calls=result.calls.map(({type,args},i)=>'@t'+(i+1)+' '+type+' '+Object.entries(args).map(([k,v])=>k+'=$'+v).join(' '))
  postMessage({done:true,answer:result.error||presented.text,failed:!!result.error,
    calls:result.error&&result.raw?result.raw:calls.join('\n'),
    evidence:result.cancelled?['Cancelled before applying any changes.']:result.error?evidence(result):presented.sources,
    receipts:result.receipts,circuits:result.circuits,apiLines:result.apiLines,events:result.error?'':result.observations.map(serialize).join('\n'),elapsed:Math.round(performance.now()-now),svg:board()})
}
onmessage=async({data})=>{
  try{
    if(data.start)await boot(data.start,data.api,data.limits)
    else if(data.reset)await reset()
    else await run(data.text)
  }catch(e){postMessage({error:e.message})}
}
postMessage({booted:true})
