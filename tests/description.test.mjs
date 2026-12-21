import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createSession} from '../docs/session.mjs'

for(const mode of ['wireVSS','toolVSS'])test(mode+' sends free text and board instructions to the same learned policy',async t=>{
  const old=globalThis.fetch
  globalThis.fetch=async url=>new Response(await readFile(url))
  t.after(()=>{globalThis.fetch=old})
  const chat=await createSession('rvss','browser',undefined,mode)
  t.after(()=>chat.close())
  for(const message of ['Connect Client to API.', 'Make Client red.', 'Add a node named Database.',
    'Draw a flow from Start to Review to Finish.', 'Could you link the client with the API, please?',
    'Put a box for the database under the API and join them.', 'What is Paris?', 'I like working in pairs.']){
    chat.reset()
    const revision=chat.snapshot().revision
    const response=await chat.respond(message)
    assert.equal(response.decision,mode,message)
    assert.ok(response.decisions>0&&response.input[0].includes('syntax.'),message)
    assert.equal(response.command,undefined)
    assert.equal(response.status==='changed',response.board.revision!==revision,message)
  }
  chat.reset([])
  const r=await chat.respond('My name is Ada.',{kind:'node',label:'Injected',via:'direct'})
  assert.ok(r.decisions>0)
  assert.equal(r.status,'refused')
  assert.equal(chat.snapshot().objects.length,0)
})
