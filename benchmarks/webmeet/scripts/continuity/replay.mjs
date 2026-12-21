// Use the unmodified 18 December grader, with imports bound to the active executor.
import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
import {createInterface} from 'node:readline'
import {createHash} from 'node:crypto'
import {unpack} from '../../../../../wireVM-webmeet/models/common/archive.mjs'
import {openModel,manifest,asset} from '../../../../../wireVM-webmeet/models/common/release.mjs'
import {sentences} from '../../../../../wireVM-webmeet/models/common/training/translate.mjs'
import {parseProgram} from '../../../../../wireVM-webmeet/wireVMTools/common/vm.mjs'
import {restore} from '../../../../../wireVM-webmeet/wireVMTools/common/state.mjs'
import {initial,start} from '../../../../../wireVM-webmeet/wireVMTools/diagram/scene.mjs'
import {registry} from '../../../../../wireVM-webmeet/wireVMTools/common/registry.mjs'
import diagram from '../../../../../wireVM-webmeet/wireVMTools/diagram/index.mjs'
import profiling from '../../../../../wireVM-webmeet/wireVMTools/profiling/index.mjs'
import knowledge from '../../../../../wireVM-webmeet/wireVMTools/knowledge/index.mjs'
import misc from '../../../../../wireVM-webmeet/wireVMTools/misc/index.mjs'

const root=new URL('../../../../../wireVM-webmeet/',import.meta.url)
const history=new URL('history/experiments/compare/',root)
const bindings=new Map(Object.entries({
  '../../browser/editor-vm.mjs':'wireVMTools/common/vm.mjs',
  '../../browser/editor-dialogue.mjs':'wireVMTools/profiling/facts.mjs',
  '../../browser/editor-wires.mjs':'wireVMTools/common/wires.mjs',
  '../../browser/editor-state.mjs':'wireVMTools/common/state.mjs',
  '../../browser/editor-scene.mjs':'wireVMTools/diagram/scene.mjs',
  '../schema_tools/load.mjs':'models/common/training/translate.mjs',
  './inference.mjs':new URL('./bridge.mjs',import.meta.url).href
}))
const hooks=registerHooks({resolve(spec,ctx,next){
  return ctx.parentURL?.startsWith(history.href)&&bindings.has(spec)?
    next(new URL(bindings.get(spec),root).href,ctx):next(spec,ctx)
}})
const {success,reference,effect,paired}=await import(new URL('scoring.mjs',history))
hooks.deregister()
const mode=process.argv[2]
const pinned={
  toolVSS:'e62cf14521a42a2c04ff9a06da50b2d03d40441b13faa0ba2722d1963a1c3604',
  wireVSS:'061e149f3e238c63adaef2d977ab13ce08687f626fe65e91fbd8475ac71b06ce'
}
assert.ok(Object.hasOwn(pinned,mode))
assert.equal(manifest.files[manifest.active[mode].name+'.zip'],pinned[mode])
const tools=registry([diagram,profiling,knowledge,misc])
const {runtime,model}=await openModel(mode,{tools})
// Use the exact document schema in the archive, before renderer extensions.
const menu=(await unpack(await asset('runtime.zip'))).get('menu')
const frozen=JSON.parse(new TextDecoder().decode(menu),(_,v)=>v?.__map?new Map(v.__map):v?.__set?new Set(v.__set):v)
assert.equal(runtime.lib.config.ops.length,67)
assert.equal(runtime.lib.config.limit,12)
assert(frozen.host.sessionProfile)
runtime.host.sessionProfile=frozen.host.sessionProfile
const control={host:runtime.host,parse:runtime.parse,tools}
const digest=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex')
const begin=model.begin.bind(model)
let inputs=[]
model.begin=()=>{
  inputs=[]
  const choose=begin()
  return enc=>{
    inputs.push(digest([enc.features,enc.types,enc.handles]))
    return choose(enc)
  }
}
async function predict(...args){
  const result=await model.run(runtime,...args)
  return {...result,inputs}
}
function record(before,answer,result){
  const {calls,response,error,decisions}=result
  assert(decisions>0)
  return {calls,response,error,decisions,inputs:result.inputs,effect:result.session.world?digest(effect(result.session)):null,ok:success(before,answer,result)}
}
async function session(rows){
  if(rows.axis){
    const trace=[]
    model.record=({calls,error,response,decisions})=>trace.push({calls,error,response,decisions,inputs})
    const hits=await paired(runtime,model,rows)
    assert.equal(trace.length,12)
    return [{domain:'paired',model:manifest.active[mode].name,session:rows.key,side:rows.side,
      ok:hits.every(Boolean),turns:trace.map((v,i)=>({...v,text:rows.texts[i],ok:hits[i]}))}]
  }
  const sol=rows[0].module==='simulated'
  const external=Boolean(rows[0].module)
  let gold=external?start(initial([])):restore(control.host,rows[0].initial_world)
  let state=gold
  const trace=[]
  for(const row of rows){
    const syntax=sentences(row.syntax)
    const own=await predict(state,syntax,row.text)
    const prepared=sol?await predict(gold,syntax,row.text):null
    const answer=await reference(external?runtime:control,gold,syntax,row.text,parseProgram(row.calls))
    if(external)assert.equal(answer.response,row.expected)
    const domain=sol?'sol':external?row.module:answer.actions[0].type.split('-')[0].slice(5)
    trace.push({model:manifest.active[mode].name,domain,source:row.source,session:row.session,
      turn:+row.turn,originalTurn:row.originalTurn,example:row.example,text:row.text,
      reference:digest(effect(answer.session)),...record(gold,answer,own),
      prepared:prepared?record(gold,answer,prepared):undefined})
    state=own.session
    gold=answer.session
  }
  return trace
}
try{
  for await(const line of createInterface({input:process.stdin})){
    const rows=JSON.parse(line)
    console.log(JSON.stringify(await session(rows)))
  }
}finally{await runtime.lib.close()}
