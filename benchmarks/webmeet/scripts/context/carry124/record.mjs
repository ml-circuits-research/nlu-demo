// pworker only. The recorder never opens proof, goals, grades or archived responses.
import assert from 'node:assert/strict'
import {mkdirSync,openSync,writeSync,closeSync,readFileSync,writeFileSync,existsSync} from 'node:fs'
import {join} from 'node:path'
import {gzipSync} from 'node:zlib'
import {modes,inputs,checkPin,checkSite,validatePrefixes,sha,hash,read} from './inputs.mjs'
import {release,withExchanges,withoutExchanges} from './observe.mjs'

const [name,directory,only]=process.argv.slice(2)
assert(directory&&(!only||modes.includes(only)))
const {info,rows}=inputs(),verified=checkSite(name)
const env=await release(verified,info)
const certificates=validatePrefixes(rows,env.parse)
const output=join(directory,name)
mkdirSync(output,{recursive:true})
const code=()=>Object.fromEntries(['inputs.mjs','observe.mjs','record.mjs'].map(f=>[f,sha(read(f))]))
const pinned=code()

for(const mode of only?[only]:modes){
  const path=join(output,mode)
  assert(!existsSync(path+'.json'))
  const fd=openSync(path+'.jsonl.gz','wx')
  const start=Date.now()
  let chat,n=0,invocations=0
  try{
    for(const key of Object.keys(env.assets))delete env.assets[key]
    chat=await (mode==='loadWorld'?withoutExchanges(env):withExchanges(env))
    for(const [i,row] of rows.entries()){
      const {id,story,say,at,prefix,syntax}=row
      if(mode==='own'){
        if(!at)chat.reset()
      }else{
        chat.thaw(prefix)
        assert.equal(sha(chat.save()),certificates[i].world,'SOP restore changed '+id)
      }
      const {scene:before,focus:priorFocus,pending:priorPending}=chat.view()
      env.approval.length=0
      const tick=performance.now()
      const {result,sop,sourceOrder,world,prior,next,detail}=await chat.respond(say)
      const elapsedMs=performance.now()-tick
      const {scene,focus,pending}=chat.view()
      const {decisions,program,text,modelInvoked,status,partial,receipts}=result
      const approval=env.approval.slice()
      const invoked=!!modelInvoked
      const clean=invoked&&!approval.length&&!partial&&status!=='refused'&&!pending
      assert.equal(sop,syntax,'Delivered SOP differs for '+id)
      assert(sourceOrder.length)
      if(mode==='certified'){
        assert.equal(prior.transcriptHash,certificates[i].transcript)
        assert.equal(prior.historyHash,certificates[i].history)
      }
      if(mode==='loadWorld')assert.equal(prior.transcript.length,0)
      const raw={story,id,say,before,scene,pending,focus,decisions,program,input:[sop],text,invoked,status,
        partial,decision:invoked?'wireVSS':'reader-error',receipts,approval,clean}
      const audit={mode,at,priorFocus,priorPending,world,prior,next,sourceOrder,
        hashes:{world:sha(world),say:sha(say),sop:sha(sop),sourceOrder:hash(sourceOrder),
          input:hash({sop,sourceOrder}),outcome:hash(raw)},detail,elapsedMs}
      const bytes=gzipSync(JSON.stringify({raw,audit})+'\n')
      assert.equal(writeSync(fd,bytes),bytes.length)
      n++
      invocations+=Number(invoked)
      if(at===5)console.log(name,mode,story,n)
    }
  }finally{
    closeSync(fd)
    await chat?.close()
  }
  assert.equal(n,84)
  assert.equal(invocations,n)
  assert.deepEqual(code(),pinned)
  const {header,modules,data,scripts}=checkSite(name)
  assert.equal(data.weights,env.assets['model-comparison/build/candidate.zip'])
  const receipt={name,mode,n,invocations,weights:data.weights,archiveHeader:header,modules,scripts,
    assets:env.assets,menu:env.review.menu,inputCondition:env.review.inputCondition,splitter:env.review.circuits,
    parameterRules:env.review.parameterRules,checks:checkPin,certificates:hash(certificates),code:pinned,
    elapsedMs:Date.now()-start,raw:sha(readFileSync(path+'.jsonl.gz'))}
  writeFileSync(path+'.json',JSON.stringify(receipt,null,2)+'\n',{flag:'wx'})
  console.log(name,mode,receipt.n,receipt.raw)
}
