import {readFile,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const [out,...files]=process.argv.slice(2)
const sha=x=>createHash('sha256').update(x).digest('hex')
const lines=raw=>raw.toString().trim().split('\n').map(JSON.parse)
const data=await readFile(new URL('../../cases/conversations/knowledge.jsonl',import.meta.url))
const cases=lines(data)
const stats={}
assert.equal(sha(data),'e7662eb9de179f42cbac5c23268837cb14693375b91e45d41553dc679d051f06')
for(const f of files){
  const raw=await readFile(f)
  const rows=lines(raw)
  assert.equal(rows.length,246)
  const {mode,fixture,weights,session}=rows[0]
  const one=()=>({turns:0,sourceChecked:0,rawExact:0,withEvidence:0,refused:0,readerError:0,profileChanged:0,boardChanged:0})
  const groups={single:one(),mixed:one()}
  const complete={single:0,mixed:0}
  for(const [i,c] of cases.entries()){
    const r=rows[i]
    assert(r.id===c.id&&r.casesSha256===sha(data)&&r.weights===weights&&r.fixture===fixture&&
      r.mode===mode&&r.session===session&&r.turns.length===c.turns.length)
    const kind=c.turns.length===1?'single':'mixed',s=groups[kind]
    let ok=true
    for(const [j,t] of r.turns.entries()){
      const question=c.turns[j]
      assert.equal(question.say,t.say)
      const cited=question.answer.includes('[')
      const exact=t.invoked&&t.status!=='refused'&&t.raw===question.answer
      const correct=exact&&(!cited||t.knowledge&&t.sources?.length>0)
      s.turns++
      s.sourceChecked+=Number(cited)
      s.rawExact+=Number(exact)
      s.withEvidence+=Number(!!correct)
      s.refused+=Number(t.invoked&&t.status==='refused')
      s.readerError+=Number(!t.invoked)
      s.profileChanged+=Number(t.profileChanged)
      s.boardChanged+=Number(t.boardChanged)
      ok&&=!!correct
    }
    if(ok)complete[kind]++
  }
  stats[f]={mode,fixture,weights,session,sha256:sha(raw),groups,complete}
}
assert(files.length)
await writeFile(out,JSON.stringify(stats,null,2)+'\n',{flag:'wx'})
for(const [f,x] of Object.entries(stats))console.log(f,x.complete)
