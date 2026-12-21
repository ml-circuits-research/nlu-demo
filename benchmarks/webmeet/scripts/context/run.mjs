// Visible development cases only. Submit this program through pworker.
//   node run.mjs --preflight
//   node run.mjs MODE MAXPOSITIONS OUTPUT_FILE [candidate.zip]
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {open,readFile} from 'node:fs/promises'
import {openModel,manifest,asset} from '../../../../../wireVM-webmeet/models/common/release.mjs'
import {openStrategy} from '../../../../../wireVM-webmeet/models/index.mjs'
import {sentences} from '../../../../../wireVM-webmeet/models/common/training/translate.mjs'
import {start} from '../../../../../wireVM-webmeet/wireVMTools/diagram/scene.mjs'
import {request} from '../../../../../wireVM-webmeet/wireVMTools/common/inference.mjs'
import build from '../../../../docs/build/manifest.mjs'
import {board,levels,checkGrid,grade} from './boards.mjs'

const sha=bytes=>createHash('sha256').update(bytes).digest('hex')
const ms=start=>Math.round((performance.now()-start)*1000)/1000
const source=await readFile(new URL('../../cases/context/paired.jsonl',import.meta.url))
const casesSha256=sha(source)
const cases=source.toString('utf8').trim().split('\n').map(JSON.parse)
assert.equal(cases.length,32)
assert.equal(new Set(cases.map(c=>c.id)).size,cases.length)
const modes=['toolVSS','wireVSS']
const [mode,budget,file,candidate]=process.argv.slice(2)

async function runtimeFor(mode,positions){
  const {runtime}=await openModel(mode,{weights:false})
  const {host,lib:{config}}=runtime
  assert.equal(config.ops.length,67)
  assert.equal(config.dataset,manifest.active[mode].dataset)
  // Leave room for the public catalog and all four boards, even for a short
  // policy. The policy itself must report any overflow at decision time.
  const workingWires=8192
  for(const menu of [host,config])Object.assign(menu,{positions,workingWires,limit:12})
  return runtime
}

// Use the editor encoder with no syntax. This measures fixed board overhead,
// not rVSS input, execution results or policy decisions.
async function preflight(){
  for(const mode of modes){
    const runtime=await runtimeFor(mode,4096)
    try{
      for(const [level,extra] of levels){
        const sizes=new Map()
        for(const c of cases){
          const {scene,placement}=board(c,extra)
          checkGrid(runtime.host,scene)
          // All cases of this size have the same number of unconnected nodes.
          // Check the real encoding once per size and block placement.
          if(!sizes.has(placement)){
            const n=request(runtime,start(scene),[]).enc.features.length
            sizes.set(placement,n)
          }
        }
        assert.equal(sizes.size,3)
        console.log(JSON.stringify({preflight:true,casesSha256,mode,level,nodes:extra+4,
          emptyReadingPositions:Object.fromEntries(sizes),workingWires:runtime.host.workingWires,
          callsAllowed:runtime.host.limit,readerInvoked:false,policyInvoked:false}))
      }
    }finally{await runtime.lib.close()}
  }
}

async function readCases(){
  const site=new URL('../../../../docs/build/nlu/',import.meta.url)
  const bytes=await readFile(new URL('rvss.zip',site))
  const readerSha256=sha(bytes)
  assert.equal(readerSha256,build.files['nlu/rvss.zip'].sha256)
  const originalFetch=globalThis.fetch
  globalThis.fetch=async url=>{
    const path=new URL(url)
    assert(path.href.startsWith(site.href))
    return new Response(await readFile(path))
  }
  const readings=new Map()
  try{
    const {createReader,rvss}=await import(new URL('soplang-nlu.mjs',site))
    const engine=await createReader({strategy:rvss,readings:1,modelUrl:Uint8Array.from(bytes).buffer})
    try{
      for(const {say,id} of cases){
        const t=performance.now()
        try{
          const result=await engine.propose(say)
          const syntax=result.candidates[0]?.sop
          if(!syntax)throw Error(result.error||'No rVSS reading')
          readings.set(id,{syntax,reading:sentences(syntax),readerMs:ms(t)})
        }catch(e){readings.set(id,{readerError:e.message,readerMs:ms(t)})}
      }
    }finally{await engine.close()}
  }finally{globalThis.fetch=originalFetch}
  return {readings,readerSha256}
}

