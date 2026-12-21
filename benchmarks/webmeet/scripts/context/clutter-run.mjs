// Run each shard through pworker. No live reader, retry or substitute policy.
import assert from 'node:assert/strict'
import {parseArgs} from 'node:util'
import {open,readFile,mkdir} from 'node:fs/promises'
import {dirname} from 'node:path'
import {board,grade} from './clutter.mjs'
import {sha,digest,ms,scriptHash,reader,fixtures,budget,key,pickCases,pickConditions,readCache} from './clutter-meta.mjs'
import {openModel,manifest,asset} from '../../../../../wireVM-webmeet/models/common/release.mjs'
import {openStrategy} from '../../../../../wireVM-webmeet/models/index.mjs'
import {unpack} from '../../../../../wireVM-webmeet/models/common/archive.mjs'
import {sentences} from '../../../../../wireVM-webmeet/models/common/training/translate.mjs'
import {start} from '../../../../../wireVM-webmeet/wireVMTools/diagram/scene.mjs'
import {request} from '../../../../../wireVM-webmeet/wireVMTools/common/inference.mjs'

const {values:flags}=parseArgs({options:{
  mode:{type:'string'},candidate:{type:'string'},cache:{type:'string'},'cache-sha256':{type:'string'},
  conditions:{type:'string'},shard:{type:'string',default:'0/1'},out:{type:'string'},job:{type:'string'},
  plan:{type:'boolean',default:false}
}})
const {mode,candidate,cache,shard,out}=flags
const selected=pickCases(shard),levels=pickConditions(flags.conditions)
const schedule={shard,cases:selected.length,conditions:levels.map(key),transactions:selected.length*levels.length,
  first:selected[0].id,last:selected.at(-1).id}
const provenance={...fixtures,...reader,...budget,runnerSha256:scriptHash('clutter-run.mjs'),
  helperSha256:scriptHash('clutter-meta.mjs'),node:process.version}
const capacityErrors=new Set(['Input exceeds working memory','Invalid wire identity or board too large',
  'Working memory exceeded','Operation limit exceeded','Unknown tool or too many calls'])

async function loadEditor(){
  assert(mode==='wireVSS'||mode==='toolVSS','Expected --mode wireVSS or toolVSS')
  assert(mode!=='wireVSS'||candidate,'wireVSS needs a 4096-position --candidate archive')
  const item=manifest.active[mode]
  const name=item.name+'.zip'
  const zip=candidate?Uint8Array.from(await readFile(candidate)).buffer:await asset(name)
  const weightsSha256=sha(new Uint8Array(zip))
  const info=(await unpack(zip)).get('manifest.json')
  assert.equal(info.mode,mode)
  assert.equal(info.dataset,item.dataset)
  assert.equal(info.variant,item.variant)
  assert(!info.interview&&!info.tensors['profile_words.weight'],'Only editor archives are eligible')
  assert.equal(info.tensors['op.weight'].shape[0],67)
  if(mode==='wireVSS')assert.equal(info.tensors['pos.weight'].shape[0],budget.positions)
  const {runtime}=await openModel(mode,{weights:false})
  try{
    const config=runtime.lib.config
    assert.equal(config.dataset,item.dataset)
    assert.equal(config.ops.length,67)
    assert(!config.ops.some(op=>op?.startsWith('tool.profile-')))
    for(const menu of [runtime.host,config])Object.assign(menu,budget)
  }catch(e){await runtime.lib.close();throw e}
  // openStrategy owns cleanup on load failure and performs the normal archive checks.
  const load=file=>file===name?zip:asset(file)
  const active=await openStrategy(mode,{item,runtime,load})
  return {...active,metadata:{mode,archive:candidate??name,weightsSha256,dataset:item.dataset,
    context:info.context??(mode==='wireVSS'?'copied':'sum'),editorOps:66,
    runtimeSha256:manifest.files['runtime.zip'],kernelSha256:manifest.files['kernels.wasm']}}
}

