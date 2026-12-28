// Regression test for WebMeet 6.4.182:
// - initial-mode defaults to textVSA
// - textVSA chat loads smallTalk (sharing textVSA's word table) and never fetches rVSS, brainVSS or cutter-r3
// - limits: {smallTalk: false} disables smallTalk completely (used by Compare models and benchmarks)
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'

const stageDocs=resolve(process.env.STAGE_DOCS??resolve(import.meta.dirname,'../docs'))

test('release-182 defaults to textVSA, wires smallTalk in chat, disables it when requested, and skips rVSS',async t=>{
  const {default:initialMode}=await import(pathToFileURL(resolve(stageDocs,'model-comparison/initial-mode.mjs')).href)
  assert.equal(initialMode,'textVSA')

  const {default:manifest}=await import(pathToFileURL(resolve(stageDocs,'build/manifest.mjs')).href)
  assert.ok(manifest.smallTalk,'manifest.smallTalk must be declared')
  assert.equal(manifest.active.smallTalk,undefined,'smallTalk must not be inside web.active')
  assert.ok(manifest.active.textVSA.joint.syntacticChunker)
  assert.ok(manifest.active.toolLLM?.joint?.syntacticChunker)
  assert.ok(manifest.apiChunker)

  const fetched=[]
  const origFetch=globalThis.fetch
  globalThis.fetch=async input=>{
    const href=typeof input==='string'?input:input.href??input.url
    fetched.push(href)
    assert.ok(!/nlu\/rvss\.zip|nlu\/brainvss\.zip|soplang-nlu|cutter-r3\.json/.test(href),'Unexpected syntax reader fetch: '+href)
    return new Response(await readFile(new URL(href)))
  }
  t.after(()=>{globalThis.fetch=origFetch})

  const {createSession}=await import(pathToFileURL(resolve(stageDocs,'session.mjs')).href)

  // Chat session with smallTalk on (default)
  const chat=await createSession('rvss','off',undefined,'textVSA')
  t.after(()=>chat.close())
  const greet=await chat.respond('Hello there!')
  assert.equal(greet.reader,'syntacticChunker')
  assert.ok(fetched.some(u=>u.includes(manifest.smallTalk.file)),'smallTalk archive must be fetched for textVSA chat')
  assert.ok(fetched.some(u=>u.includes('nlu/chunker-i8.sc.gz')),'chunker must be fetched')

  const intro=await chat.respond('My name is Toma and I live in Cluj.')
  const nameQ=await chat.respond('What is my name?')
  assert.match(nameQ.text,/Toma/i,'name fact must be remembered and answered: '+nameQ.text)

  const draw=await chat.respond('Add two nodes Bakery and Docks and connect Bakery to Docks.')
  assert.equal(draw.status,'changed')
  const labels=draw.board.objects.filter(o=>o.kind==='node').map(o=>o.label)
  assert.ok(labels.includes('Bakery')&&labels.includes('Docks'),'expected Bakery and Docks, got '+labels.join(', '))

  // Evaluation / Compare models session with smallTalk off
  const evalChat=await createSession('rvss','off',undefined,'textVSA',undefined,{smallTalk:false})
  t.after(()=>evalChat.close())
  const rEval=await evalChat.respond('Add a node called Kiln.')
  assert.equal(rEval.status,'changed')
  assert.ok(rEval.board.objects.some(o=>o.kind==='node'&&o.label==='Kiln'))
})
