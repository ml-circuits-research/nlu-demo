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
  const base=await openRuntime({item,files,load,parse,lemmatiseWord,openSQL})
  const settings=JSON.parse(new TextDecoder().decode(await load('policy.json')))
  const active=await interviewPolicy(base,settings,{positions:4096})
  const runtime=arm==='uniform'||arm==='distinct'
    ?(await import('./models/profiling/interview/history.mjs')).history(active,arm==='distinct'):adjacent(active)
  const menu=runtime.lib.config
  menu.dataset=await hash(menu.dataset+'-'+arm)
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
  return policy
}
