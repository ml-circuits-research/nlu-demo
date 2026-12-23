// Copied to the isolated review build as model-comparison/loader.mjs.
// The selected archive is the only policy. No archive from the published
// interview experiment is loaded. The browser receives no training records.
import initSQL from './build/sql/sql.mjs'
import {lemmatiseWord} from './build/nlu/morph.mjs'
import {verified} from './wireVMTools/common/knowledge-context.mjs'
import {openRuntime} from './models/common/runtime.mjs'
import {openStrategy} from './models/index.mjs'
import {interviewPolicy} from './wireVMTools/profiling/sequence.mjs'
import {adjacent} from './models/profiling/interview/adjacent.mjs'
import review from './review.mjs'
const hash=async s=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),
  x=>x.toString(16).padStart(2,'0')).join('')
export async function loadPolicy(key,parse,stage){
  const {files,item,arm,fixture}=review
  if(key!==item.name)throw Error('Select the declared review strategy')
  const load=async name=>{
    if(!Object.hasOwn(files,name))throw Error('Unregistered asset '+name)
    const response=await fetch(new URL('build/'+name,import.meta.url))
    if(!response.ok)throw Error('Missing asset '+name)
    return verified(await response.arrayBuffer(),files[name])
  }
  const openSQL=async()=>initSQL({wasmBinary:await load('sql/sql.wasm')})
  const tools=review.acknowledgement?(await import('./wireVMTools/misc/acknowledgement.mjs')).withAcknowledgement:undefined
  const base=await openRuntime({item,files,load,parse,lemmatiseWord,openSQL,tools})
  for(const key of ['nominalSpans','sourceOrder','segmentValues','discussionFocus','partialResults','composeKnowledge','endpointHints','targetHints']){
    if(review[key])base.host[key]=true
  }
  if(review.parameterRules)base.host.parameterRules=review.parameterRules
  if((review.sourceOrder||review.parameterRules)&&!review.coordinates)throw Error('Missing review reader coordinates')
  const settings=JSON.parse(new TextDecoder().decode(await load('policy.json')))
  const active=await interviewPolicy(base,settings,{positions:4096})
  const runtime=arm==='uniform'||arm==='distinct'
    ?(await import('./models/profiling/interview/history.mjs')).history(active,arm==='distinct'):adjacent(active)
  const menu=runtime.lib.config
  menu.dataset=await hash(menu.dataset+'-'+arm)
  let reader
  if(review.inputCondition){
    if(!['input1','input4','input5'].includes(review.inputCondition))throw Error('Unknown exchange input')
    const {exchangeProjection}=await import('./models/common/exchanges.mjs')
    menu.dataset=await hash(menu.dataset+'-exchanges-v1-'+review.inputCondition)
    exchangeProjection(runtime,review.inputCondition,async text=>{
      if(!reader){
        const nlu=await import('../build/nlu/soplang-nlu.mjs')
        const r=await fetch(new URL('../build/nlu/rvss.zip',import.meta.url))
        if(!r.ok)throw Error('Missing review rVSS reader')
        const bytes=await r.arrayBuffer()
        const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),
          x=>x.toString(16).padStart(2,'0')).join('')
        if(digest!==review.rvss)throw Error('Mismatched review rVSS weights')
        reader=await nlu.createReader({strategy:nlu.rvss,readings:1,modelUrl:bytes})
      }
      const reading=await reader.propose(text)
      if(!reading.candidates?.[0]?.sop)throw Error('No syntax for a committed reply')
      return reading.candidates[0].sop
    })
  }
  if(review.relation){
    const {activate}=await import('./tools/simulation/relation107/portable.mjs')
    const adapter=await import('./tools/simulation/relation107/runtime.mjs')
    await activate(runtime,review,load,adapter)
  }
  if(review.quantity){
    const {installQuantity}=await import('./tools/simulation/quantity100/browser.mjs')
    await installQuantity(runtime,review,load)
  }
  if(menu.dataset!==review.menu||menu.ops.length!==72)throw Error('Wrong review menu')
  stage('Review '+item.mode+' '+arm+' '+files['candidate.zip'].slice(0,12))
  const policy=await openStrategy(item.mode,{runtime,item,reusePrefix:review.reusePrefix,load:name=>load(name===item.name+'.zip'?'candidate.zip':name)})
  if(fixture!==null){
    // Explicit initial world for controlled interviews only. No visitor text
    // exists here. The initial question is uncredited and never repeated.
    const bank=settings.bank.filter(a=>a.id===fixture)
    if(bank.length!==1)throw Error('Unknown question fixture')
    const initial=await interviewPolicy(base,settings,{available:bank,positions:4096})
    const tools=initial.interview
    const {world}=tools.execute(tools.initial,0,[],[{type:'tool.profile-ask',args:{action:'action.continue'}}])
    const view=tools.snapshot(world)
    if(view.questions[0].axis!==fixture)throw Error('Wrong initial question')
    const decorate=runtime.decorate
    runtime.decorate=(tx,state)=>decorate(tx,state.interview?state:{...state,interview:world,interviewView:view})
    policy.model.interview={snapshot:()=>view}
  }
  if(review.inputCondition){
    const original=policy.model.run.bind(policy.model)
    const close=policy.model.close?.bind(policy.model)
    policy.model.run=async(...args)=>runtime.remember(await original(...args))
    policy.model.close=async()=>{try{await reader?.close()}finally{await close?.()}}
  }
  if(review.circuits){
    if(!['components','linked','boundary92'].includes(review.circuits)||!review.sourceOrder||!runtime.remember)throw Error('Wrong circuit input')
    const {installCircuits}=await import('./models/common/circuit-policy.mjs')
    let project
    if(review.circuits==='boundary92'){
      if(review.partition?.name!==review.circuits)throw Error('Missing boundary model declaration')
      const {boundaryModel}=await import('./tools/simulation/boundary92/scorer.mjs')
      const weights=JSON.parse(new TextDecoder().decode(await load('boundary92.json')))
      project=boundaryModel(weights).project
      stage('wireVSS with boundary92 partition '+files['boundary92.json'].slice(0,12))
    }
    installCircuits(policy.model,project,{link:review.circuits==='linked'})
  }
  return policy
}
