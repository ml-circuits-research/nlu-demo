import {readFileSync,writeFileSync,existsSync,mkdirSync} from 'node:fs'
import {gzipSync,gunzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {classify,summarize} from './classify.mjs'

const [stage,...names]=process.argv.slice(2)
assert(/^[a-z]+\d+$/.test(stage)&&names.length)
const root=new URL('../../../',import.meta.url)
const out=new URL('results/context/tolerance93/'+stage+'/',root)
const hash=buf=>createHash('sha256').update(buf).digest('hex')
const source=p=>hash(readFileSync(new URL(p,import.meta.url)))
const lines=b=>b.toString().trimEnd().split('\n').map(JSON.parse)
function save(target,data){
  const file=new URL(target,out)
  if(existsSync(file))assert.deepEqual(readFileSync(file),Buffer.from(data))
  else writeFileSync(file,data,{flag:'wx'})
}
for(const variant of names){
  assert(/^[a-z]+\d*$/.test(variant))
  const report={stage,variant,code:source('classify.mjs'),runner:source('audit.mjs'),rules:source('README.md'),
    inputs:{},groups:{}}
  const records=[]
  for(const group of ['independent','dependent','controls']){
    const load=name=>readFileSync(new URL(name,root))
    const base='results/context/decomposition90/'+stage+'/'+variant+'/'+group
    const input=load('cases/context/decomposition90/'+group+'.jsonl')
    const meta=JSON.parse(load(base+'.json'))
    const raw=gunzipSync(load(base+'.jsonl.gz'))
    assert.equal(hash(raw),meta.raw)
    assert.equal(hash(input),meta.cases)
    const rows=lines(raw)
    assert.equal(rows.length,100)
    assert.deepEqual(rows.map(r=>[r.id,r.effects]),lines(input).map(r=>[r.id,r.effects]))
    const outcomes=rows.map(classify)
    report.groups[group]=summarize(outcomes)
    assert.equal(report.groups[group].execution,meta.success)
    if(group==='controls'){
      report.groups.single=summarize(outcomes.filter(r=>r.effects===1))
      report.groups.remarks=summarize(outcomes.filter(r=>!r.effects))
    }
    report.inputs[group]={cases:meta.cases,raw:meta.raw,weights:meta.weights}
    records.push(...outcomes)
  }
  assert.equal(new Set(Object.values(report.inputs).map(v=>v.weights)).size,1)
  assert.equal(new Set(records.map(r=>r.id)).size,300)
  const text=records.map(r=>JSON.stringify(r)+'\n').join('')
  report.raw=hash(text)
  report.messages=summarize(records)
  report.requests=summarize(records.filter(r=>r.effects))
  mkdirSync(out,{recursive:true})
  save(variant+'.jsonl.gz',gzipSync(text))
  save(variant+'.json',JSON.stringify(report,null,2)+'\n')
  const line=s=>[s.exact,s.acceptable,s.ignored,s.unasked].join('/')
  const t=report.messages
  console.log(stage,variant,line(t),line(report.requests),...['single','independent','dependent','remarks'].map(k=>line(report.groups[k])),
    'reversed',t.slipsWithReversal,'names',t.slipsWithUncertainName,'zero',t.slipsWithoutCompleteEffect,'removed',t.removed,'incidental',t.incidentalOnly)
}
