import {activeMemory} from './wire-60307f1be00f62e4/model-comparison/wireVMTools/common/state.mjs'
import {committedReplies} from './committed-replies.mjs?v=4994ad871d98aaa8'
import {confirmModelReset} from './reset-consent.mjs?v=763f9fba14dc56f7'
import {loadPolicy} from './wire-60307f1be00f62e4/model-comparison/loader.mjs?v=aed5afceac4461d6'
import manifest from './wire-60307f1be00f62e4/build/manifest.mjs?v=de6b2187aea69fae'
import {verified} from './wire-60307f1be00f62e4/model-comparison/wireVMTools/common/knowledge-context.mjs'
import {initial,start} from './wire-60307f1be00f62e4/model-comparison/wireVMTools/diagram/scene.mjs'
import {render} from './wire-60307f1be00f62e4/model-comparison/wireVMTools/diagram/svg.mjs'
import {get,reading,serialize} from './wire-60307f1be00f62e4/model-comparison/wireVMTools/common/wires.mjs'
import {evidence} from './wire-60307f1be00f62e4/model-comparison/wireVMTools/common/inference.mjs'

const stage=message=>postMessage({stage:message})
let runtime,model,engine,chunker,toReading,nlu,state
const board=()=>render(runtime.host,state.scene)
async function reset(){
  model.reset?.()
  state=start(initial([['Client','blue'],['API','teal'],['Cache','orange']]))
  postMessage({ready:true,svg:board()})
}
async function boot(key,api,limits){
  const files=(await (await fetch('./manifest.json',{cache:'no-cache'})).json()).files
  const item=key==='apiLLM'?{...manifest.active.wireVSS,joint:{...manifest.active.wireVSS.joint,...(manifest.apiChunker?{syntacticChunker:manifest.apiChunker}:{})}}:Object.values(manifest.active).find(i=>i.name===key)
  const chunkerSpec=item?.joint?.syntacticChunker
  let parse
  if(chunkerSpec){
    const fetchAsset=async path=>verified(await (await fetch('./build/'+path+'?v='+files[path].slice(0,12))).arrayBuffer(),files[path])
    const [{loadChunker},{messageReading},{parse:parseSOP},chunkerBytes,wasmBytes]=await Promise.all([
      import('./wire-60307f1be00f62e4/build/nlu/chunker.mjs?v=640e2faefdc5d7b8'),
      import('./wire-60307f1be00f62e4/model-comparison/models/common/chunker-reading.mjs?v=7763d3900e0be02b'),
      import('./wire-60307f1be00f62e4/model-comparison/wireVMTools/common/parser.mjs?v=de672c4b40ba342d'),
      fetchAsset(chunkerSpec.file),fetchAsset('kernels.wasm')
    ])
    chunker=await loadChunker(chunkerBytes,{wasm:wasmBytes})
    toReading=messageReading
    parse=s=>parseSOP(s,{ordered:true})
  }else{
    const path='nlu/rvss.zip'
    const [mod,bytes]=await Promise.all([
      import('./wire-60307f1be00f62e4/build/nlu/soplang-nlu.mjs?v=fff88f4ea3746113'),
      (await fetch('./build/'+path+'?v='+files[path].slice(0,12))).arrayBuffer()
    ])
    nlu=mod
    engine=await nlu.createReader({strategy:nlu.rvss,readings:1,includeSourceOrder:true,modelUrl:await verified(bytes,files[path])})
    parse=nlu.parseCircuit
  }
  const loaded=await loadPolicy(key,parse,stage,undefined,api,{...limits,smallTalk:false})
  runtime=loaded.runtime
  model=loaded.model
  await reset()
}
async function run(text){
  const now=performance.now()
  let inputs
  if(chunker){
    const res=chunker.read(text)
    if(!res.chunks.length)throw Error('No valid reading.')
    inputs=toReading(text,res)
  }else{
    const syntax=await engine.propose(text)
    if(!syntax.candidates?.length)throw Error(syntax.error||'No valid syntax reading.')
    inputs=[reading(nlu.parseCircuit,syntax.candidates[0].sop,syntax.candidates[0].sourceOrder)]
  }
  const before=state
  const proposal=['apiLLM','toolLLM'].includes(model.mode)?await model.run(runtime,state,inputs,text):await model.run(runtime,state,inputs)
  const result=await confirmModelReset(before,proposal)
  if(before!==state)return
  const presented=result.presentation??committedReplies(result,{get,activeMemory,evidence,catalog:runtime.host.public})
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
