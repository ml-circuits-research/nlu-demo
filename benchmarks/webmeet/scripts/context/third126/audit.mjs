// Review 98. Separate a proposed node operation, any real extra node and
// a new node bearing a correct, previously unused name. Post-run only.
import assert from 'node:assert/strict'
import {gunzipSync} from 'node:zlib'
import {readFileSync} from 'node:fs'
import {parseProgram} from '../../../../../../wireVM-webmeet/wireVMTools/common/vm.mjs'
import {sha,hash} from '../order108/io.mjs'
const root=new URL('../../../results/context/',import.meta.url)
const inputs={}
const read=path=>{
  const bytes=readFileSync(new URL(path,root))
  inputs[path]=sha(bytes)
  return bytes
}
const counts=(rows,fn)=>rows.filter(fn).length
function measure(rows){
  const result={n:rows.length}
  for(const k of ['requested','proposed','actual','matched','absent','unasked','arrows','correctArrows'])
    result[k]=rows.reduce((sum,r)=>sum+r[k],0)
  for(const k of ['drawing','startsWithQuestion','withoutDrawingAfterQuestion','twoThenLookups','proposedThree',
    'createdThree','matchedThree','allNamed','complete'])result[k]=counts(rows,r=>r[k])
  result.maxNodes=Math.max(0,...rows.map(r=>r.actual))
  result.maxCorrect=Math.max(0,...rows.map(r=>r.matched))
  return result
}
const panels={}
for(const source of process.argv.slice(2)){
  assert(/^[a-zA-Z0-9-]+$/.test(source))
  const study=JSON.parse(read('graph113/'+source+'.json'))
  assert.equal(study.study,'graph113')
  for(const report of study.reports){
    const path='delivery99/'+report.panel+'/stories'
    const info=JSON.parse(read(path+'.json'))
    assert.equal(info.weights,report.weights)
    const bytes=gunzipSync(read(path+'.jsonl.gz'))
    assert.equal(sha(bytes),report.trace)
    const observations=bytes.toString().trim().split('\n').map(JSON.parse)
    assert.equal(observations.length,84)
    const rows=report.turns.map((t,i)=>{
      const r=observations[i]
      assert.equal(r.id,t.id)
      assert.equal(r.invoked,t.invoked)
      const calls=r.program?parseProgram(r.program).map(c=>c.type):[]
      const drawing=calls.some(k=>k.startsWith('tool.draw-'))
      const startsWithQuestion=calls[0]==='tool.profile-ask'
      const prior=new Set(r.before.objects.map(o=>o.id))
      const actual=r.scene.objects.filter(o=>o.kind==='node'&&!prior.has(o.id))
      if(t.opening)assert.equal(prior.size,0)
      assert.equal(actual.length,t.metrics.addedNodes)
      const wanted=t.observations.filter(a=>a.action==='node').map(a=>a.label)
      const missing=new Set(wanted)
      const labels=actual.map(o=>o.label)
      for(const s of labels)missing.delete(s)
      const matched=wanted.length-missing.size
      assert.equal(wanted.length,t.metrics.requestedNodes)
      const proposed=counts(calls,c=>c==='tool.draw-node')
      const twoThenLookups=['node','node','find','find'].every((c,k)=>calls[k]==='tool.draw-'+c)
      return {id:r.id,opening:t.opening,observed:r.invoked,requested:wanted.length,wanted,labels,
        proposed,actual:actual.length,matched,absent:missing.size,unasked:actual.length-matched,
        arrows:t.metrics.requestedArrows,correctArrows:t.metrics.arrowHits,first:calls[0]??null,
        drawing,startsWithQuestion,withoutDrawingAfterQuestion:startsWithQuestion&&!drawing,
        twoThenLookups,proposedThree:proposed>=3,createdThree:actual.length>=3,matchedThree:matched>=3,
        allNamed:matched===wanted.length&&wanted.length>0,complete:t.pass}
    })
    const first=rows.filter(r=>r.opening),needs=first.filter(r=>r.requested>=3)
    assert.equal(first.length,14)
    const entry={weights:report.weights,trace:report.trace,all:measure(rows),opening:measure(first),
      needsThree:measure(needs),needsThreeDrawing:measure(needs.filter(r=>r.drawing)),rows}
    if(panels[report.panel])assert.deepEqual(panels[report.panel],entry)
    panels[report.panel]=entry
  }
}
assert(Object.keys(panels).length)
console.log(JSON.stringify({scope:'Seen stories35, autonomous delivery99 sessions, model and tool variants from graph113',
  method:hash(import.meta.filename),inputs,panels},null,2))
