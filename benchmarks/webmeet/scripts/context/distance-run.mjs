// Submit inference through pworker. Recount separately after all shards finish.
import assert from 'node:assert/strict'
import {createWriteStream} from 'node:fs'
import {readFile,writeFile} from 'node:fs/promises'
import {join,resolve,basename} from 'node:path'
import {arch,platform,cpus} from 'node:os'
import {pipeline} from 'node:stream/promises'
import {createGzip} from 'node:zlib'
import {parseArgs} from 'node:util'
import {distanceReplay} from './distance-replay.mjs'
import {format,frozen,digest,sha,here,engine,describe,newDirectory,conditions,select,shardSpec} from './distance-files.mjs'

const usage='node scripts/context/distance-run.mjs MODE ARCHIVE.zip --out NEW_DIR [--shard I/N] [--job ID]\n'+
  'Use --check [--shard I/N] for frozen inputs only. Submit inference through pworker.'
const {values:args,positionals}=parseArgs({allowPositionals:true,options:{
  out:{type:'string'},shard:{type:'string'},job:{type:'string'},check:{type:'boolean'},help:{type:'boolean'}}})
const serializeError=e=>String(e?.message??e)

// Both named cards are needed for the frozen visibility audit. List them in
// board order for both twins. Do not put the intended target, operation, value
// or grade on the replay fixture. The policy sees only state and reading.
function fixture({labels,targetId,foilId,id,pair,direct,cue,say}){
  const candidates=labels.filter((_,i)=>[targetId,foilId].includes('obj'+(i+1)))
  assert.equal(candidates.length,2)
  return {labels,id,pair,direct,cue,say,expected:{target:candidates[0]},foil:candidates[1]}
}

function snapshot(state){
  const memory=[...state.current].filter(w=>!w.type.startsWith('draw.') && w.type!=='host.clock')
  return {scene:state.scene,index:state.index,focus:state.focus,pending:state.pending,
    memory:sha(JSON.stringify(memory)),profile:sha(JSON.stringify([...(state.interview??[])]))}
}

// Only the native choose() can supply a call or stop. Keep a reference to its
// input so we can cross-check the first decision against the earlier audit
// outside the timed interval. Later decisions append without rewriting it.
async function invoke(runtime,model,state,syntax){
  const times=[],chosen=[]
  let first,actual,error
  const begin=model.begin
  model.begin=function(...args){
    const choose=begin.apply(this,args)
    return rep=>{
      first??=rep
      const decision={positions:rep.features.length,world:rep.worldCount}
      times.push(decision)
      const started=performance.now()
      let call
      try{call=choose(rep)}finally{decision.ms=performance.now()-started}
      if(call)chosen.push(call)
      else decision.stop=true
      return call
    }
  }
  const rssBefore=process.memoryUsage.rss()
  const started=performance.now()
  let elapsedMs
  try{
    actual=await model.run(runtime,state,syntax)
  }catch(e){error=serializeError(e)}
  finally{elapsedMs=performance.now()-started;model.begin=begin}
  const rssAfter=process.memoryUsage.rss()
  const p=times[0]?.positions,limit=p+runtime.lib.config.public.length
  const firstInput=first?sha(JSON.stringify({features:first.features.slice(0,p),
    handles:first.handles.slice(0,limit),types:first.types.slice(0,limit)})):null
  if(actual){
    assert.equal(actual.decisions,times.length,'Unobserved policy decision')
    assert.deepEqual(actual.calls,chosen,'Selected and executed calls disagree')
    if(actual.error!==undefined)assert.equal(actual.session,state,'Rejected turn changed state')
    else assert(times.at(-1)?.stop,'Successful turn missing STOP')
  }
  const status=!actual?'inferenceFailure':actual.error!==undefined?'refused':'committed'
  return {status,times,elapsedMs,rssBefore,rssAfter,firstInput,calls:actual?.calls??chosen,
    error:actual?.error??error??null,response:actual?.response??null,
    after:actual?snapshot(actual.session):null}
}

