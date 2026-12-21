// Run via pworker. File transport only, no HTTP or local demo server.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
const [name]=process.argv.slice(2)
assert(/^[a-z0-9-]+$/.test(name))
const base=new URL('../../../../../wireVM-webmeet/runs/review/'+name+'/docs/',import.meta.url)
globalThis.fetch=async url=>{
  const path=new URL(url)
  assert(path.protocol==='file:'&&path.href.startsWith(base.href))
  return new Response(await readFile(path))
}
const {default:review}=await import(new URL('model-comparison/review.mjs',base))
const {createSession}=await import(new URL('session.mjs',base))
const session=await createSession('rvss','browser',()=>{},review.mode)
try{
  const start=session.reset([])
  const first=start.modules.profiling?.questions?.[0]
  assert.equal(first?.axis??null,review.fixture)
  console.log(JSON.stringify({mode:review.mode,arm:review.arm,weights:review.files['candidate.zip'],uncreditedQuestion:first??null}))
  for(const say of ['I keep an eye on the birds coming back to our river each spring.','Add a node named Orchard.','Make Orchard blue.']){
    const response=await session.respond(say)
    assert.equal(response.mode,review.mode)
    console.log(JSON.stringify({say,invoked:response.modelInvoked,calls:response.program,text:response.text,status:response.status,
      nodes:response.board.objects.map(o=>o.label),scores:response.board.modules.profiling?.observations?.length}))
    assert(response.modelInvoked||response.decision==='reader-error')
  }
}finally{await session.close()}
