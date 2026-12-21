// Diagnostics on openly authored cases. Inference receives syntax and its own state only.
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {openModel,manifest} from '../../../../../wireVM-webmeet/models/common/release.mjs'
import {sentences} from '../../../../../wireVM-webmeet/models/common/training/translate.mjs'
import {initial,start} from '../../../../../wireVM-webmeet/wireVMTools/diagram/scene.mjs'
import {get} from '../../../../../wireVM-webmeet/wireVMTools/common/wires.mjs'

const out=process.argv[2]
await mkdir(out)
const sha=x=>createHash('sha256').update(x).digest('hex')
const raw=await readFile(new URL('../../cases/clarifications/branches.json',import.meta.url))
const sessions=JSON.parse(raw)
const site=new URL('../../../../docs/build/nlu/',import.meta.url)
globalThis.fetch=async url=>{
  const file=new URL(url)
  assert(file.href.startsWith(site.href))
  return new Response(await readFile(file))
}
const nlu=await import(new URL('soplang-nlu.mjs',site))
const messages=(s,answer)=>[s.open,s.detour,answer,s.recall].filter(Boolean)
const inputs=new Set(sessions.flatMap(s=>s.answers.flatMap(([answer])=>messages(s,answer))))
const summary={cases:sha(raw),readers:{},models:{},isolation:[]}
let accesses=0
const trap=()=>{accesses++;throw Error('Raw message read')}
const forbidden=new Proxy({}, {get:trap,ownKeys:trap,has:trap,getOwnPropertyDescriptor:trap})

function describe(result){
  const {calls,response,error,decisions,session,observations}=result
  const status=observations.filter(w=>w.type==='vm.result').map(w=>get(w,'status'))
  const findings=observations.filter(w=>w.type==='dialog.finding').map(w=>Object.fromEntries(
    ['subject','field','status','content','turn'].map(k=>[k,get(w,k)])))
  const {scene,world,pending}=session
  return {calls,response,error,decisions,status,findings,scene,world,pending}
}
for(const reader of ['rvss','brainvss']){
  const bytes=await readFile(new URL(reader+'.zip',site))
  const buffer=Uint8Array.from(bytes).buffer
  const engine=await nlu.createReader({strategy:nlu[reader],readings:1,
    ...(reader==='rvss'?{modelUrl:buffer}:{modelURL:buffer})})
  const readings=new Map()
  try{
    for(const text of inputs){
      try{
        const result=await engine.propose(text)
        const sop=result.candidates[0]?.sop
        readings.set(text,sop?{sop}:{readerError:result.error||'No candidate'})
      }catch(e){readings.set(text,{readerError:e.message})}
    }
  }finally{await engine.close()}
  const failed=[...readings.values()].filter(r=>r.readerError).length
  summary.readers[reader]={sha256:sha(bytes),distinct:inputs.size,failed}
  await writeFile(join(out,reader+'.json'),JSON.stringify(Object.fromEntries(readings),null,2)+'\n')
  for(const mode of ['toolVSS','wireVSS']){
    const {runtime,model}=await openModel(mode)
    const name=manifest.active[mode].name
    const config=runtime.lib.config
    summary.models[mode]={name,sha256:manifest.files[name+'.zip'],ops:config.ops,limit:config.limit}
    assert.equal(model.run.length,3)
    const cases=[]
    let isolated=0
    try{
      for(const s of sessions)for(const [index,[answer]] of s.answers.entries()){
        const turns=[]
        let state=start(initial((s.nodes??[]).map(n=>[n,'grey'])))
        for(const text of messages(s,answer)){
          const r=readings.get(text)
          if(r.readerError){
            turns.push({text,...r})
            continue
          }
          const actual=await model.run(runtime,state,sentences(r.sop))
          const check=await model.run(runtime,state,sentences(r.sop),forbidden)
          assert.equal(accesses,0)
          assert(actual.decisions>0)
          assert.deepEqual(describe(check),describe(actual))
          assert.deepEqual(check.session,actual.session)
          isolated++
          turns.push({text,...describe(actual)})
          state=actual.session
        }
        cases.push({reader,mode,id:s.id,index,turns})
      }
    }finally{await runtime.lib.close()}
    assert(isolated>0)
    summary.isolation.push({reader,mode,isolated,accesses})
    await writeFile(join(out,reader+'-'+mode+'.jsonl'),cases.map(c=>JSON.stringify(c)+'\n').join(''))
    console.log(reader,mode,isolated,'identical predictions and states')
  }
}
await writeFile(join(out,'manifest.json'),JSON.stringify(summary,null,2)+'\n')
