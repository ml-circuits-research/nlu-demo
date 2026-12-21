import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createSession} from '../docs/session.mjs'

for(const mode of ['toolVSS','wireVSS'])test(mode+' uses only local assets, remembers facts and keeps public answers separate',async t=>{
  const original=globalThis.fetch
  globalThis.fetch=async url=>{
    assert.equal(new URL(url).protocol,'file:')
    return new Response(await readFile(new URL(url)))
  }
  t.after(()=>{globalThis.fetch=original})
  const chat=await createSession('rvss','browser',undefined,mode)
  t.after(()=>chat.close())
  const facts=()=>chat.snapshot().modules.profiling
  await chat.respond('My name is Alex.')
  assert.deepEqual(facts().map(x=>x.value),['Alex'])
  assert.equal((await chat.respond('Connect Client to API.')).status,'changed')
  assert.equal((await chat.respond('What is my name?')).text,'Alex.')
  const saved=chat.saveWorld()
  chat.reset()
  assert.deepEqual(facts(),[])
  chat.loadWorld(saved)
  assert.equal(facts()[0].value,'Alex')
  const answer=await chat.respond('How many legs does a hen have?')
  assert.match(answer.program,/tool\.knowledge-get/)
  assert.match(answer.text,/\b2\b/)
  assert.ok(answer.decisions>0)
  assert.ok(answer.sources.some(s=>s.includes("hand-core")))
  assert.deepEqual(facts().map(x=>x.value),['Alex'])
  const message=await chat.respond('Hello!')
  assert.equal(message.decision,mode)
  assert.ok(message.decisions>0)
})
