import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {gzipSync,gunzipSync} from 'node:zlib'
import {judge,counts} from './judgement.mjs'

const [stage,...choices]=process.argv.slice(2)
assert(/^[a-z]+\d+$/.test(stage)&&choices.length)
const root=new URL('../../../',import.meta.url)
const read=p=>readFileSync(new URL(p,root))
const hash=b=>createHash('sha256').update(b).digest('hex')
const parse=b=>b.toString().trimEnd().split('\n').map(JSON.parse)
const notes=read('cases/context/visitor97/reading.jsonl')
assert.equal(hash(notes),'7f389d86de12bedca7a520923af24545300ae89bc8463c980b8aab9412205058')
const byId=new Map(parse(notes).map(row=>[row.id,row]))
assert.equal(byId.size,300)
const out=new URL('results/context/visitor97/'+stage+'/',root)
mkdirSync(out,{recursive:true})
const sha=file=>hash(readFileSync(new URL(file,import.meta.url)))
function save(path,data){
  const url=new URL(path,out)
  if(existsSync(url))assert(Buffer.from(data).equals(readFileSync(url)),path)
  else writeFileSync(url,data,{flag:'wx'})
}
for(const variant of choices){
  assert(/^[a-z]+\d*$/.test(variant))
  const report={stage,variant,reading:hash(notes),audit:sha('audit.mjs'),judgement:sha('judgement.mjs'),
    preview:sha('../../../../../docs/drawing-outcomes.mjs'),inputs:{},groups:{}}
  const archive=[]
  for(const suite of ['independent','dependent','controls']){
    const folder='results/context/decomposition90/'+stage+'/'+variant+'/'+suite
    const meta=JSON.parse(read(folder+'.json'))
    const cases=read('cases/context/decomposition90/'+suite+'.jsonl')
    const raw=gunzipSync(read(folder+'.jsonl.gz'))
    assert.equal(hash(cases),meta.cases)
    assert.equal(hash(raw),meta.raw)
    const answers=parse(raw)
    assert.deepEqual(answers.map(t=>t.id),parse(cases).map(q=>q.id))
    assert.equal(answers.length,100)
    const rows=answers.map(row=>judge(row,byId.get(row.id)))
    report.inputs[suite]={hash:meta.raw,cases:meta.cases,weights:meta.weights}
    report.groups[suite]=counts(rows)
    assert.equal(report.groups[suite].exact,meta.success)
    if(suite==='controls'){
      report.groups.single=counts(rows.filter(r=>r.effects===1))
      report.groups.remarks=counts(rows.filter(r=>r.noRequest))
    }
    archive.push(...rows)
  }
  assert.equal(new Set(Object.values(report.inputs).map(t=>t.weights)).size,1)
  assert.equal(archive.length,byId.size)
  const text=archive.map(r=>JSON.stringify(r)+'\n').join('')
  report.raw=hash(text)
  report.messages=counts(archive)
  const a=report.messages
  assert.equal(a.n,a.material+a.compatibleOrMinorVisible+a.incompleteWithoutMaterialChange+a.orderOrOtherMismatch)
  save(variant+'.jsonl.gz',gzipSync(text))
  save(variant+'.json',JSON.stringify(report,null,2)+'\n')
  console.log(stage,variant,'strict',a.exact,'compatible',a.compatible,'minor',a.nearVisible,
    'deletions',a.removed,'wrong overwrite',a.overwritten,'unrequested',a.changedWithoutRequest,'material',a.material)
}
