// Regression test: toolLLM staged by scripts/starts162/stage.mjs must run with syntacticChunker and without rVSS.
// Fails if toolLLM is given the syntax reader again.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdtemp,readFile,rm,writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'

const demoRoot=resolve(import.meta.dirname,'..')

test('staged toolLLM uses syntacticChunker and never loads rVSS or cutter-r3',async t=>{
  const work=await mkdtemp(join(tmpdir(),'toolllm-chunker-'))
  t.after(()=>rm(work,{recursive:true,force:true}))

  // Minimal dummy export for installLanguage(); function-gemma.mjs is replaced with a prompt-recording stub below.
  const prefix=join(work,'dummy')
  await writeFile(prefix+'.gguf',Buffer.alloc(64))
  await writeFile(prefix+'.txt','<start_of_turn>developer\ntest<end_of_turn>\n')

  const stageDir=join(work,'stage')
  execFileSync(process.execPath,[join(demoRoot,'scripts/starts162/stage.mjs'),stageDir],{
    env:{...process.env,TRIAL_TOOLLLM:prefix},
    stdio:'pipe'
  })

  const docs=join(stageDir,'docs')
  const {default:manifest}=await import(pathToFileURL(join(docs,'build/manifest.mjs')).href)
  assert.ok(manifest.active.toolLLM?.joint?.syntacticChunker,'toolLLM must declare joint.syntacticChunker')
  assert.deepEqual(manifest.active.toolLLM.joint.syntacticChunker,manifest.active.textVSA.joint.syntacticChunker)
  assert.equal(manifest.active.wireVSS.joint.syntacticChunker,undefined,'wireVSS must keep syntax reader')
  assert.match(manifest.active.toolLLM.label,/syntacticChunker/)

  // Replace only function-gemma.mjs in the temporary stage so the real session -> studio -> loader -> toolLLM path runs.
  await writeFile(join(docs,'function-gemma.mjs'),
    `export async function loadGemma({info}){globalThis.__toolLLMPrompts=[];return{close(){},async generate(text){globalThis.__toolLLMPrompts.push(info.opening+text);return '<end_of_turn>'}}}\n`)

  const fetched=[]
  const origFetch=globalThis.fetch
  globalThis.fetch=async input=>{
    const href=typeof input==='string'?input:input.href??input.url
    fetched.push(href)
    assert.ok(!/nlu\/rvss\.zip|nlu\/brainvss\.zip|soplang-nlu|cutter-r3\.json/.test(href),'Unexpected syntax reader fetch: '+href)
    return new Response(await readFile(new URL(href)))
  }
  t.after(()=>{globalThis.fetch=origFetch;delete globalThis.__toolLLMPrompts})

  const {createSession}=await import(pathToFileURL(join(docs,'session.mjs')).href)
  const chat=await createSession('rvss','off',undefined,'toolLLM')
  t.after(()=>chat.close())

  const msg='Make Client red.'
  const res=await chat.respond(msg)
  assert.equal(res.reader,'syntacticChunker')
  assert.ok(res.input[0]?.includes('syntactic-chunk'),'Expected syntactic-chunk wires, got: '+res.input[0])
  assert.ok(!res.input[0]?.includes('syntax.clause'),'toolLLM must not receive rVSS syntax wires')
  assert.ok(fetched.some(u=>u.includes('nlu/chunker-i8.sc.gz')),'chunker-i8.sc.gz must be fetched')
  assert.equal(globalThis.__toolLLMPrompts.length,1)
  assert.ok(globalThis.__toolLLMPrompts[0].includes('Request: '+msg))
})
