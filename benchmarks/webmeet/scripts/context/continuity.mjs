// Freeze with python3 continuity.py before running any policy. Invoke via pworker:
// node continuity.mjs MODE OUTPUT_FILE [candidate.zip]
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {registerHooks} from 'node:module'
import {readFile,open} from 'node:fs/promises'
import {manifest,openModel} from '../../../../../wireVM-webmeet/models/common/release.mjs'
import {sentences} from '../../../../../wireVM-webmeet/models/common/training/translate.mjs'
import {parseProgram} from '../../../../../wireVM-webmeet/wireVMTools/common/vm.mjs'
import {restore} from '../../../../../wireVM-webmeet/wireVMTools/common/state.mjs'
import {support} from '../../../../../wireVM-webmeet/wireVMTools/index.mjs'

const [mode,file,candidate]=process.argv.slice(2)
assert(['toolVSS','wireVSS'].includes(mode)&&file&&process.argv.length<=5,
  'Use MODE OUTPUT_FILE [candidate.zip]')
const sha=x=>createHash('sha256').update(x).digest('hex')
const output=new URL('../../results/context/continuity/',import.meta.url)
const registration=JSON.parse(await readFile(new URL('registration.json',output),'utf8'))
const data=await readFile(new URL('cases.jsonl',output))
assert.equal(sha(data),registration.casesSha256)
assert.equal(sha(await readFile(new URL(import.meta.url))),registration.scorerSha256)
const cases=data.toString('utf8').trim().split('\n').map(JSON.parse)
assert.equal(new Set(cases.map(c=>c.first)).size,64)
assert.equal(cases.length,64)
for(const c of cases){
  const owner={draw:'diagram',facts:'profiling'}[c.group]
  assert(owner&&c.turns.length)
  for(const [i,r] of c.turns.entries()){
    assert(r.split==='dev'&&r.syntax&&Number(r.turn)===i&&r.session===c.session&&r.source===c.source)
    assert(parseProgram(r.calls).every(item=>support.owner(item.type)===owner))
  }
}

// Use ordinary()'s actual reference executor and strict per-turn success function.
// The modern joint policy exposes its decision entry point as model.run().
const root=new URL('../../../../../wireVM-webmeet/',import.meta.url)
const history=new URL('history/experiments/compare/',root)
const bindings=new Map(Object.entries({
  '../../browser/editor-vm.mjs':'wireVMTools/common/vm.mjs',
  '../../browser/editor-dialogue.mjs':'wireVMTools/profiling/facts.mjs',
  '../../browser/editor-wires.mjs':'wireVMTools/common/wires.mjs',
  '../../browser/editor-state.mjs':'wireVMTools/common/state.mjs',
  '../../browser/editor-scene.mjs':'wireVMTools/diagram/scene.mjs',
  '../schema_tools/load.mjs':'models/common/training/translate.mjs',
  './inference.mjs':new URL('../continuity/bridge.mjs',import.meta.url).href
}))
const hooks=registerHooks({resolve(spec,ctx,next){
  return ctx.parentURL?.startsWith(history.href)&&bindings.has(spec)?
    next(new URL(bindings.get(spec),root).href,ctx):next(spec,ctx)
}})
const {reference,success,effect}=await import(new URL('scoring.mjs',history))
hooks.deregister()

const release=manifest.active[mode].name+'.zip'
const weightsSha256=candidate?sha(await readFile(candidate)):manifest.files[release]
const run={mode,archive:candidate??release,weightsSha256,casesSha256:registration.casesSha256,
  reader:'historical editor-circuits-v1 syntax',readerInvoked:false}
const toJSON=x=>JSON.stringify(x,(_,v)=>v instanceof Map?Object.fromEntries(v):v)
const disabled=(runtime,calls)=>calls.filter(c=>{
  try{runtime.tools.check(c.type);return false}catch{return true}
}).map(c=>c.type)

async function episode(runtime,model,c,out,counts){
  const control={host:runtime.host,parse:runtime.parse,tools:runtime.host.tools}
  let state=restore(runtime.host,c.turns[0].initial_world)
  let gold=restore(control.host,c.turns[0].initial_world)
  let complete=true
  counts.sessions++
  for(const row of c.turns){
    const syntax=sentences(row.syntax)
    counts.savedReadings++
    const t=performance.now()
    // Only the policy's committed session becomes its next input. On rejection
    // the executor itself returns the unchanged state.
    const actual=await model.run(runtime,state,syntax)
    const elapsedMs=Math.round(1000*(performance.now()-t))/1000
    assert(actual.session&&Array.isArray(actual.calls))
    const expected=await reference(control,gold,syntax,undefined,parseProgram(row.calls))
    const ok=success(gold,expected,actual)
    const blocked=disabled(runtime,actual.calls)
    const refused=!!actual.error
    const last=refused?actual.calls.at(-1)?.type:null
    const result={...run,group:c.group,first:c.first,source:c.source,session:c.session,
      turn:Number(row.turn),order:Number(row.order),text:row.text,syntaxSha256:sha(row.syntax),
      beforeSha256:sha(toJSON(effect(state))),calls:actual.calls,decisions:actual.decisions,
      modelInvoked:actual.decisions>0,elapsedMs,error:actual.error??null,refused,disabled:blocked,
      response:actual.response,actualEffect:effect(actual.session),expectedResponse:expected.response,
      expectedEffect:effect(expected.session),ok}
    await out.writeFile(toJSON(result)+'\n')
    counts.turns++
    counts.ok+=Number(ok)
    counts.refused+=Number(refused)
    counts.disabled+=Number(blocked.length>0)
    counts.invoked+=Number(result.modelInvoked)
    if(last)counts.lastCallOnRefusal[last]=(counts.lastCallOnRefusal[last]??0)+1
    complete&&=ok
    gold=expected.session
    state=actual.session
  }
  counts.complete+=Number(complete)
}

const {runtime,model}=candidate?
  await (await import('../../../../../wireVM-webmeet/tools/simulation/load.mjs')).loadCandidate(mode,candidate):
  await openModel(mode)
const summary={}
try{
  const out=await open(file,'wx')
  try{
    for(const group of ['draw','facts']){
      const counts=summary[group]={sessions:0,turns:0,savedReadings:0,readerInvocations:0,invoked:0,
        complete:0,ok:0,refused:0,disabled:0,lastCallOnRefusal:{}}
      for(const c of cases.filter(c=>c.group===group))await episode(runtime,model,c,out,counts)
      assert.equal(counts.sessions,32)
      assert.equal(counts.turns,registration.counts[group].turns)
      console.log(JSON.stringify({...run,group,...counts}))
    }
  }finally{await out.close()}
}finally{await runtime.lib.close()}
