// The evaluation uses the workspace Ploinky Workers proxy. No external provider
// credentials, fallback tier, browser history or service URL enter this adapter.
import {readFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {apiDiscovery} from '../../../../docs/model-comparison/models/apiLLM/discovery.mjs'
import {pworkerClient} from '../../../../docs/model-comparison/models/apiLLM/transport.mjs'
import {openDiscovery} from '../../../../docs/model-comparison/wireVMTools/profiling/discovery/open.mjs'
import manifest from '../../../../docs/model-comparison/webmeet.mjs'

const origin='http://127.0.0.1:18080'
const model='qwen4-35b-a3b',upstream='qwen'
const sha=x=>createHash('sha256').update(x).digest('hex')
const labels=new Set(['completed','failed'])

async function request(path,{body,tags={},signal}={}){
  const headers={'content-type':'application/json','x-client-name':'webmeet-credibility',...tags}
  if(process.env.PWORKER_TOKEN)headers.authorization='Bearer '+process.env.PWORKER_TOKEN
  const response=await fetch(origin+path,{
    method:body?'POST':'GET',redirect:'error',cache:'no-store',credentials:'omit',
    signal:signal?AbortSignal.any([signal,AbortSignal.timeout(300000)]):AbortSignal.timeout(300000),
    body:body?JSON.stringify(body):undefined,headers
  })
  const data=await response.json()
  if(!response.ok)throw Error('Pworker '+response.status+' '+(data?.error?.type??'request failed'))
  if(path.startsWith('/u/')){
    if(response.headers.get('x-pworker-upstream')!==upstream||data.model!==model||
      response.headers.get('x-pworker-cache')==='hit'||response.headers.has('x-pworker-fallback'))
      throw Error('Unexpected model, fallback or cached reply from Pworker')
    if(data.choices?.length!==1||data.choices[0].finish_reason==='length')throw Error('Missing or incomplete model response')
  }
  return data
}

export async function openProvider({purpose='review:webmeet-profile',name='webmeet-profile',total=null}={}){
  if(!/^(review|test|sop|job|run):[a-zA-Z0-9_.-]+$/.test(purpose))throw Error('Use a registered purpose tag')
  const health=await request('/health')
  if(!health.ok||!health.tiers?.some(t=>t.x_tier?.serves===upstream+'/'+model))
    throw Error('Expected the workspace Qwen tier on Pworker')
  const root='/v1/control/jobs'
  const {id}=await request(root,{body:{kind:'external',purpose,name,total,priority:'normal',upstreams:[upstream]}})
  if(!/^job-[A-Za-z0-9-]+$/.test(id))throw Error('Pworker did not register a job')
  const tags={'x-pworker-job':id,'x-pworker-purpose':purpose,'x-pworker-cache':'off',
    'x-pworker-priority':'normal','x-pworker-no-fallback':'1'}
  let ended=false
  const send=(body,signal)=>{
    if(ended)throw Error('The Pworker job has ended')
    return request('/u/'+upstream+'/v1/chat/completions',{tags,signal,body:{
      temperature:0,seed:47,...body,model,stream:false,chat_template_kwargs:{enable_thinking:false}
    }})
  }
  const client=pworkerClient({provider:'openai',model,upstream,job:id,purpose,
    exchange:({max_completion_tokens,...body})=>send({...body,max_tokens:max_completion_tokens})})
  return {
    id,model,upstream,client,
    async complete({text,system='',maxTokens=2048,temperature=0,seed=47,signal,schema}){
      const messages=[...(system?[{role:'system',content:system}]:[]),{role:'user',content:text}]
      const format=schema?{response_format:{type:'json_schema',json_schema:{name:'evaluation',strict:true,schema}}}:{}
      const raw=await send({messages,max_tokens:maxTokens,temperature,seed,...format},signal)
      const result=raw.choices[0].message.content
      if(typeof result!=='string'||!result.trim())throw Error('Empty text from Pworker')
      return result.trim()
    },
    progress:(done,failed=0)=>request(root+'/'+id+'/progress',{body:{done,failed}}),
    async finish(state='completed'){
      if(!labels.has(state))throw Error('Invalid job state')
      const report=await request(root+'/'+id+'/finish',{body:{state}})
      ended=true
      return report
    }
  }
}

// Use the exact deployed validator and commit path. Each conversation gets its
// own state. Only the current message and public axis definitions reach Qwen.
// Hold one checked build in memory for the entire run, including across a demo
// rebuild on disk. Give each game its own working copy of every asset.
const assets=new Map()
async function verified(key){
  const data=await readFile(new URL('../../../../docs/model-comparison/'+key,import.meta.url))
  if(sha(data)!==manifest.profileAssets[key])throw Error('Mismatched profile asset '+key)
  return data
}
async function load(key){
  if(!assets.has(key))assets.set(key,verified(key))
  return Uint8Array.from(await assets.get(key)).buffer
}
export async function profileSession(job,random=()=>.25){
  const groups=JSON.parse(new TextDecoder().decode(await load('wireVMTools/profiling/discovery/axes.json')))
  const game=await openDiscovery(load,random,'apiLLM',{lazy:true})
  const propose=await apiDiscovery({},groups,job.client)
  return async text=>{
    const proposal=await propose(text,game.snapshot())
    const result=game.respond(text,proposal,'apiLLM')
    if(result)result.profile.strategy='apiLLM'
    return {proposal,result}
  }
}
