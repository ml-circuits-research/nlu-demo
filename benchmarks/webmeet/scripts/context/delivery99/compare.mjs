// Count matched outcomes on the same boards. Receipts remain immutable.
import assert from 'node:assert/strict'
import {gunzipSync} from 'node:zlib'
import {createHash} from 'node:crypto'
import {readFileSync,existsSync,writeFileSync} from 'node:fs'
import {classify,summarize} from '../tolerance93/classify.mjs'

const [left='pages100/wireVSS',right='blend86-pages99/wireVSS']=process.argv.slice(2)
const root=new URL('../../../results/context/delivery99/',import.meta.url)
const read=p=>readFileSync(new URL(p,root))
const sha=b=>createHash('sha256').update(b).digest('hex')
const suites=['controls','independent','dependent']
function result(name){
  assert(/^[a-z0-9-]+\/(tool|wire)VSS$/.test(name))
  const pins={},rows=[]
  let weights
  for(const suite of suites){
    const path=name+'/'+suite,meta=read(path+'.json')
    const batch=JSON.parse(meta)
    pins[suite]=sha(meta)
    const text=gunzipSync(read(path+'.jsonl.gz'))
    assert.equal(sha(text),batch.raw)
    assert.equal(batch.suite,suite)
    assert.equal(batch.mode,name.split('/')[1])
    weights??=batch.weights
    assert.equal(weights,batch.weights)
    const items=text.toString().trimEnd().split('\n').map(JSON.parse)
    assert.equal(items.length,100)
    for(const r of items){
      assert.deepEqual(r.classification,classify(r))
      assert.equal(r.success,r.clean&&r.exact)
      rows.push({...r,suite})
    }
  }
  assert.equal(new Set(rows.map(r=>r.id)).size,300)
  return {name,weights,pins,rows}
}

const a=result(left),b=result(right)
const count=(rr,fn)=>rr.filter(fn).length
const summary=items=>{
  const s=summarize(items.map(r=>r.classification))
  const timing=items.map(r=>r.generationMs+r.readingMs).filter(Number.isFinite).sort((x,y)=>x-y)
  return {...s,consent:count(items,r=>r.approval.length),invoked:count(items,r=>r.invoked),
    effects:items.flatMap(r=>r.effects).length,hits:items.flatMap(r=>r.hits).filter(Boolean).length,
    timing:{count:timing.length,medianMs:timing[Math.floor(timing.length/2)],p95Ms:timing[Math.ceil(timing.length*.95)-1]}}
}
const pick=({id,say,before,expected,effects})=>({id,say,before,expected,effects})
assert.deepEqual(a.rows.map(pick),b.rows.map(pick))
const categories={all:r=>true,edits:r=>r.effects.length>0,remarks:r=>!r.effects.length,
  ...Object.fromEntries(suites.map(s=>[s,r=>r.suite===s])),
  ...Object.fromEntries([...new Set(a.rows.map(r=>r.effects.length))].sort().map(k=>['changes'+k,r=>r.effects.length===k]))}
function compare(keep){
  const from=a.rows.filter(keep),to=b.rows.filter(keep)
  const table={},differences=[]
  for(const [i,row] of from.entries()){
    const dst=to[i]
    assert.equal(row.id,dst.id)
    const x=row.classification.outcome,y=dst.classification.outcome
    const pair=x+' to '+y
    table[pair]=(table[pair]??0)+1
    if(x!==y)differences.push([row.id,x,y])
  }
  return {left:summary(from),right:summary(to),table,differences}
}
const meta=({name,weights,pins})=>({name,weights,pins})
const report={left:meta(a),right:meta(b),scope:'Seen development cases. Node with local file transport. Concurrent pworker work. Not a browser or phone latency estimate.',
  groups:Object.fromEntries(Object.entries(categories).map(([key,test])=>[key,compare(test)]))}
const out=new URL([left,right].map(x=>x.replace('/','-')).join('-to-')+'.json',root)
const text=JSON.stringify(report,null,2)+'\n'
if(existsSync(out))assert.equal(readFileSync(out,'utf8'),text)
else writeFileSync(out,text,{flag:'wx'})
for(const [group,item] of Object.entries(report.groups)){
  console.log(group,...['left','right'].map(k=>['execution','exact','acceptable','ignored','unasked','hits','effects'].map(x=>item[k][x]).join('/')))
}
console.log(report.groups.all.table)