async function* records(runtime,model,probes,fixtures){
  let complete=0
  for(const item of fixtures){
    const seen=[]
    for await(const {audit,state,syntax} of probes(item)){
      assert.equal(audit.id,item.id)
      seen.push(audit.key)
      const row={audit,before:null,result:null}
      if(!audit.failure){
        row.before=snapshot(state)
        row.result=await invoke(runtime,model,state,syntax)
        if(row.result.firstInput!==null)assert.equal(row.result.firstInput,audit.visible.featuresSha256)
      }
      yield JSON.stringify(row)+'\n'
    }
    assert.deepEqual(seen,conditions.map(c=>item.id+'-'+c))
    complete++
    if(complete%8===0 || complete===fixtures.length)console.log('Completed cards',complete,'of',fixtures.length)
  }
}

async function main(){
  if(args.help)return console.log(usage)
  const shard=shardSpec(args.shard)
  const {inputs,cases,work,cache}=await frozen()
  const fixtures=select(cases,shard).map(fixture)
  if(args.check){
    assert(!positionals.length && !args.out,usage)
    return console.log('Frozen inputs verified. Pair range',fixtures[0].pair,fixtures.at(-1).pair)
  }
  const [mode,path]=positionals
  assert(positionals.length===2 && ['toolVSS','wireVSS'].includes(mode) && args.out,usage)
  const archive=resolve(path)
  const {unpack}=await import(engine('models/common/archive.mjs'))
  const bytes=await readFile(archive)
  const info=(await unpack(Uint8Array.from(bytes).buffer)).get('manifest.json')
  assert(info.mode===mode && info.simulation && !info.interview,'Expected a joint simulation candidate')
  const weights=sha(bytes)
  const dir=await newDirectory(args.out)
  const {loadCandidate}=await import(engine('tools/simulation/load.mjs'))
  const {runtime,model}=await loadCandidate(mode,archive)
  try{
    assert.equal(model.mode,mode)
    assert.equal(typeof model.begin,'function')
    assert(!model.generate && runtime.interview)
    const {dataset,positions,workingWires,limit}=runtime.lib.config
    assert.equal(dataset,info.dataset)
    const code={}
    for(const file of ['distance-run.mjs','distance-files.mjs'])code[file]=await digest(here(file))
    for(const file of ['tools/simulation/load.mjs','tools/simulation/arms.mjs','models/common/network.mjs',
      'models/common/encoder.mjs','models/common/assets/manifest.json','models/common/assets/kernels.wasm',
      'wireVMTools/common/inference.mjs','wireVMTools/profiling/sequence.mjs'])code[file]=await digest(engine(file))
    const policy={mode,archive:basename(path),weights,simulation:info.simulation,menu:dataset,
      positions,workingWires,limit,conversation:runtime.conversation}
    const sceneConfig={book:{scale:runtime.host.book.scale},ink:runtime.host.ink}
    const run={format,shard,inputs,policy,code,sceneConfig,first:fixtures[0].pair,last:fixtures.at(-1).pair,
      probes:fixtures.length*conditions.length,started:new Date().toISOString(),
      job:args.job??process.env.PWORKER_JOB_ID??process.env.PWORKER_GPU_JOB_ID??null,
      host:{node:process.version,platform:platform(),arch:arch(),cpu:cpus()[0]?.model}}
    await writeFile(join(dir,'run.json'),describe(run),{flag:'wx'})
    const probes=distanceReplay(runtime,work,cache)
    const raw=join(dir,'probes.jsonl.gz')
    await pipeline(records(runtime,model,probes,fixtures),createGzip({level:6}),createWriteStream(raw,{flags:'wx'}))
    assert.equal(await digest(archive),weights,'Candidate changed during run')
    const end={finished:new Date().toISOString(),run:await digest(join(dir,'run.json')),raw:await digest(raw)}
    await writeFile(join(dir,'complete.json'),describe(end),{flag:'wx'})
    console.log('Raw distance probes saved in',dir)
  }finally{await runtime.lib.close?.()}
}
await main()
