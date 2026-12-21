import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createSession} from '../docs/session.mjs'
import {languageGroups,openTranslation} from '../docs/translation.mjs'

for(const mode of ['toolVSS','wireVSS'])test(mode+' mixes local discovery, drawing and sourced questions without exporting guesses',async t=>{
  const urls=[]
  let corrupt=true
  const original=globalThis.fetch
  globalThis.fetch=async url=>{
    const path=new URL(url)
    assert.equal(path.protocol,'file:')
    urls.push(path.pathname)
    if(corrupt&&path.pathname.endsWith('/links.json'))return new Response('{}')
    return new Response(await readFile(path))
  }
  t.after(()=>{globalThis.fetch=original})
  const chat=await createSession('rvss','browser',undefined,mode)
  t.after(()=>chat.close())
  const saved=chat.saveWorld()
  assert.ok(!urls.some(x=>x.endsWith('/encoder.zip')))
  await assert.rejects(chat.respond('I am learning to paint.'),/digest/)
  corrupt=false
  const reply=await chat.respond('I quit my job to start a company with two friends.')
  assert.equal(reply.status,'profile')
  assert.equal(reply.profile.turn,1)
  assert.equal(reply.profile.mode,mode)
  assert.equal(reply.profile.policy[0],'tool.profile-assess')
  assert.ok(urls.some(path=>path.endsWith('/'+mode+'/weights/discovery.zip')))
  assert.equal(chat.saveWorld(),saved)
  const draw=await chat.respond('Connect Client to API.')
  assert.equal(draw.status,'changed')
  const answer=await chat.respond('How many legs does a hen have?')
  assert.equal(answer.text,"A hen has 2 legs.")
  assert.ok(answer.sources.some(s=>s.includes("hand-core")))
  assert.equal(chat.profileSnapshot().turn,1)
  const board=chat.saveWorld()
  await chat.profile({action:'clear'})
  assert.equal(chat.saveWorld(),board)
  assert.equal(chat.profileSnapshot().turn,0)
  await chat.profile({action:'start'})
  chat.loadWorld(saved)
  assert.equal(chat.profileSnapshot(),undefined)
  await chat.profile({action:'start'})
  chat.reset()
  assert.equal(chat.profileSnapshot(),undefined)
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
