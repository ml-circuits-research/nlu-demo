import {test} from 'node:test'
import assert from 'node:assert/strict'
import {openProvider,profileSession} from './provider.mjs'
import {replayProfile} from './provider-run.mjs'

const purpose='test:webmeet',model='qwen4-35b-a3b'
const id='job-fake',root='/v1/control/jobs'
const textReply=content=>({model,choices:[{message:{content},finish_reason:'stop'}]})
function toolReply(name,args={}){
  return {model,choices:[{message:{tool_calls:[{type:'function',function:{name,arguments:JSON.stringify(args)}}]},finish_reason:'tool_calls'}]}
}

function worker(t,replies,{tier='qwen/'+model}={}){
  const calls=[]
  t.mock.method(globalThis,'fetch',async(url,options)=>{
    const {origin,pathname}=new URL(url)
    assert.equal(origin,'http://127.0.0.1:18080')
    assert.equal(options.redirect,'error')
    assert.equal(options.credentials,'omit')
    const body=options.body?JSON.parse(options.body):null
    if(pathname==='/health')return Response.json({ok:true,tiers:[{x_tier:{serves:tier}}]})
    if(pathname===root){
      assert.equal(body.purpose,purpose)
      assert.deepEqual(body.upstreams,['qwen'])
      return Response.json({id})
    }
    if(pathname===root+'/'+id+'/finish')return Response.json({state:body.state})
    assert.equal(pathname,'/u/qwen/v1/chat/completions')
    assert.equal(options.headers['x-pworker-purpose'],purpose)
    assert.equal(options.headers['x-pworker-job'],id)
    assert.equal(options.headers['x-pworker-cache'],'off')
    assert.equal(options.headers['x-pworker-no-fallback'],'1')
    assert.equal(body.model,model)
    assert.equal(body.stream,false)
    assert.equal(body.chat_template_kwargs.enable_thinking,false)
    calls.push(body)
    const {data,headers}=replies.shift()
    return Response.json(data,{headers:{'x-pworker-upstream':'qwen',...headers}})
  })
  return calls
}

test('text completion stays on the pinned registered worker and stops after finish',async t=>{
  const calls=worker(t,[{data:textReply('  Yes.  ')}])
  const job=await openProvider({purpose})
  assert.equal(await job.complete({system:'Instruction',text:'Prompt',maxTokens:128}),'Yes.')
  assert.equal(calls[0].max_tokens,128)
  assert.deepEqual(calls[0].messages,[{role:'system',content:'Instruction'},{role:'user',content:'Prompt'}])
  await job.finish()
  await assert.rejects(job.complete({text:'Follow up'}),/job has ended/)
  assert.equal(calls.length,1)
})

test('reject other tiers, unregistered purposes, fallback, cache hits and truncated output',async t=>{
  worker(t,[],{tier:'unexpected'})
  await assert.rejects(openProvider({purpose:'untagged'}),/purpose/)
  await assert.rejects(openProvider({purpose}),/workspace Qwen/)
  const data=textReply('reply')
  worker(t,[{data:{...data,model:'unexpected'}},{data,headers:{'x-pworker-upstream':'unexpected'}},
    {data,headers:{'x-pworker-fallback':'qwen/'+model}},{data,headers:{'x-pworker-cache':'hit'}},
    {data:{model,choices:[{finish_reason:'length'}]}}])
  const job=await openProvider({purpose})
  for(let i=0;i<4;i++)await assert.rejects(job.complete({text:'test'}),/Unexpected model/)
  await assert.rejects(job.complete({text:'test'}),/incomplete/)
})

test('the deployed profile validator admits supported quotes only and sends no labels or history',async t=>{
  const say='I led a small team of divers through the rescue.'
  const observe=quote=>toolReply('profile_observe',{proposals:[{axis:'lead',direction:1,confidence:.9,quote}],intro:'',question:''})
  const calls=worker(t,[{data:observe(say)},{data:observe(say)},{data:toolReply('profile_defer')},{data:toolReply('bad')}])
  const job=await openProvider({purpose})
  const inputs=[say,'My colleague was there.','Draw two boxes.','Hello.']
  const {results,done,failed,deferred,errors}=await replayProfile(
    [{id:'one',turns:inputs.map(say=>({say,signals:['hiddenTestLabel']}))}],()=>profileSession(job))
  assert.equal(done,4)
  assert.equal(failed,1)
  assert.equal(deferred,1)
  assert.deepEqual(errors,[{id:'one',turn:4,kind:'invalid proposal'}])
  assert.deepEqual(results[0].turns.map(t=>t.actual),[{lead:1},{},{},{}])
  assert.deepEqual(results[0].turns.slice(-2),[{actual:{},reply:'',missing:false},{actual:{},reply:'',missing:true}])
  assert.equal(calls.length,4)
  for(const [i,body] of calls.entries()){
    assert.equal(body.tools[0].function.name,'profile_observe')
    assert.equal(body.max_tokens,2048)
    assert.equal(body.messages.length,2)
    assert.deepEqual(JSON.parse(body.messages.at(-1).content),{message:inputs[i]})
    assert.doesNotMatch(JSON.stringify(body),/hiddenTestLabel/)
    if(i>0)assert.equal(JSON.stringify(body).includes(say),false)
  }
})

test('concurrent replays preserve input order and isolate state and signed evidence',async()=>{
  const cases=['a','b','c'].map(id=>({id,turns:[{say:id},{say:'again'}]}))
  const {results,failed}=await replayProfile(cases,async()=>{
    let first
    return async text=>{
      if(text==='a')await new Promise(resolve=>setTimeout(resolve,10))
      first??=text
      return {result:{text:first,records:[{axis:'lead',value:-.4}]}}
    }
  },{slots:2})
  assert.equal(failed,0)
  assert.deepEqual(results,cases.map(({id,turns})=>({id,turns:turns.map(()=>({actual:{lead:-1},reply:id,missing:false}))})))
})
