// Read-only diagnostic on frozen, scored networks115 development outcomes.
// stdout by default. --out NEW_DIRECTORY optionally retains compact evidence.
import assert from 'node:assert/strict'
import {existsSync,mkdirSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {gzipSync} from 'node:zlib'
import {hash,sha,json,load,header,study,split,collection,packets} from '../networks115/io.mjs'
import {projector} from './offered.mjs'
import {inspect} from './measure.mjs'
import {report} from './report.mjs'

const args=process.argv.slice(2)
const save=args.at(-2)==='--out'?args.splice(-2,2)[1]:null
const [root,...runs]=args
assert(runs.length&&new Set(runs).size===runs.length,'Usage: node audit.mjs ROOT RUN[:REPORT] ... [--out NEW_DIRECTORY]')
assert(!save||!existsSync(save),'Use a fresh output directory')
const cache=join(root,'cache')
const code=Object.fromEntries(['audit.mjs','offered.mjs','measure.mjs','trace.mjs','capacity.mjs',
  'report.mjs','../networks115/io.mjs','../order108/io.mjs'].map(k=>[k,hash(new URL(k,import.meta.url))]))
const documents=new Map()
const inputProof=[]
const bump=(record,k,n=1)=>record[k]=(record[k]??0)+Number(n)

function groups(p){
  const level=p.edits===0?'remark':p.edits===1?'simple':'multiple'
  return ['all',level,'setup/'+p.kind,'edits/'+p.edits,'calls/'+p.expectedCalls.length,
    'setup/'+p.kind+'/'+level,'setup/'+p.kind+'/edits/'+p.edits,
    'parts/'+p.parts,'layout/'+p.layout,'teacher/'+(p.teacher.whole?'pass':'fail')+'/'+level,
    ...p.edits?['edit',p.nodes.length?'newNames':'existingOnly']:[]]
}
function append(c,p,g,t){
  bump(c,'assigned')
  bump(c.status??={},g.status)
  if(!t)return
  for(const [k,v] of Object.entries(t.signals))bump(c,k,v)
  bump(c.firstFailure??={},t.obstacle)
  bump(c.lastCircuit??={},t.end)
  for(const a of t.outcome)bump(c.arrowOutcomes??={},a)
  for(const x of t.evidence.names)bump(c.nameOutcomes??={},x.outcome)
  for(const x of t.rows)if(x.arrow&&!x.retry)bump(c.arrowHints??={},x.hint)
  for(const reason of t.uncertain)bump(c.uncertainty??={},reason)
}

async function audit(name){
  const [run,dir='report-'+run,...unused]=name.split(':')
  assert(!unused.length&&[run,dir].every(k=>/^[a-zA-Z\d_-]+$/.test(k)))
  const actual=join(root,run),results=join(root,dir)
  const token=hash(join(results,'summary.json'))
  const summary=json(join(results,'summary.json'))
  assert(summary.study===study&&summary.split===split&&summary.collection===collection)
  assert(summary.allPackets&&summary.oneCurrent&&!summary.incomplete)
  assert.equal(summary.assigned,2307)
  assert.equal(summary.markdown,hash(join(results,'report.md')))
  const [[key,policy]]=Object.entries(summary.policies.current)
  assert.equal(sha(JSON.stringify(policy)),key)
  assert(policy.mode==='wireVSS'&&policy.actualPredictions&&!policy.teacherForcing)
  const projection=await projector(policy)
  const cases=new Set(),table={},records=[],proof=[]
  for(const i of packets()){
    const pi=summary.packets[i]
    assert.equal(pi.index,i)
    assert.equal(pi.policy,key)
    for(const [folder,kind,receipt] of [[cache,'input',pi.input],[cache,'grade',pi.label],
      [actual,'actual',pi.run],[results,'score',pi.score]])assert.equal(hash(header(folder,i,kind)),receipt)
    const inputs=load(cache,i,'input'),grades=load(cache,i,'grade')
    const predictions=load(actual,i,'actual'),scores=load(results,i,'score')
    assert.equal(inputs.meta.split,split)
    assert.equal(inputs.meta.collection,collection)
    assert.equal(inputs.meta.grade,grades.meta.raw)
    assert.equal(predictions.meta.input,pi.input)
    assert.deepEqual(predictions.meta.policy,policy)
    assert.equal(scores.meta.run,pi.run)
    assert.equal(scores.meta.input,pi.input)
    assert.equal(scores.meta.label,pi.label)
    assert.equal(scores.meta.policy,key)
    assert.equal(scores.meta.raw,pi.raw)
    for(const packet of [inputs,grades,predictions,scores])assert.equal(packet.rows.length,pi.n)
    proof.push([pi.input,pi.label])
    for(const [offset,input] of inputs.rows.entries()){
      const p=grades.rows[offset],a=predictions.rows[offset],s=scores.rows[offset],id=input.id
      assert(!cases.has(id)&&p.id===id&&a.id===id&&s.id===id&&s.program===p.program)
      cases.add(id)
      const g=s.current,r=a.whole
      if(g.observed)assert(r.invoked&&r.scene&&Array.isArray(r.steps))
      const record=g.observed?inspect(input,p,r,g,projection.read(input.whole,r)):null
      for(const k of groups(p))append(table[k]??={},p,g,record)
      if(save)records.push(JSON.stringify({id,packet:i,offset,kind:p.kind,edits:p.edits,program:p.program,
        status:g.status,...record})+'\n')
    }
  }
  const pool=sha(JSON.stringify(proof))
  if(!inputProof.length)inputProof.push(pool)
  assert.equal(inputProof[0],pool)
  assert.equal(cases.size,summary.assigned)
  for(const [k,t] of Object.entries(table)){
    const control=summary.current[k]
    if(!control)continue
    assert.equal(t.assigned,control.assigned)
    assert.equal(t.rows??0,control.observed)
    assert.equal(t.complete??0,control.completeSemantic)
    assert.equal(t.nodeHits??0,control.nodeHits)
    assert.equal(t.arrowHits??0,control.arrowHits)
  }
  const result={run,report:dir,score:token,policyKey:key,policy,projection:projection.lock,table}
  if(save){
    const raw=records.join(''),compressed=gzipSync(raw)
    const file=run+'.jsonl.gz'
    assert(!documents.has(file))
    documents.set(file,compressed)
    result.records={file,raw:sha(raw),compressed:sha(compressed),n:records.length}
  }
  return result
}

const results=[]
for(const run of runs)results.push(await audit(run))
const meta={study:'capacity117',split,collection,inputs:inputProof[0],code,results}
const output=report(meta)
if(save){
  const summary=JSON.stringify({...meta,markdown:sha(output)},null,2)+'\n'
  documents.set('summary.json',summary)
  documents.set('report.md',output)
  mkdirSync(save)
  for(const [name,bytes] of documents)writeFileSync(join(save,name),bytes,{flag:'wx'})
}
process.stdout.write(process.env.CAPACITY117_JSON==='1'?JSON.stringify(meta)+'\n':output)