async function trial(runtime,model,c,level,extra,input){
  const began=performance.now()
  const {reading,...reader}=input
  const {scene,offset,placement}=board(c,extra)
  const row={id:c.id,group:c.group,level,extra,placement,offset,nodes:scene.objects.length,
    initialSceneSha256:sha(JSON.stringify(scene)),labels:c.labels,say:c.say,...reader,
    expected:c.expected,initialPositions:null,maxPositions:null,decisions:0,modelInvoked:false,
    calls:[],delta:null,error:null,capacity:false,pass:false}
  if(!reading)return {...row,error:reader.readerError,stage:'reader',elapsedMs:ms(began)}
  let stage='request'
  try{
    const tx=request(runtime,start(scene),reading)
    row.initialPositions=tx.enc.features.length
    row.maxPositions=row.initialPositions
    row.requestMs=ms(began)
    const limit=runtime.lib.config.positions
    if(row.initialPositions>limit){
      return {...row,stage:'capacity',capacity:true,elapsedMs:ms(began),
        error:'Initial input needs '+row.initialPositions+' positions. Model limit '+limit+'.'}
    }
    stage='predict'
    const t=performance.now()
    const actual=await tx.predict(model)
    row.predictMs=ms(t)
    // The editor only appends wire features. This includes the last decision,
    // even when a post-call position overflow causes a transaction rollback.
    row.maxPositions=tx.enc.features.length
    row.decisions=actual.decisions
    row.calls=actual.calls
    row.modelInvoked=actual.decisions>0
    row.error=actual.error??null
    row.capacity=row.maxPositions>limit
    row.response=actual.response
    stage='grade'
    const {delta,matches}=grade(runtime.host,scene,actual.session.scene,c.expected)
    row.delta=delta
    row.pass=!row.error&&matches
    row.stage=row.capacity?'capacity':row.error?'predict':row.pass?'pass':'mismatch'
  }catch(e){
    if(stage==='grade')throw e
    row.error=e.message
    row.stage=stage
  }
  return {...row,elapsedMs:ms(began)}
}

async function evaluate(){
  const positions=Number(budget)
  assert(modes.includes(mode)&&Number.isSafeInteger(positions)&&positions>0&&file&&process.argv.length<=6,
    'Use MODE MAXPOSITIONS OUTPUT_FILE [candidate.zip] or --preflight')
  const item=manifest.active[mode]
  const archive=candidate?await readFile(candidate):null
  const weightsSha256=archive?sha(archive):manifest.files[item.name+'.zip']
  const load=name=>archive&&name===item.name+'.zip'?Uint8Array.from(archive).buffer:asset(name)
  const output=await open(file,'wx')
  try{
    const {readings,readerSha256}=await readCases()
    const runtime=await runtimeFor(mode,positions)
    // openStrategy verifies dataset, model kind, action dimensions and the
    // wireVSS position table. It closes the runtime on a loading failure.
    const {model}=await openStrategy(mode,{item,runtime,load})
    const run={mode,positions,limit:runtime.host.limit,workingWires:runtime.host.workingWires,
      dataset:item.dataset,weightsSha256,archive:candidate??item.name+'.zip',
      casesSha256,reader:'rvss',readerSha256}
    try{
      // Finish the smaller boards first. Stream every verdict immediately.
      for(const [level,extra] of levels){
        let passed=0,capacity=0
        const t=performance.now()
        for(const c of cases){
          const row=await trial(runtime,model,c,level,extra,readings.get(c.id))
          await output.writeFile(JSON.stringify({...run,...row})+'\n')
          passed+=Number(row.pass)
          capacity+=Number(row.capacity)
        }
        console.log(JSON.stringify({mode,positions,level,passed,capacity,count:cases.length,elapsedMs:ms(t)}))
      }
    }finally{await runtime.lib.close()}
  }finally{await output.close()}
}

if(mode==='--preflight')await preflight()
else await evaluate()
