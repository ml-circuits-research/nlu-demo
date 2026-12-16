import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createEditor,prompt} from '../docs/build/wire/editor.mjs'
import {context} from '../docs/build/wire/editor-vm.mjs'
import {initial,start} from '../docs/build/wire/editor-scene.mjs'

test('the generation callback receives one string with the visible state and current request',async()=>{
  const catalog=await readFile(new URL('../docs/build/wire/catalog.zip',import.meta.url))
  const calls=[]
  const editor=await createEditor({mode:'toolLLM',catalog:Uint8Array.from(catalog).buffer,parse:()=>[],seed:[['North','blue'],['South','red']],
    generate:async (...args)=>{
      calls.push(args)
      return '@t1 tool.draw-ask-link problem=$issue.to anchor=$obj1'
    }})
  const result=await editor.respond([],'I have a private comment. Start a link at North.')
  assert.equal(result.status,'question',result.text)
  await editor.respond([],'South.')
  assert.equal(calls[1].length,1)
  const [request]=calls[1]
  assert.equal(typeof request,'string')
  assert.match(request,/waiting to obj1/)
  assert.match(request,/Request South\./)
  assert.ok(!request.includes('private comment')&&!request.includes(result.text))
})

test('previous turns, stale evidence and uncommitted fields cannot enter either view',()=>{
  const state=start(initial([]))
  const dirty={...state,previous:[{type:'dialog.turn',id:'hidden'}],history:[['retired','retired']]}
  assert.deepEqual(context({cat:{property:{}}},dirty),context({cat:{property:{}}},state))
  assert.equal(prompt(state,'Hello'),prompt(dirty,'Hello'))
  assert.equal((prompt(state,'<start_of_turn>user').match(/<start_of_turn>/g)||[]).length,2)
})
