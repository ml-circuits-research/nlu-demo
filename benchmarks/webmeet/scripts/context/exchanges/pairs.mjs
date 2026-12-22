import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
import {open,readFile,mkdir} from 'node:fs/promises'
import {sha,digest} from '../clutter-meta.mjs'
import {loadCandidate} from '../../../../../../wireVM-webmeet/tools/simulation/load.mjs'
import {sentences} from '../../../../../../wireVM-webmeet/models/common/training/translate.mjs'
import {parseProgram} from '../../../../../../wireVM-webmeet/wireVMTools/common/vm.mjs'
import {restore} from '../../../../../../wireVM-webmeet/wireVMTools/common/state.mjs'

const root=new URL('../../../../../../wireVM-webmeet/',import.meta.url)
const history=new URL('history/experiments/compare/',root)
const bindings=new Map(Object.entries({
  '../../browser/editor-vm.mjs':'wireVMTools/common/vm.mjs',
  '../../browser/editor-dialogue.mjs':'wireVMTools/profiling/facts.mjs',
  '../../browser/editor-wires.mjs':'wireVMTools/common/wires.mjs',
  '../../browser/editor-state.mjs':'wireVMTools/common/state.mjs',
  '../../browser/editor-scene.mjs':'wireVMTools/diagram/scene.mjs',
  '../schema_tools/load.mjs':'models/common/training/translate.mjs',
  './inference.mjs':new URL('../../continuity/bridge.mjs',import.meta.url).href
}))
const hooks=registerHooks({resolve(spec,ctx,next){
  return ctx.parentURL?.startsWith(history.href)&&bindings.has(spec)?
    next(new URL(bindings.get(spec),root).href,ctx):next(spec,ctx)
}})
const {reference,success,effect}=await import(new URL('scoring.mjs',history))
hooks.deregister()
const [mode,condition]=process.argv.slice(2)
assert(['input1','input4','input5'].includes(condition))
const name=mode+'-'+condition+'-'+(mode==='toolVSS'?'sum':'copied')
const archive=new URL('runs/exchanges-v1/'+name+'.zip',root)
const data=await readFile(new URL('../../../cases/context/exchanges/drawing-pairs.jsonl',import.meta.url))
const cases=sha(data)
assert.equal(cases,'bf90388fb8c8fe133350ca03d1083ad87ea881b729a22cf3a30c20e191a49d72')
const script=sha(await readFile(import.meta.filename))
const weights=sha(await readFile(archive))
const {runtime,model}=await loadCandidate(mode,archive)
const control={host:runtime.host,parse:runtime.parse,tools:runtime.host.tools}
const empty=digest(runtime.interview.snapshot())
const output=new URL('../../../results/context/exchanges/pairs/',import.meta.url)
await mkdir(output,{recursive:true})
const f=await open(new URL(name+'.jsonl',output),'wx')
try{
  for(const c of data.toString().trimEnd().split('\n').map(JSON.parse)){
    let state=restore(runtime.host,c.turns[0].initial_world)
    let gold=restore(runtime.host,c.turns[0].initial_world)
    const turns=[]
    for(const t of c.turns){
      const syntax=sentences(t.syntax)
      const actual=await model.run(runtime,state,syntax)
      const expected=await reference(control,gold,syntax,undefined,parseProgram(t.calls))
      const profileChanged=empty!==digest(actual.session.interviewView??runtime.interview.snapshot())
      const ok=actual.decisions>0&&!profileChanged&&success(gold,expected,actual)
      turns.push({text:t.text,expectedCalls:expected.actions,calls:actual.calls,ok,profileChanged,
        error:actual.error??null,decisions:actual.decisions,response:actual.response,
        actualEffect:effect(actual.session),expectedEffect:effect(expected.session)})
      if(actual.error)assert.equal(actual.session,state)
      state=actual.session
      gold=expected.session
    }
    await f.writeFile(JSON.stringify({first:c.first,mode,condition,weights,cases,script,turns})+'\n')
  }
  assert.equal(sha(await readFile(archive)),weights)
}finally{await f.close();await runtime.lib.close()}
