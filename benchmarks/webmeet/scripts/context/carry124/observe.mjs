// Browser model, reader, executor, consent gate and presentation from one review build.
// No module from another release enters inference.
import assert from 'node:assert/strict'
import {hash,sha,read} from './inputs.mjs'

export async function release({site,data,scripts},info){
  const load=file=>import(new URL(file,site))
  const studio=file=>load('model-comparison/'+file+'.mjs')
  const {default:manifest}=await load('build/manifest.mjs')
  const {default:review}=await studio('review')
  assert.equal(manifest.release,data.release)
  assert.equal(review.fixture,null)
  assert.equal(review.mode,'wireVSS')
  assert.equal(review.arm,'frozen')
  assert.equal(review.inputCondition,'input4')
  assert.equal(review.menu,info.checks.input4.menu)
  assert.equal(review.rvss,info.readerHash)
  assert.equal(review.files['candidate.zip'],data.weights)
  assert.equal(review.circuits,data.splitter)
  assert.deepEqual(review.parameterRules,data.interpreter)
  assert.deepEqual(review.coordinates,{session:data.session,studio:data.studio,reader:scripts['build/nlu/soplang-nlu.mjs']})
  assert.equal(data.cases,info.messageHash)
  assert.equal(data.assets['build/nlu/rvss.zip'],info.readerHash)

  const assets={},approval=[]
  globalThis.fetch=async url=>{
    const p=new URL(url)
    assert.equal(p.protocol,'file:')
    assert(p.href.startsWith(site.href))
    const name=p.pathname.slice(site.pathname.length),bytes=read(p.href)
    const key=name.slice('model-comparison/build/'.length)
    const expected=data.assets[name]??(name.startsWith('model-comparison/build/')?review.files[key]:null)
    assert(expected,'Unexpected asset '+name)
    assert.equal(assets[name]=sha(bytes),expected,'Bad asset '+name)
    return new Response(bytes)
  }
  globalThis.postMessage=({type,count,action,names,port})=>{
    assert.equal(type,'confirmDiagramReset')
    approval.push({count,action,names})
    port.postMessage(false)
    port.close()
  }
  const {parse,readValue}=await studio('wireVMTools/common/parser')
  return {site,load,studio,assets,approval,manifest,review,parse,readValue}
}

function view(s){
  return {scene:s.scene,focus:s.focus,pending:s.pending?.[0]||''}
}
function history(s){
  const transcript=s.transcript??[],interviewHistory=s.interviewHistory??[]
  return {transcript,interviewHistory,transcriptHash:hash(transcript),historyHash:hash(interviewHistory)}
}

