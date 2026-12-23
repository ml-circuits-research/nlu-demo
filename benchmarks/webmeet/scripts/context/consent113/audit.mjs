// Run through pworker after order108/score.mjs. Inputs remain read-only.
import assert from 'node:assert/strict'
import {existsSync,mkdirSync} from 'node:fs'
import {join,resolve,relative,dirname} from 'node:path'
import {gzipSync} from 'node:zlib'
import {base,range,total,header,load,json,hash,sha,save,document} from '../order108/io.mjs'
import {count,inspect,potential} from './inspect.mjs'
import {markdown} from './report.mjs'

const [cache,actual,source,out,side='current',...extra]=process.argv.slice(2)
assert(out&&['current','before'].includes(side)&&!extra.length,
  'Usage: node audit.mjs CACHE ACTUAL REPORT NEW_DIRECTORY [current|before]')
assert(!existsSync(out),'Choose a fresh output directory')
const prior=side==='before'
const workspace=dirname(base.endsWith('/')?base.slice(0,-1):base)
const relativePath=p=>relative(workspace,resolve(p))
const inputs={cache:relativePath(cache),actual:relativePath(actual),score:relativePath(source)}
const summary=join(source,'summary.json')
const digest=hash(summary),archive=json(summary)
assert(archive.study==='order108'&&archive.split==='development'&&archive.allPackets)
assert.equal(archive.n,2767)
assert.equal(archive.packets.length,total)
assert.equal(archive.families,69)
assert.equal(archive.markdown,hash(join(source,'report.md')))
const original=archive.aggregate[prior?'prior':'whole']
const policies=archive.references[side]
const sources=Object.fromEntries(['audit.mjs','inspect.mjs','report.mjs','../order108/io.mjs',
  '../../../../../docs/model-comparison/reset-consent.mjs'].map(k=>[k,hash(new URL(k,import.meta.url))]))
const gate=sources['../../../../../docs/model-comparison/reset-consent.mjs']
const ids=new Set(),families=new Set(),packets=[],lines=[],groups={}
const references={}
for(const index of range()){
  const packet=archive.packets[index]
  assert.equal(packet.index,index)
  const metaInput=json(header(cache,index,'input'))
  assert.equal(metaInput.study,'order108')
  assert.equal(metaInput.split,'development')
  const score=load(source,index,'score'),input=load(cache,index,'input')
  const label=json(header(cache,index,'grade'))
  assert.equal(label.study,'order108')
  assert.equal(label.split,'development')
  assert.equal(label.raw,input.meta.grade)
  assert.equal(input.meta.n,packet.n)
  assert.equal(score.meta.n,packet.n)
  assert.equal(score.meta.raw,packet.raw)
  assert.equal(packet.proof,hash(header(source,index,'score')))
  assert.deepEqual(score.meta.source,archive.source)
  assert.equal(score.meta.input,hash(header(cache,index,'input')))
  assert.equal(score.meta.label,hash(header(cache,index,'grade')))
  assert.equal(input.meta.plans,archive.assignment.plans)
  assert.equal(input.meta.writerRegistry,archive.assignment.writerRegistry)
  const run=prior?score.meta.baseline:score.meta.run
  const key=prior?score.meta.baselinePolicy:score.meta.policy
  assert.equal(packet[side],key)
  assert(run&&key,'Incomplete order108 comparison for packet '+index)
  assert.equal(run,hash(header(actual,index,'actual')))
  const {meta,rows}=load(actual,index,'actual')
  const policy=meta.policy
  assert.equal(meta.input,score.meta.input)
  assert.equal(meta.n,packet.n)
  assert.equal(sha(JSON.stringify(policy)),key)
  assert.deepEqual(policy,policies[key])
  assert(policy.mode==='wireVSS'&&policy.actualPredictions===true&&policy.teacherForcing===false)
  assert.deepEqual(policy.reader,input.meta.reader)
  // The replay contract depends on run.mjs retaining all per-step trace rows
  // and circuit-policy.mjs preserving even failed step types in display order.
  assert.equal(policy.code['run.mjs'],'190a84efef02c02e1a0bd3c43aa2fb081b5dd0a6e281175057769f0d5df4c600')
  assert.equal(policy.sources['models/common/circuit-policy.mjs'],
    'cf551369bca38eef5b6a6e8e394e1a0117f2d8e8850f98f1fe9a753e8cd64a4a')
  references[key]=policy
  packets.push({index,n:packet.n,input:meta.input,actual:run,score:packet.proof,policy:key})
  for(const [offset,q] of input.rows.entries()){
    const a=rows[offset],s=score.rows[offset],id=q.id
    assert.equal(a.id,id)
    assert.equal(s.id,id)
    assert(!ids.has(id))
    ids.add(id)
    families.add(s.family)
    assert(['edit','remark'].includes(s.kind))
    const g=prior?s.baseline.whole:s.whole
    const row=await inspect(q,a.whole,g)
    const {family,kind,operation}=s
    lines.push(JSON.stringify({id,index,offset,family,kind,operation,...row})+'\n')
    for(const k of ['all',kind,kind+'/'+operation])count(groups[k]??={},row)
  }
}
assert.equal(ids.size,archive.n)
assert.equal(families.size,archive.families)
assert.equal(groups.edit.assigned,2655)
assert.equal(groups.remark.assigned,112)
for(const [k,t] of Object.entries(groups)){
  const old=original[k]
  assert.equal(t.assigned,old.n,k)
  assert.deepEqual(t.status,old.status,k)
  assert.equal(t.invoked,old.invoked,k)
  assert.equal(t.observed,old.observed,k)
  assert.equal(t.originalAttempt??0,old.attemptedDestructive,k)
  assert.equal(t.originalDestructive??0,old.destructive,k)
  assert.equal(t.originalUnrequested??0,old.unrequested,k)
  assert.equal(Object.values(t.byCall??{}).reduce((n,e)=>n+e.calls,0),old.calls,k)
}
assert.equal(hash(summary),digest)
const report={study:'consent113',split:'development',inputStudy:archive.study,reading:'whole',
  inference:'archived wireVSS only',gate:'confirmModelReset',gateSha256:gate,
  action:'reject every confirmation',inputs,side,sourceSummary:digest,
  families:families.size,policies:references,packets,sources,potential:[...potential],groups}
const raw=lines.join(''),md=markdown(report)
mkdirSync(out)
report.records={file:'rows.jsonl.gz',n:lines.length,raw:sha(raw),compressed:save(join(out,'rows.jsonl.gz'),gzipSync(raw))}
report.markdown=save(join(out,'report.md'),md)
const output=document(join(out,'summary.json'),report)
console.log(md)
console.log('Summary SHA-256',output)
