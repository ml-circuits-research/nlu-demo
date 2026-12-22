// Reader and session checks only. The recorder never loads the expected calls.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFile} from 'node:fs/promises'
import {restore,openState,activeMemory} from '../../../../../../wireVM-webmeet/wireVMTools/common/state.mjs'
import {initial,start} from '../../../../../../wireVM-webmeet/wireVMTools/diagram/scene.mjs'
import {request} from '../../../../../../wireVM-webmeet/wireVMTools/common/inference.mjs'

export const cases=new URL('../../../cases/context/stories35/',import.meta.url)
export const results=new URL('../../../results/context/stories35/',import.meta.url)
export const sha=x=>createHash('sha256').update(x).digest('hex')
export const digest=x=>sha(JSON.stringify(x))
export const lines=buf=>buf.toString().trimEnd().split('\n').map(JSON.parse)
export const fresh=()=>start(initial([]))

const text=await readFile(new URL('messages.jsonl',cases))
export const messageHash=sha(text)
assert.equal(messageHash,'c4d62ee7fb017213d8d045f14d6ea3efe2280b2e7fdfd4b1d97051e1af87f4d9')
export const messages=lines(text)
assert.equal(messages.length,14)
assert.equal(new Set(messages.map(m=>m.id)).size,messages.length)
const turns=messages.flatMap(m=>m.turns)
assert.equal(new Set(turns.map(t=>t.id)).size,84)
assert.equal(new Set(turns.map(t=>t.say)).size,84)

export function snapshot(runtime,session){
  const current=openState(runtime.host,session)
  return {scene:session.scene,focus:session.focus,pending:session.pending,index:session.index,
    profile:digest(session.interviewView??runtime.interview.snapshot()),
    memory:digest(activeMemory({current})),state:digest([...current]),
    history:digest(session.transcript??[]),undo:session.back.length,redo:session.forward.length}
}

export function fingerprint(runtime,session,input){
  const {enc,stateWires,inputWires}=request(runtime,session,input)
  const {handles,types,features,worldCount,context,currentValues}=enc
  return {world:digest(stateWires),reading:digest(inputWires),context,
    positions:features.length,projection:digest({handles,types,features,worldCount,currentValues})}
}

export function thaw(runtime,prefix){
  const session=restore(runtime.host,prefix.sop)
  if(prefix.transcript){
    session.transcript=prefix.transcript
    session.interviewHistory=prefix.history
  }
  return session
}
