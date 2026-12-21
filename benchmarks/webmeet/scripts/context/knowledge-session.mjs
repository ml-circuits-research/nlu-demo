// Separate deployment diagnostic. Run inside pworker in an isolated review
// build, with the unchanged browser session interface and the released reader.
import assert from 'node:assert/strict'
import {readFile,open} from 'node:fs/promises'
import {createHash} from 'node:crypto'
const [name,output]=process.argv.slice(2)
assert(/^[a-z0-9-]+$/.test(name)&&output.endsWith('.jsonl'))
const base=new URL('../../../../../wireVM-webmeet/runs/review/'+name+'/docs/',import.meta.url)
const sha=x=>createHash('sha256').update(x).digest('hex')
const raw=await readFile(new URL('../../cases/conversations/knowledge.jsonl',import.meta.url))
const casesSha256=sha(raw)
assert.equal(casesSha256,'e7662eb9de179f42cbac5c23268837cb14693375b91e45d41553dc679d051f06')
const cases=raw.toString().trim().split('\n').map(JSON.parse)
assert.equal(cases.length,246)
assert.equal(cases.flatMap(c=>c.turns).length,339)
globalThis.fetch=async url=>{
  const path=new URL(url)
  assert(path.protocol==='file:'&&path.href.startsWith(base.href))
  return new Response(await readFile(path))
}
const {default:review}=await import(new URL('model-comparison/review.mjs',base))
const {createSession}=await import(new URL('session.mjs',base))
const meta={mode:review.mode,weights:review.files['candidate.zip'],fixture:review.fixture,
  session:sha(await readFile(new URL('session.mjs',base))),casesSha256}
const file=await open(output,'wx')
const session=await createSession('rvss','browser',()=>{},review.mode)
try{
  for(const [i,c] of cases.entries()){
    const start=session.reset([])
    const view=board=>JSON.stringify(board.modules.profiling??null)
    assert.equal(start.modules.profiling?.questions?.[0]?.axis??null,review.fixture)
    const turns=[]
    for(const {say} of c.turns){
      const began=performance.now()
      const r=await session.respond(say)
      const elapsedMs=performance.now()-began
      assert.equal(r.mode,review.mode)
      assert(r.modelInvoked||r.decision==='reader-error')
      turns.push({say,clean:r.clean,status:r.status,invoked:r.modelInvoked,decision:r.decision,
        calls:r.program,raw:r.rawResponse??null,text:r.text,sources:r.sources,citations:r.citations,
        knowledge:r.knowledge??false,profileChanged:view(r.board)!==view(start),
        boardChanged:start.svg!==r.board.svg,elapsedMs})
    }
    await file.writeFile(JSON.stringify({...meta,id:c.id,turns})+'\n')
    if((i+1)%50===0)console.log(name,i+1)
  }
}finally{await session.close();await file.close()}
