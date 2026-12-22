// Offline inspection of the exact shipped session and weights. A correct
// source value is a reader check only. Always expose the real policy response.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFile} from 'node:fs/promises'
import {createSession} from '../docs/session.mjs'
import release from '../docs/build/manifest.mjs'
const files=new Map()
globalThis.fetch=async path=>{
  const url=new URL(path)
  assert.equal(url.protocol,'file:')
  const bytes=await readFile(url)
  files.set(url.pathname.split('/').at(-1),createHash('sha256').update(bytes).digest('hex'))
  return new Response(bytes)
}
for(const reader of ['rvss','brainvss'])for(const mode of ['toolVSS','wireVSS']){
  files.clear()
  const bot=await createSession(reader,'browser',undefined,mode)
  try{
    const active=release.active[mode]
    assert.equal(files.get(active.name+'.zip'),active.sha256)
    assert.equal(files.get(reader+'.zip'),release.files['nlu/'+reader+'.zip'].sha256)
    for(const [text,word] of [['Add a node named second-place.','second-place'],
      ['Make second-place blue.','second-place'],['Connect "second-place" to API.','second-place'],
      ['Make "second place" blue.','second place']]){
      const r=await bot.respond(text)
      assert(r.input[0].includes(JSON.stringify(word)))
      assert(r.modelInvoked)
      console.log(JSON.stringify({mode,reader,weights:active.sha256,text,reading:r.input[0],response:r.text,status:r.status}))
    }
  }finally{await bot.close()}
}