// Only this branch can attach the original typed exchanges. The shipped
// loadWorld restores a document and deliberately drops these two arrays.
export async function withExchanges(env){
  const {load,studio,review,manifest}=env
  const {initial,start}=await studio('wireVMTools/diagram/scene')
  const {dump,restore,openState,activeMemory}=await studio('wireVMTools/common/state')
  const {reading,get}=await studio('wireVMTools/common/wires')
  const {evidence}=await studio('wireVMTools/common/inference')
  const {committedReplies}=await studio('committed-replies')
  const {confirmModelReset}=await studio('reset-consent')
  const {loadPolicy}=await studio('loader')
  const nlu=await load('build/nlu/soplang-nlu.mjs')
  const bytes=await (await fetch(new URL('build/nlu/rvss.zip',env.site))).arrayBuffer()
  const engine=await nlu.createReader({strategy:nlu.rvss,readings:1,includeSourceOrder:true,modelUrl:bytes})
  const item=manifest.active[review.mode]
  const {runtime,model}=await loadPolicy(item.name,nlu.parseCircuit,()=>{},item.sha256)
  assert.equal(model.mode,'wireVSS')
  assert.equal(model.circuitPolicy,true)
  assert.equal(runtime.lib.config.dataset,review.menu)
  const c=runtime.host
  let s
  function reset(){
    model.reset?.()
    s=start(initial([]))
    s.current=openState(c,s)
    const interview=model.interview??runtime.interview
    if(interview)s.interviewView=interview.snapshot()
  }
  function thaw({sop,transcript,history}){
    model.reset?.()
    s=restore(c,sop)
    if(transcript){
      s.transcript=structuredClone(transcript)
      s.interviewHistory=structuredClone(history)
    }
  }
  const save=()=>dump(c,s)
  async function respond(say){
    const before=s,prior=history(s),world=save()
    const {candidates}=await engine.propose(say.trim())
    assert(candidates.length)
    const {sop,sourceOrder}=candidates[0]
    assert(sourceOrder.length)
    const syntax=[reading(nlu.parseCircuit,sop,sourceOrder)]
    // Observe the released encoder's unmodified output at each real circuit.
    // Forward the same object to the network. No expected inputs participate.
    const projections=[]
    const observe=tx=>{
      const enc=runtime.projection.encode(tx)
      const {handles,types,features,worldCount,context}=enc
      projections.push({world:hash(tx.state),request:hash(tx.inputs),context,positions:features.length,
        encoding:hash({handles,types,features,worldCount})})
      return enc
    }
    const observed={...runtime,projection:{...runtime.projection,encode:observe}}
    const proposal=await model.run(observed,s,syntax)
    const invoked=!!proposal.decisions
    assert(invoked&&projections.length)
    assert.equal(projections[0].context.condition,'input4')
    assert.equal(projections[0].context.history,prior.transcript.reduce((n,t)=>n+t.request.length+t.reply.length,0))
    assert.equal(hash(s.transcript??[]),prior.transcriptHash)
    assert.equal(hash(s.interviewHistory??[]),prior.historyHash)
    assert.equal(save(),world)
    const result=await confirmModelReset(before,proposal)
    const calls=result.calls.map(({type,args},i)=>'@t'+(i+1)+' '+type+' '+
      Object.entries(args).map(([k,v])=>k+'=$'+v).join(' ')).join('\n')
    // Mirror studio.respond's visitor-facing fields for exact archive comparison.
    let text,status
    if(result.error){
      text=result.receipts?.some(r=>r.resolution?.decision==='ask')?result.response:'No change. '+result.error
      status='refused'
    }else{
      const answer=result.circuits?result.presentation:committedReplies(result,{get,activeMemory,evidence,catalog:c.public})
      s=result.session
      status=result.changed?'changed':result.reply?'chat':s.pending?'question':'answer'
      const knowledge=result.observations.some(w=>w.type==='knowledge.answer')
      const shown=result.circuits?answer.text:knowledge?answer.text.replace(/ \[[^\]\n]+\](?= \/ |$)/gm,''):answer.text
      const follow=result.interviewQuestion
      text=follow&&!shown.endsWith(follow)?[shown,follow].filter(Boolean).join('\n'):shown
    }
    const {transcriptHash,historyHash}=history(s)
    return {result:{text,status,decisions:result.decisions??0,receipts:result.receipts,modelInvoked:invoked,
      program:result.error?result.raw||calls:calls,partial:result.error?undefined:result.partial},
      sop,sourceOrder,world,prior,next:{world:sha(save()),transcriptHash,historyHash},
      detail:{projections,circuits:proposal.circuits,calls:proposal.calls,replySyntax:proposal.replySyntax,
        presentation:proposal.presentation,error:proposal.error,cancelled:result.cancelled,
        committed:s!==before,afterExchanges:(s.transcript??[]).slice(prior.transcript.length)}}
  }
  return {reset,thaw,respond,view:()=>view(s),save,close:async()=>{
    try{await model.close?.()}finally{try{await runtime.lib?.close?.()}finally{await engine.close()}}
  }}
}

// Use createSession directly for the document-only condition. Every request
// has its own loadWorld, including the first turn of each story.
export async function withoutExchanges(env){
  const {createSession}=await env.load('session.mjs')
  const chat=await createSession('rvss','browser',()=>{},'wireVSS')
  function view(){
    const snapshot=chat.snapshot()
    const rows=env.parse(chat.saveWorld(),{ordered:true})
    const canvas=rows.find(w=>w.id==='canvas'),layout=rows.find(w=>w.id==='layout')
    assert.equal(canvas.type,'draw.canvas')
    assert.equal(layout.type,'draw.layout')
    const scene={objects:snapshot.objects.map(({extent,primitive,...o})=>o),bars:snapshot.bars,
      serial:Number(canvas.attrs.serial[0]),revision:snapshot.revision,
      layout:{axis:snapshot.layout,manual:snapshot.manualLayout,order:(layout.attrs.order??[]).map(x=>env.readValue(x).v)}}
    return {scene,focus:snapshot.focus,pending:snapshot.pending}
  }
  return {view,save:chat.saveWorld,thaw:({sop})=>chat.loadWorld(sop),close:chat.close,async respond(say){
    const world=chat.saveWorld(),result=await chat.respond(say)
    assert.equal(result.decision,'wireVSS')
    assert.equal(result.input.length,1)
    const [sourceOrder]=result.input.coordinates
    return {result,sop:result.input[0],sourceOrder,world,prior:history({}),next:{world:sha(chat.saveWorld())},
      detail:{circuits:result.circuits}}
  }}
}
