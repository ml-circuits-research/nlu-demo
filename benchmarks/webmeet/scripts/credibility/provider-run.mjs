// Run fictional dialogues only. The scorer and its targets never reach the worker.
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {dirname} from 'node:path'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import manifest from '../../../../docs/model-comparison/webmeet.mjs'
import {openProvider,profileSession} from './provider.mjs'

export async function replayProfile(cases,makeSession,{slots=6,onProgress=()=>{}}={}){
  assert.ok(Number.isInteger(slots)&&slots>=1&&slots<=16)
  const queue=cases.map(({id,turns},index)=>({index,id,inputs:turns.map(t=>t.say)}))
  const results=Array(queue.length)
  let done=0,failed=0,deferred=0
  const errors=[]
  await Promise.all(Array.from({length:Math.min(slots,queue.length)},async()=>{
    while(queue.length){
      const {index,id,inputs}=queue.shift()
      const run=await makeSession(),turns=[]
      for(const text of inputs){
        try{
          const {result}=await run(text)
          if(!result)deferred++
          const actual=Object.fromEntries((result?.records??[]).map(r=>[r.axis,Math.sign(r.value)]))
          turns.push({actual,reply:result?.text??'',missing:false})
        }catch(e){
          failed++
          // Report known failure classes only. Raw exceptions could contain user text.
          const kind=e.message?.includes('invalid proposal')?'invalid proposal':
            e.message==='Missing or incomplete model response'?'incomplete response':e.name
          errors.push({id,turn:turns.length+1,kind})
          turns.push({actual:{},reply:'',missing:true})
        }
        done++
      }
      results[index]={id,turns}
      await onProgress(done,failed)
    }
  }))
  return {results,done,failed,deferred,errors}
}

async function main(input,output,parallelism='6'){
  assert.ok(input&&output&&input!==output,'Use node provider-run.mjs INPUT.jsonl OUTPUT.jsonl [SLOTS]')
  const source=await readFile(input,'utf8')
  const cases=source.trim().split('\n').map(line=>JSON.parse(line))
  assert.equal(new Set(cases.map(r=>r.id)).size,cases.length)
  for(const c of cases)assert.ok(c.turns.length&&c.turns.every(t=>typeof t.say==='string'&&t.say.trim()&&t.say.length<=1400))
  const total=cases.reduce((n,c)=>n+c.turns.length,0),slots=Number(parallelism)
  await mkdir(dirname(output),{recursive:true})
  const job=await openProvider({purpose:'review:webmeet-profile',name:'webmeet-axes',total})
  const startedAt=new Date()
  console.log('Pworker',job.id,job.model,manifest.build,total,'turns',slots,'slots')
  try{
    const onProgress=async(done,failed)=>{
      await job.progress(done,failed)
      console.log(done,'of',total,'turns,',failed,'errors')
    }
    const {results,...counts}=await replayProfile(cases,()=>profileSession(job),{slots,onProgress})
    const {stats}=await job.finish(counts.failed?'failed':'completed')
    const data=results.map(c=>JSON.stringify(c)).join('\n')+'\n'
    const sha=x=>createHash('sha256').update(x).digest('hex')
    const info={build:manifest.build,job:job.id,model:job.model,upstream:job.upstream,
      startedAt,elapsedMs:Date.now()-startedAt,slots,sourceSHA:sha(source),outputSHA:sha(data),...counts,stats}
    await writeFile(output,data)
    await writeFile(output+'.meta.json',JSON.stringify(info,null,2)+'\n')
    console.log(info)
    if(counts.failed)process.exitCode=1
  }catch(e){
    await job.finish('failed').catch(()=>{})
    throw e
  }
}
if(process.argv[1]===import.meta.filename)await main(...process.argv.slice(2))
