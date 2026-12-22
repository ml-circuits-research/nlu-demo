// Only unscored, explicitly declared fixture preparation is allowed in this module.
// Actual candidate turns use model.run. No expected final effect is loaded here.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {sha,digest} from '../clutter-meta.mjs'
import {sentences} from '../../../../../../wireVM-webmeet/models/common/training/translate.mjs'
import {start,initial} from '../../../../../../wireVM-webmeet/wireVMTools/diagram/scene.mjs'
import {activeMemory,openState} from '../../../../../../wireVM-webmeet/wireVMTools/common/state.mjs'
import {request} from '../../../../../../wireVM-webmeet/wireVMTools/common/inference.mjs'

export const results=new URL('../../../results/context/references31/',import.meta.url)
export const cases=new URL('../../../cases/context/references31/',import.meta.url)
const bytes=await readFile(new URL('pairs.jsonl',cases))
export const pairHash=sha(bytes)
assert.equal(pairHash,'90b3a00e8a2609d65b99d43d9397167cef998d3365595cf28550f0a0fccb5b36')
export const pairs=bytes.toString().trimEnd().split('\n').map(JSON.parse)
assert.equal(pairs.length,48)
assert.equal(new Set(pairs.map(p=>p.id)).size,pairs.length)
export const fileHash=sha(await readFile(import.meta.filename))

export function board(c) {
  const {layout,...scene}=initial(c.labels.map(label=>[label,'grey']))
  return scene
}

// A read-only round trip through the SOP codec reorders node object fields.
const sorted=x=>Array.isArray(x)?x.map(sorted):x&&typeof x==='object'?
  Object.fromEntries(Object.keys(x).sort().map(k=>[k,sorted(x[k])])):x

export function snapshot(runtime,session) {
  const current=openState(runtime.host,session)
  return {
    scene:digest(sorted(session.scene)),focus:session.focus,pending:session.pending,index:session.index,
    profile:digest(session.interviewView??runtime.interview.snapshot()),
    memory:digest(activeMemory({current})),
    state:digest([...current]),
    transcript:digest(session.transcript??[])
  }
}

export function prelude(c,b) {
  const rows=[c.branches[b]]
  if(c.detour)rows.push({request:c.detour,setup:'count'})
  return rows
}

export async function prepare(runtime,c,b,syntax) {
  const scene=board(c)
  let session=start(scene)
  const prior=[]
  for(const row of prelude(c,b)){
    const {request:text,setup,object}=row
    assert(['inspect','select','count'].includes(setup))
    const call=setup==='count'?
      {type:'tool.draw-count',args:{kind:'p.node'}}:
      {type:'tool.draw-'+setup,args:{target:scene.objects.find(o=>o.label===object).id}}
    const input=sentences(syntax(text))
    const tx=request(runtime,session,input)
    await tx.step(call)
    const result=await runtime.remember({...tx.finish(),observations:tx.observations,calls:[call]})
    const initialState=snapshot(runtime,session)
    const state=snapshot(runtime,result.session)
    assert.deepEqual(result.session.scene,session.scene)
    assert.equal(state.scene,initialState.scene)
    assert.equal(state.memory,initialState.memory)
    assert.equal(state.profile,initialState.profile)
    assert.equal(state.focus,setup==='select'?call.args.target:'')
    assert.equal(state.index,initialState.index+2)
    assert.equal(state.pending,null)
    assert(result.response)
    assert.equal(result.response,result.presentation.text)
    prior.push({request:text,call,reply:result.response,reading:result.replySyntax,state})
    session=result.session
  }
  return {session,prior}
}

export function fingerprint(runtime,session,input) {
  // Hash the actual pre-decision encoding, before the network sees a tool choice.
  const tx=request(runtime,session,input)
  const {worldCount,handles,types,features,currentValues,context}=tx.enc
  return {world:digest(tx.stateWires),reading:digest(tx.inputWires),
    worldPrefix:digest(features.slice(0,worldCount)),context,
    encoding:digest({worldCount,handles,types,features,currentValues})}
}
export function checkPair(c,condition,branches){
  const [a,b]=branches
  assert.equal(a.reading,b.reading)
  const unchanged=c.family!=='selection'
  assert.equal(a.world===b.world,unchanged)
  assert.equal(a.worldPrefix===b.worldPrefix,unchanged)
  const equal=a.encoding===b.encoding
  const requiredEqual=unchanged&&(condition==='input1'||condition==='input5'&&c.family==='answer')
  if(requiredEqual)assert(equal)
  return {equal,requiredEqual,collapsed:equal&&!requiredEqual}
}
