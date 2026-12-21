// Recompute denominators from the saved rows, without loading a model.
// The extra checks on the original 32 stories are post-hoc diagnostics.
import {caseDir,resultDir} from '../paths.mjs'
import {join} from 'node:path'
import {readFile} from 'node:fs/promises'
import {gunzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
import release from '../../../../docs/model-comparison/webmeet.mjs'
const load=name=>readFile(join(resultDir,'model-only',name))
const read=async name=>JSON.parse(await load(name))
const shape=board=>JSON.stringify([board.objects,board.bars,board.layout])
const score=rows=>[rows.filter(r=>r.ok).length,rows.length]
const seen=JSON.parse(await readFile(join(caseDir,'model-only','visitors.json')))
const results={}
for(const mode of ['wireVSS','toolVSS']){
  const {groups:g,build}=await read('verified-'+mode+'.json')
  const audit=await read('audit-'+mode+'.json')
  const controls=await read('controls-'+mode+'.json')
  assert.equal(build,release.build)
  assert.equal(controls.build,build)
  assert.equal(audit.commit,'0d07ff2')
  assert.ok([...audit.live,...audit.diagram].every(row=>row.model===0))
  assert.deepEqual(g.legacyDrawing.map(r=>r.say),audit.live.map(r=>r.say))
  assert.deepEqual(g.visitors.map(r=>r.say),seen.flatMap(s=>s.turns.map(r=>r.say)))
  const rows=Object.values(g).flat()
  assert.ok(rows.every(r=>r.decisions>0||(!r.ok&&r.text.startsWith('No valid syntax reading.'))))
  assert.ok(rows.every(r=>r.ok===!r.errors.length))
  const name='../credibility/drawing/'+build+'/off/'+mode
  const {review,stats}=await read(name+'-grade.json')
  const [meta,...raw]=gunzipSync(await load(name+'.jsonl.gz')).toString().trim().split('\n').map(JSON.parse)
  assert.equal(meta.build,build)
  const tightened=review.map(({id,turns},i)=>{
    assert.equal(id,raw[i].id)
    let before=raw[i].initial
    const checks=turns.map(({expect,errors},j)=>{
      const {reply,board}=raw[i].turns[j]
      const changed=board&&shape(before)!==shape(board)
      before=board
      return {ok:!errors.length&&reply.decision===mode&&reply.decisions>0&&
        !['refused','error'].includes(reply.status)&&!!board&&
        (expect.same?!changed:changed&&reply.status==='changed')}
    })
    return {id,checks,ok:checks.every(r=>r.ok)}
  })
  results[mode]={
    policy:meta.policy,requests:rows.length,withDecisions:rows.filter(r=>r.decisions).length,
    prepared:score(audit.strict),...Object.fromEntries(Object.entries(g).map(([k,v])=>[k,score(v)])),
    mixed:score(g.visitors.filter(r=>r.signals&&r.goal)),
    completed:score(seen.map(s=>({ok:g.visitors.filter(r=>r.id===s.id).every(r=>r.ok)}))),
    archivedRubric:[stats.passedStories,stats.stories],tightened:score(tightened),
    tightenedTurns:score(tightened.flatMap(r=>r.checks)),completedIDs:tightened.filter(r=>r.ok).map(r=>r.id)
  }
}
console.log(JSON.stringify(results,null,2))
