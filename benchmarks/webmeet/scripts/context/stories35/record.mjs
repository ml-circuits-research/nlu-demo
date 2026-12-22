// One archive, no access to expected calls or post-turn goals. Run through pworker.
import assert from 'node:assert/strict'
import {readFile,mkdir,open,writeFile} from 'node:fs/promises'
import {gzipSync,gunzipSync} from 'node:zlib'
import {basename,resolve} from 'node:path'
import {loadCandidate} from '../../../../../../wireVM-webmeet/tools/simulation/load.mjs'
import {unpack} from '../../../../../../wireVM-webmeet/models/common/archive.mjs'
import {readerHash,closeReader} from '../../../../../../wireVM-webmeet/tools/simulation/exchanges/reader.mjs'
import {sentences} from '../../../../../../wireVM-webmeet/models/common/training/translate.mjs'
import {cases,results,messages,messageHash,fingerprint,snapshot,fresh,thaw,lines,sha,digest} from './fixtures.mjs'

const [mode,condition,zip,out]=process.argv.slice(2)
assert(['input1','input4'].includes(condition))
assert(['toolVSS','wireVSS'].includes(mode))
assert(zip&&out&&basename(out)===out&&encodeURIComponent(out)===out&&!out.includes('..')&&out!=='.')
const source=resolve(zip)
const archive=await readFile(source)
const weights=sha(archive)
const manifest=(await unpack(Uint8Array.from(archive).buffer)).get('manifest.json')
assert.equal(manifest.mode,mode)
assert.equal(manifest.simulation.inputCondition,condition)
const dest=new URL('runs/'+out+'/',results)
await mkdir(dest,{recursive:true})
const check=await readFile(new URL('check.json',cases))
const info=JSON.parse(check),verified=info.checks[condition]
assert.equal(sha(check),'48ee3674fb2b066b790c4fe090a73d19e3a265879a037522f41b247dd158cf8a')
assert.equal(info.failures.length,0)
assert.equal(info.readerHash,readerHash)
assert.equal(info.messageHash,messageHash)
assert.equal(info.fixtures,sha(await readFile(new URL('fixtures.mjs',import.meta.url))))
const data=await readFile(new URL('readings.jsonl',cases))
assert.equal(info.readings,sha(data))
const syntax=new Map(lines(data).map(t=>[t.id,t.syntax]))
assert.equal(syntax.size,verified.turns)
const header={mode,condition,archive:basename(source),weights,script:sha(await readFile(import.meta.filename)),
  fixtures:info.fixtures,readerHash,readings:info.readings,menu:verified.menu,
  messageHash,check:sha(check),prefixes:verified.prefixes,simulation:manifest.simulation}
const rowfile=await open(new URL('observed.jsonl.gz',dest),'wx')
const write=row=>rowfile.writeFile(gzipSync(JSON.stringify(row)+'\n'))
let trace=[]
const {model,runtime}=await loadCandidate(mode,source,undefined,x=>trace.push(x),{reusePrefix:false})
const config=runtime.lib.config
assert.equal(config.dataset,verified.menu)
assert.equal(model.mode,mode)
const began=Date.now()
let completions=0

function audit({logits,scores}){
  const order=logits.map((value,index)=>({op:config.ops[index],value})).sort((a,b)=>b.value-a.value)
  const best=order[0].op
  const slots=config.slots[config.ops.indexOf(best)]
  return {op:best,runnerUp:order[1].op,margin:order[0].value-order[1].value,
    domains:scores.map((available,i)=>({slot:slots[i],count:Object.keys(available).length}))}
}

async function turn(story,t,session,prefix){
  const before=snapshot(runtime,session)
  const input=sentences(syntax.get(t.id))
  const decision=fingerprint(runtime,session,input)
  if(prefix)assert.deepEqual(decision,prefix.decision)
  trace=[]
  const started=performance.now()
  let result
  try{
    result=await model.run(runtime,session,input)
  }catch(e){
    await write({id:t.id,history:prefix?'prepared':'own',before,decision,exception:e.stack,
      votes:trace.map(audit)})
    throw e
  }
  const ms=Math.round((performance.now()-started)*1000)/1000
  const votes=trace.map(audit)
  assert.equal(votes.length,result.decisions)
  assert(result.decisions>0)
  assert.deepEqual(result.calls.map(c=>c.type),votes.slice(0,result.calls.length).map(d=>d.op))
  if(result.error)assert.equal(result.session,session)
  else assert.equal(votes.at(-1).op,null)
  assert.deepEqual(before,snapshot(runtime,session))
  const row={story:story.id,id:t.id,say:t.say,history:prefix?'prepared':'own',
    selected:mode,invoked:true,decision,before,after:snapshot(runtime,result.session),ms,
    decisions:result.decisions,calls:result.calls,votes,error:result.error??null,
    observations:digest(result.observations),response:result.response,
    reply:result.presentation?.text??null,replySyntax:result.replySyntax??null}
  await write(row)
  completions++
  return result.session
}

try{
  await write(header)
  // Every submitted utterance starts with the session the policy actually left.
  // A rejected transaction carries its unchanged world and history into the next turn.
  for(const story of messages){
    let session=fresh()
    for(const t of story.turns)session=await turn(story,t,session)
    console.log(out,'own',story.id,completions)
  }
  // Only the diagnostic half reads prepared prefixes. Each is the session
  // immediately before that utterance. No diagnostic result seeds another turn.
  const bytes=await readFile(new URL(condition+'.jsonl.gz',cases))
  assert.equal(sha(bytes),verified.prefixes)
  const prepared=new Map(lines(gunzipSync(bytes)).map(p=>[p.id,p]))
  assert.equal(prepared.size,verified.turns)
  for(const story of messages){
    for(const t of story.turns){
      const prefix=prepared.get(t.id)
      await turn(story,t,thaw(runtime,prefix),prefix)
    }
    console.log(out,'prepared',story.id,completions)
  }
  assert.equal(weights,sha(await readFile(source)))
  assert.equal(completions,2*verified.turns)
  const log=sha(await readFile(new URL('observed.jsonl.gz',dest)))
  await writeFile(new URL('done.json',dest),JSON.stringify({weights,log,mode,condition,
    completions,ms:Date.now()-began})+'\n',{flag:'wx'})
}finally{
  await rowfile.close()
  await runtime.lib.close()
  await closeReader()
}
