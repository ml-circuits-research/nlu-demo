// One visible training turn with its annotated prefix. Not an independent score.
import {join} from 'node:path'
import {readFile,mkdir,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {root,siteDir} from '../paths.mjs'
import webmeet from '../../../../docs/model-comparison/webmeet.mjs'
import {manifest,asset,openModel} from '../../../../../wireVM-webmeet/models/common/release.mjs'
import {openStrategy} from '../../../../../wireVM-webmeet/models/index.mjs'
import {program,sentences} from '../../../../../wireVM-webmeet/models/common/training/translate.mjs'
import {config} from '../../../../../wireVM-webmeet/models/profiling/interview/config.mjs'
import {inspectReply} from '../../../../../wireVM-webmeet/models/profiling/interview.mjs'
import {interviewTools} from '../../../../../wireVM-webmeet/wireVMTools/profiling/interview.mjs'
import {initial,start} from '../../../../../wireVM-webmeet/wireVMTools/diagram/scene.mjs'
import {openState} from '../../../../../wireVM-webmeet/wireVMTools/common/state.mjs'
import {serialize} from '../../../../../wireVM-webmeet/wireVMTools/common/wires.mjs'
import {home,digest} from '../../../../../wireVM-webmeet/tools/interview/sol.mjs'
import {ask} from '../../../../../wireVM-webmeet/tools/interview/observations.mjs'
const [job,id,n]=process.argv.slice(2)
const out=join(root,'results/axes/traces',id+'-'+n)
const input=join(home,'adaptive')
const read=async file=>(await readFile(join(input,file+'.jsonl'),'utf8')).trim().split('\n').map(JSON.parse)
const session=(await read(job+'.sessions')).find(s=>s.id===id)
assert(session.accepted&&session.split==='train')
const tools=interviewTools(config,session.bank.map(k=>config.bank.find(a=>a.id===k)))
const entry=session.turns[Number(n)-1]
let {world}=tools.execute(tools.initial,0,[],[ask])
for(const t of session.turns.slice(0,Number(n)-1)){
  const {sources}=inspectReply(sentences(t.syntax),t.i+1)
  world=tools.execute(world,t.i+1,sources,t.trace.calls).world
  assert.equal(digest(world.toSOP()),t.after)
}
assert.equal(tools.snapshot(world).questions.at(-1).prompt,entry.prompt)
const reading=sentences(entry.syntax)
const {sources}=inspectReply(reading,Number(n))
const results={}
for(const mode of ['wireVSS','toolVSS']){
  const item=manifest.active[mode],release=webmeet.interview[mode]
  const weights=await readFile(join(siteDir,'model-comparison',release.file))
  assert.equal(digest(weights),release.sha256)
  const {runtime}=await openModel(mode,{weights:false})
  try{
    const load=name=>name===item.name+'.zip'?Uint8Array.from(weights).buffer:asset(name)
    const {model}=await openStrategy(mode,{item,runtime,load})
    const state={...start(initial([])),index:2*(Number(n)-1),interview:world}
    state.current=openState(runtime.host,state)
    const result=await model.run(runtime,state,reading)
    results[mode]={weights:release.sha256,error:result.error,decisions:result.decisions,calls:result.calls,
      publishedWires:result.observations.filter(w=>w.id.startsWith('interview.call.')).map(w=>serialize(w)),
      profile:result.session.interviewView,answer:result.response}
  }finally{await runtime.lib.close()}
}
const rater=JSON.parse(await readFile(join(input,job+'.json'))).rater
const annotation=(await read(rater)).find(r=>r.input===entry.input)
const trace={job,id,turn:Number(n),question:entry.prompt,reply:entry.say,syntax:entry.syntax,
  previousProfile:tools.snapshot(world),availableSources:sources.map(w=>serialize(w)),
  annotation:{rater,raw:JSON.parse(annotation.raw),rejected:entry.trace.rejected,targets:program(entry.trace.calls)},results}
await mkdir(out,{recursive:true})
await writeFile(join(out,'trace.json'),JSON.stringify(trace,null,2)+'\n',{flag:'wx'})
console.log(trace.annotation.targets)
for(const [mode,r] of Object.entries(results))console.log(mode,r.error,r.calls.length,r.profile?.axes?.[entry.axis],r.answer)
