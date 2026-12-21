// Visible development diagnostic. Register first, then submit the run through pworker.
// Only the order of four adjacent handle/view pairs in the encoder changes.
import assert from 'node:assert/strict'
import {isDeepStrictEqual as equal} from 'node:util'
import {createHash} from 'node:crypto'
import {readFile,writeFile,mkdir,open} from 'node:fs/promises'
import {openModel,manifest,asset} from '../../../../../wireVM-webmeet/models/common/release.mjs'
import {openStrategy} from '../../../../../wireVM-webmeet/models/index.mjs'
import {sentences} from '../../../../../wireVM-webmeet/models/common/training/translate.mjs'
import {start} from '../../../../../wireVM-webmeet/wireVMTools/diagram/scene.mjs'
import {request} from '../../../../../wireVM-webmeet/wireVMTools/common/inference.mjs'
import {encodeInputs} from '../../../../../wireVM-webmeet/wireVMTools/profiling/frames.mjs'
import {get} from '../../../../../wireVM-webmeet/wireVMTools/common/wires.mjs'
import build from '../../../../docs/build/manifest.mjs'
import {board,grade} from './boards.mjs'

const sha=x=>createHash('sha256').update(x).digest('hex')
const digest=x=>sha(JSON.stringify(x))
const source=await readFile(new URL('../../cases/context/paired.jsonl',import.meta.url))
const cases=source.toString('utf8').trim().split('\n').map(JSON.parse)
assert.equal(sha(source),'4f9105a77bef38cef8deccaa5e941043ca6b1acdf0d465ff479f978e8e64a219')
assert.equal(new Set(cases.map(c=>c.id)).size,32)
assert.equal(cases.length,32)
const directory=new URL('../../results/context/order/',import.meta.url)
const output=name=>new URL(name,directory)
const fit=await readFile(new URL('../../../../../wireVM-webmeet/runs/context-window-1/wire-4096-fit.zip',import.meta.url))
assert.equal(sha(fit),'6d46d1e0fef59d32b7941e9861cccb937c43bad7d6e37eb2f774c593b19b4a95')
const site=new URL('../../../../docs/build/nlu/',import.meta.url)
const reader=await readFile(new URL('rvss.zip',site))
assert.equal(sha(reader),build.files['nlu/rvss.zip'].sha256)
const orders={original:[0,1,2,3],reverse:[3,2,1,0],rotate:[1,2,3,0]}
const pairs=[['original','reverse'],['original','rotate'],['reverse','rotate']]
const policies=[['toolVSS',256],['wireVSS',256],['wireVSS',4096]].map(([mode,positions])=>{
  const fitted=positions===4096
  const item=manifest.active[mode]
  const archive=fitted?'wire-4096-fit.zip':item.name+'.zip'
  return {mode,positions,archive,weightsSha256:fitted?sha(fit):manifest.files[archive],dataset:item.dataset}
})
const protocol={
  purpose:'Visible development. Measure first-turn sensitivity to the order of object wires.',
  casesSha256:sha(source),cases:cases.length,level:'short',nodes:4,operations:66,limit:12,workingWires:8192,
  reader:'rvss',readerSha256:sha(reader),readerVersion:build.versions.rvss,readingsPerPrompt:1,
  orders,pairs,policies,orderSha256:sha(await readFile(new URL(import.meta.url))),
  boardsSha256:sha(await readFile(new URL('./boards.mjs',import.meta.url))),
  change:'Permute only four node handle and view pairs before encoding. Fixed revision, other wires, session and reading.',
  measures:'Exact final scene edit, identical calls with arguments, identical scene delta, paired losses and gains. Include rejections as failures.'
}

async function readings(){
  const originalFetch=globalThis.fetch
  globalThis.fetch=async url=>{
    const path=new URL(url)
    assert(path.href.startsWith(site.href))
    return new Response(await readFile(path))
  }
  const map=new Map()
  try{
    const {createReader,rvss}=await import(new URL('soplang-nlu.mjs',site))
    const engine=await createReader({strategy:rvss,readings:1,modelUrl:Uint8Array.from(reader).buffer})
    try{
      for(const {id,say} of cases){
        const response=await engine.propose(say)
        const syntax=response.candidates[0]?.sop
        assert(syntax,response.error??'Missing rVSS reading for '+id)
        map.set(id,{syntax,reading:sentences(syntax)})
      }
    }finally{await engine.close()}
  }finally{globalThis.fetch=originalFetch}
  return map
}

function permute(state,order){
  assert.equal(state[0].type,'draw.revision')
  assert.equal(state[0].id,'rev')
  const blocks=[]
  for(let i=1;i<=8;i+=2){
    const handle=state[i],view=state[i+1]
    assert.equal(handle.type,'draw.node')
    assert.equal(view.type,'draw.view')
    assert.equal(get(view,'object'),handle.id)
    assert.equal(get(view,'revision'),'rev')
    blocks.push([handle,view])
  }
  const shuffled=[state[0],...order.flatMap(i=>blocks[i]),...state.slice(9)]
  const byID=new Map(state.map(w=>[w.id,w]))
  assert.equal(byID.size,state.length)
  assert.equal(shuffled.length,state.length)
  for(const [i,w] of shuffled.entries()){
    assert.equal(byID.get(w.id),w)
    byID.delete(w.id)
    if(i===0||i>8)assert.equal(w,state[i])
  }
  assert.equal(byID.size,0)
  return shuffled
}

