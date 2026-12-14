import {readFile} from 'node:fs/promises'
import {createSession} from '../docs/session.mjs'
import assert from 'node:assert/strict'
import {performance} from 'node:perf_hooks'
const loaded=[]
globalThis.fetch=async input=>{
  const u=new URL(input)
  assert.equal(u.protocol,'file:')
  loaded.push(u.pathname.split('/').at(-1))
  return new Response(await readFile(u))
}
for(const mode of ['wireVSS','searchVSS']) for(const reader of ['rvss','brainvss']) {
  loaded.length=0
  const first=performance.now()
  const bot=await createSession(reader,'browser',undefined,mode)
  assert.equal(loaded.includes('search-e17.bin.gz'),mode==='searchVSS')
  console.log(reader,Math.round(performance.now()-first),loaded)
  assert.equal(loaded.filter(x=>x===reader+'.zip').length,1)
  assert.equal(loaded.some(x=>x===(reader==='rvss'?'brainvss':'rvss')+'.zip'),false)
  assert.equal(loaded.includes('spell-assets.zip'),false)
  for(const message of ['Good morning. Are you around?','I finally passed my driving test!','It took me three tries.']) {
    const reply=await bot.respond(message)
    console.log(message,reply.text,reply.readingMs,reply.generationMs)
    assert.ok(reply.input.length&&reply.output.length&&reply.text)
    assert.equal(reply.drift,0)
    assert.equal(reply.mode,mode)
    assert.equal(!!reply.search,mode==='searchVSS')
    if(reply.search)assert.ok(reply.search.options.length>=1&&reply.search.options.length<=4&&reply.valid.every(Boolean))
  }
  bot.reset()
  await bot.close()
}
