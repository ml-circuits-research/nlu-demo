// Regression test: apiLLM staged by scripts/starts162/stage.mjs must run with syntacticChunker and without rVSS or cutter-r3.
// Fails if apiLLM is given the syntax reader again.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdtemp,readFile,readdir,rm,writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'

const demoRoot=resolve(import.meta.dirname,'..')

test('staged apiLLM uses syntacticChunker and never loads rVSS, brainVSS or cutter-r3',async t=>{
  const work=await mkdtemp(join(tmpdir(),'apillm-chunker-'))
  t.after(()=>rm(work,{recursive:true,force:true}))

  const stageDir=join(work,'stage')
  execFileSync(process.execPath,[join(demoRoot,'scripts/starts162/stage.mjs'),stageDir],{
    env:{...process.env},
    stdio:'pipe'
  })

  const docs=join(stageDir,'docs')
  const {default:manifest}=await import(pathToFileURL(join(docs,'build/manifest.mjs')).href)
  assert.ok(manifest.apiChunker,'staged manifest must declare apiChunker')
  assert.deepEqual(manifest.apiChunker,manifest.active.textVSA.joint.syntacticChunker)
  assert.equal(manifest.active.wireVSS.joint.syntacticChunker,undefined,'wireVSS must keep syntax reader')

  // Replace only transport.mjs in the temporary stage so the real session -> studio -> loader -> apiLLM/policy.mjs path runs in Node.
  const comp=join(docs,'model-comparison')
  const wireDir=(await readdir(comp)).find(f=>/^wire-[a-f0-9]{16}$/.test(f))
  await writeFile(join(comp,wireDir,'model-comparison/models/apiLLM/transport.mjs'),
    `export function browserClient({model}){return{model,async step(req){globalThis.__apiReqs.push(req);const done=(req.text.match(/^draw_/gm)??[]).length;return{pick:done?{name:'stop',args:{}}:{name:'draw_set',args:{target:'obj1',property:'colour',value:'red'}},usage:{inputTokens:10,outputTokens:2}}}}}\n`)

  const fetched=[]
  const origFetch=globalThis.fetch
  globalThis.fetch=async input=>{
    const href=typeof input==='string'?input:input.href??input.url
    fetched.push(href)
    assert.ok(!/nlu\/rvss\.zip|nlu\/brainvss\.zip|soplang-nlu|cutter-r3\.json/.test(href),'Unexpected syntax reader or cutter fetch: '+href)
    return new Response(await readFile(new URL(href)))
  }
  t.after(()=>{globalThis.fetch=origFetch;delete globalThis.__apiReqs})

  const {createSession}=await import(pathToFileURL(join(docs,'session.mjs')).href)

  // 1. NL Direct (even if visitor saved brainvss as reader): syntacticChunker runs, plain text sent, plain POLICY used.
  globalThis.__apiReqs=[]
  const direct=await createSession('brainvss','off',undefined,'apiLLM',{provider:'openai',model:'stub',key:'sk-stub',syntax:false})
  t.after(()=>direct.close())
  const resDirect=await direct.respond('Make Client red.')
  assert.equal(resDirect.reader,'syntacticChunker')
  assert.equal(resDirect.status,'changed')
  assert.match(resDirect.text,/red/i)
  assert.ok(resDirect.input[0]?.includes('syntactic-chunk'))
  assert.ok(!resDirect.input[0]?.includes('syntax.clause'))
  assert.match(globalThis.__apiReqs[0].text,/The part to carry out: Make Client red\./)
  assert.ok(!globalThis.__apiReqs[0].system.includes('Syntactic-chunk wires'))

  // 2. Syntax wires mode: syntactic-chunk wires sent in place of the sentence, with wire explanation in system prompt.
  globalThis.__apiReqs=[]
  const syntax=await createSession('rvss','off',undefined,'apiLLM',{provider:'openai',model:'stub',key:'sk-stub',syntax:true})
  t.after(()=>syntax.close())
  const resSyntax=await syntax.respond('Make Client red.')
  assert.equal(resSyntax.reader,'syntacticChunker')
  assert.equal(resSyntax.status,'changed')
  assert.match(globalThis.__apiReqs[0].text,/The part to carry out, as syntactic-chunk wires:\n@k1 syntactic-chunk/)
  assert.ok(!globalThis.__apiReqs[0].text.includes('syntax.clause'))
  assert.ok(!globalThis.__apiReqs[0].text.includes('Make Client red.'))
  assert.match(globalThis.__apiReqs[0].system,/Syntactic-chunk wires:/)
  assert.ok(fetched.some(u=>u.includes('nlu/chunker-i8.sc.gz')),'chunker-i8.sc.gz must be fetched')
})