async function predict(runtime,model,scene,reading,order){
  const t=performance.now()
  let audit
  const projection={encode(tx){
    const state=permute(tx.state,order)
    const enc=encodeInputs(runtime.lib,{...tx,state})
    audit={
      unmodifiedSha256:digest([tx.state,tx.inputs,tx.markers]),
      stateIDs:state.map(w=>w.id),
      encodingSha256:digest([enc.features,enc.handles,enc.types]),
      initialPositions:enc.features.length
    }
    return enc
  }}
  const session=start(scene)
  const before=digest(session)
  const tx=request({...runtime,projection},session,reading)
  if(order===orders.original){
    const standard=request(runtime,start(scene),reading).enc
    for(const k of ['handles','types','features'])assert.deepEqual(tx.enc[k],standard[k])
  }
  const result=await tx.predict(model)
  assert.equal(digest(session),before)
  assert(result.decisions>0&&audit.initialPositions<=runtime.lib.config.positions)
  const raw={...audit,maxPositions:tx.enc.features.length,modelInvoked:true,decisions:result.decisions,
    calls:result.calls,error:result.error??null,response:result.response,elapsedMs:Math.round(performance.now()-t)}
  return {raw,after:result.session.scene}
}

function comparison(a,b){
  return {sameCalls:equal(a.calls,b.calls),sameDelta:equal(a.delta,b.delta),
    loss:a.pass&&!b.pass,gain:!a.pass&&b.pass}
}

async function runPolicy(policy,inputs,out){
  const {mode,positions}=policy
  const {runtime}=await openModel(mode,{weights:false})
  const item=manifest.active[mode]
  assert.equal(runtime.lib.config.ops.length,67)
  assert.equal(runtime.lib.config.dataset,policy.dataset)
  for(const menu of [runtime.host,runtime.lib.config]){
    Object.assign(menu,{positions,limit:protocol.limit,workingWires:protocol.workingWires})
  }
  const load=name=>positions===4096&&name===item.name+'.zip'?Uint8Array.from(fit).buffer:asset(name)
  const {model}=await openStrategy(mode,{item,runtime,load})
  try{
    for(const c of cases){
      const {scene}=board(c,0)
      const {reading,syntax}=inputs.get(c.id)
      const trials={}
      for(const [name,order] of Object.entries(orders)){
        const {raw,after}=await predict(runtime,model,scene,reading,order)
        const {delta,matches}=grade(runtime.host,scene,after,c.expected)
        trials[name]={...raw,delta,pass:!raw.error&&matches}
      }
      assert.equal(new Set(Object.values(trials).map(t=>t.unmodifiedSha256)).size,1)
      assert.equal(new Set(Object.values(trials).map(t=>t.initialPositions)).size,1)
      assert.equal(new Set(Object.values(trials).map(t=>t.encodingSha256)).size,3)
      const paired=Object.fromEntries(pairs.map(([a,b])=>[a+'-'+b,comparison(trials[a],trials[b])]))
      const row={...policy,registrationSha256:digest(protocol),id:c.id,group:c.group,say:c.say,
        labels:c.labels,expected:c.expected,syntax,sceneSha256:digest(scene),trials,paired}
      await out.writeFile(JSON.stringify(row)+'\n')
    }
    console.log(mode,positions,cases.length,'paired cases')
  }finally{await runtime.lib.close()}
}

async function summarize(){
  const rows=(await readFile(output('trials.jsonl'),'utf8')).trim().split('\n').map(JSON.parse)
  assert.equal(rows.length,policies.length*cases.length)
  const totals=[]
  for(const policy of policies){
    const panel=rows.filter(r=>r.weightsSha256===policy.weightsSha256)
    assert.deepEqual(panel.map(r=>r.id),cases.map(c=>c.id))
    for(const [from,to] of pairs){
      const trial=which=>panel.map(r=>r.trials[which])
      const result=panel.map(r=>r.paired[from+'-'+to])
      const count=flag=>result.filter(r=>r[flag]).length
      const correct=which=>trial(which).filter(t=>t.pass).length
      const row={...policy,from,to,n:panel.length,fromCorrect:correct(from),toCorrect:correct(to),
        fromErrors:trial(from).filter(t=>t.error).length,toErrors:trial(to).filter(t=>t.error).length,
        sameCalls:count('sameCalls'),sameDelta:count('sameDelta'),losses:count('loss'),gains:count('gain')}
      assert.equal(row.toCorrect-row.fromCorrect,row.gains-row.losses)
      totals.push(row)
      console.log(JSON.stringify(row))
    }
  }
  await writeFile(output('summary.jsonl'),totals.map(r=>JSON.stringify(r)).join('\n')+'\n',{flag:'wx'})
}

if(process.argv[2]==='--register'){
  await mkdir(directory,{recursive:true})
  await writeFile(output('registration.json'),JSON.stringify(protocol,null,2)+'\n',{flag:'wx'})
  console.log('Registered',digest(protocol))
}else{
  assert.equal(process.argv.length,2)
  assert.deepEqual(JSON.parse(await readFile(output('registration.json'),'utf8')),JSON.parse(JSON.stringify(protocol)))
  const out=await open(output('trials.jsonl'),'wx')
  try{
    const inputs=await readings()
    for(const policy of policies)await runPolicy(policy,inputs,out)
  }finally{await out.close()}
  await summarize()
}