function capacity(row,kind,error){
  return {...row,capacity:true,stage:'capacity',capacityKind:kind,error}
}
async function trial({runtime,model},c,condition,input){
  const {id,group}=c
  const row={id,group,caseSha256:digest(c),condition:key(condition),...condition,
    syntaxSha256:input.syntaxSha256,readerMs:input.readerMs,readerError:input.readerError,
    worldPositionFloor:condition.objectWires+2,initialSceneSha256:null,worldCount:null,
    initialPositions:null,maxPositions:null,modelInvoked:false,decisions:0,calls:[],response:null,
    error:null,capacity:false,delta:null,pass:false,accepted:false,refusal:false,
    requestMs:null,predictMs:null,elapsedMs:null,gradeMs:null}
  if(input.readerError)return {...row,stage:'reader',error:input.readerError}
  // These untouched node-only fixtures require a revision, a history wire and
  // two wires per object before syntax. Don't build impossible 16k/64k states.
  if(row.worldPositionFloor>budget.positions)return capacity(row,'world-lower-bound',
    'The board alone requires at least '+row.worldPositionFloor+' positions.')
  const scene=board({id,labels:c.labels},condition)
  row.initialSceneSha256=digest(scene)
  const state=start(scene)
  let reading
  try{reading=sentences(input.syntax)}
  catch(e){return {...row,stage:'reader',error:e.message}}
  const began=performance.now()
  let ready,tx,actual
  try{
    tx=request(runtime,state,reading)
    ready=performance.now()
    row.requestMs=ms(ready-began)
    row.worldCount=tx.enc.worldCount
    row.initialPositions=row.maxPositions=tx.enc.features.length
    if(row.initialPositions>budget.positions){
      row.elapsedMs=row.requestMs
      return capacity(row,'initial','Initial request needs '+row.initialPositions+' positions.')
    }
    actual=await tx.predict(model)
    const end=performance.now()
    row.predictMs=ms(end-ready)
    row.elapsedMs=ms(end-began)
  }catch(e){
    const end=performance.now()
    row.elapsedMs=ms(end-began)
    if(tx){row.predictMs=ms(end-ready);row.maxPositions=tx.enc.features.length}
    else row.requestMs=row.elapsedMs
    if(capacityErrors.has(e.message))return capacity(row,'working-wires-or-calls',e.message)
    return {...row,stage:tx?'predict':'request',error:e.message||String(e)}
  }
  row.maxPositions=tx.enc.features.length
  row.calls=actual.calls
  row.decisions=actual.decisions
  row.modelInvoked=actual.decisions>0
  row.error=actual.error??null
  row.response=actual.response
  row.accepted=!actual.error
  const grading=performance.now()
  try{
    // Only the grader observes the expected outcomes.
    const {matches,delta}=grade(runtime.host,scene,actual.session.scene,c.expected)
    row.delta=delta
    row.gradeMs=ms(performance.now()-grading)
    if(row.maxPositions>budget.positions)
      return capacity(row,'decision-prefix',row.error??'Position cap exceeded after a call')
    if(capacityErrors.has(row.error))return capacity(row,'working-wires-or-calls',row.error)
    row.pass=row.modelInvoked&&row.accepted&&matches
    row.refusal=!!row.error
    row.stage=row.pass?'pass':row.refusal?'refusal':actual.session.pending?'clarification':'wrong-effect'
  }catch(e){
    row.gradeMs=ms(performance.now()-grading)
    row.stage='grade'
    row.gradeError=e.message||String(e)
    row.error??=row.gradeError
  }
  return row
}

async function run(){
  assert(cache&&out,'Supply --cache READER.jsonl and --out FILE.jsonl')
  const {rows,cacheSha256}=readCache(cache,flags['cache-sha256'])
  await mkdir(dirname(out),{recursive:true})
  const active=await loadEditor()
  try{
    const run={...provenance,...active.metadata,cacheSha256,shard,selection:schedule.conditions,
      job:flags.job??process.env.PWORKER_JOB_ID??null}
    const log=await open(out,'wx')
    try{
      console.log(JSON.stringify({out,...run,...schedule}))
      for(const condition of levels){
        const t=performance.now(),counts={}
        for(const c of selected){
          const row=await trial(active,c,condition,rows.get(c.id))
          counts[row.stage]=(counts[row.stage]??0)+1
          await log.writeFile(JSON.stringify({...run,...row})+'\n')
        }
        console.log(JSON.stringify({out,condition:key(condition),counts,milliseconds:ms(performance.now()-t)}))
      }
    }finally{await log.close()}
  }finally{await active.runtime.lib.close()}
}
if(flags.plan){
  const cacheSha256=cache?readCache(cache,flags['cache-sha256']).cacheSha256:null
  console.log(JSON.stringify({...schedule,...provenance,cacheSha256,ids:selected.map(c=>c.id)}))
}else await run()
