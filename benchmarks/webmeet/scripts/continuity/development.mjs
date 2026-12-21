// Score a supplied export against development sessions with the product's modules.
import assert from 'node:assert/strict'
import {createInterface} from 'node:readline'
import {readFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {registerHooks} from 'node:module'
import {asset,openModel,manifest} from '../../../../../wireVM-webmeet/models/common/release.mjs'
import {openStrategy} from '../../../../../wireVM-webmeet/models/index.mjs'
import {parseProgram} from '../../../../../wireVM-webmeet/wireVMTools/common/vm.mjs'
import {support} from '../../../../../wireVM-webmeet/wireVMTools/index.mjs'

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
const {ordinary}=await import(new URL('scoring.mjs',history))
hooks.deregister()
const [, ,mode,path,digest]=process.argv
assert(['toolVSS','wireVSS'].includes(mode))
const archive=await readFile(path)
assert.equal(createHash('sha256').update(archive).digest('hex'),digest)
const item=manifest.active[mode]
const {runtime}=await openModel(mode,{weights:false,tools:support})
const load=name=>name===item.name+'.zip'?Uint8Array.from(archive).buffer:asset(name)
const {model}=await openStrategy(mode,{item,runtime,load})
try{
  for await(const line of createInterface({input:process.stdin})){
    const group=JSON.parse(line)
    assert(group.length&&group.every(r=>r.split==='dev'))
    const predictions=[]
    model.record=({calls,decisions,response,error})=>{
      assert(decisions>0)
      predictions.push({calls,decisions,response,error})
    }
    const grades=await ordinary(runtime,model,group)
    assert.equal(predictions.length,group.length)
    const rows=group.map((r,i)=>{
      const modules=new Set(parseProgram(r.calls).map(c=>support.owner(c.type)))
      assert(!modules.has(undefined))
      return {session:r.session,turn:+r.turn,source:r.source,example:r.example,
        module:modules.size===1?[...modules][0]:'mixed',...predictions[i],ok:grades[i]}
    })
    console.log(JSON.stringify(rows))
  }
}finally{await runtime.lib.close()}
