import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createSession} from '../docs/session.mjs'
import {languageGroups,openTranslation} from '../docs/translation.mjs'

for(const mode of ['toolVSS','wireVSS'])test(mode+' never substitutes a profile interview for a failed tool prediction',async t=>{
  const reads=[]
  const original=globalThis.fetch
  globalThis.fetch=async url=>{
    reads.push(new URL(url).pathname)
    return new Response(await readFile(url))
  }
  t.after(()=>{globalThis.fetch=original})
  const chat=await createSession('rvss','browser',undefined,mode)
  t.after(()=>chat.close())
  for(const phrase of ['I quit my job to start a company with two friends.', 'I want to conquer the sky.']){
    const reply=await chat.respond(phrase)
    assert.equal(reply.decision,mode)
    assert.ok(reply.decisions>0)
    assert.equal(reply.profile,undefined)
    assert.notEqual(reply.status,'profile')
  }
  assert.ok(!reads.some(path=>path.includes('discovery.zip')||path.includes('encoder.zip')))
})

test('English requires no API and each other language checks both browser directions',async()=>{
  const codes=Object.values(languageGroups).flat()
  assert.equal(new Set(codes).size,20)
  assert.ok(codes.includes('ro'))
  const basic=await openTranslation('en',undefined,null)
  assert.equal(basic.incoming('test'),'test')
  await assert.rejects(openTranslation('ro',undefined,null),/no Translator API/)
  let closed=0
  const api={availability:()=> 'downloadable',create:async ({sourceLanguage,targetLanguage})=>({
    translate:async text=>sourceLanguage+'-'+targetLanguage+' '+text,destroy(){closed++}
  })}
  for(const code of codes){
    const pair=await openTranslation(code,undefined,api)
    assert.equal(await pair.incoming('text'),code+'-en text')
    assert.equal(await pair.outgoing('reply'),'en-'+code+' reply')
    pair.close()
  }
  assert.equal(closed,40)
  await assert.rejects(openTranslation('ro',undefined,{...api,availability:p=>p.sourceLanguage==='en'?'unavailable':'available'}),/both ways/)
  await assert.rejects(openTranslation('ro',undefined,{...api,create:async p=>{
    if(p.sourceLanguage==='en')throw Error('missing pack')
    return api.create(p)
  }}),/translation pack/)
  assert.equal(closed,41)
})
