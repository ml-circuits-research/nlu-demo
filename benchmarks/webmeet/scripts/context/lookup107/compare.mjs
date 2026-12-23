// Match existing graded turns by ID. Never run inference, modify the board
// or assign a new grade here. Every changed decision has an input receipt.
import assert from 'node:assert/strict'
import {isDeepStrictEqual as same} from 'node:util'
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync,existsSync,mkdirSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'

const root=new URL('../../../results/context/',import.meta.url)
const read=k=>readFileSync(new URL(k,root))
const sha=b=>createHash('sha256').update(b).digest('hex')
const [stage,base,...names]=process.argv.slice(2)
assert(names.length&&[stage,base,...names].every(n=>/^[a-z]+[0-9]+$/.test(n)))
const path='lookup107/'+stage+'/'
mkdirSync(new URL(path,root),{recursive:true})
const save=(k,body)=>{
  const p=new URL(path+k,root)
  const bytes=Buffer.from(JSON.stringify(body,null,2)+'\n')
  if(existsSync(p))assert.deepEqual(readFileSync(p),bytes)
  else writeFileSync(p,bytes,{flag:'wx'})
}
function load(name){
  const src='decomposition90/'+stage+'/'+name+'/'
  const tol=JSON.parse(read('tolerance93/'+stage+'/'+name+'.json'))
  const rows=[],lock={}
  for(const group of ['controls','dependent','independent']){
    const doc=read(src+group+'.json')
    const h=JSON.parse(doc)
    assert.equal(h.stage,stage)
    assert.equal(h.variant,name)
    const bytes=gunzipSync(read(src+group+'.jsonl.gz'))
    assert.equal(sha(bytes),tol.inputs[group].raw)
    assert.equal(h.weights,tol.inputs[group].weights)
    assert(!h.uninvoked&&!h.readerOrRuntimeFailures)
    rows.push(...bytes.toString().trimEnd().split('\n').map(JSON.parse))
    lock[group]={metadata:sha(doc),...tol.inputs[group],reader:h.reader,readings:h.readings}
  }
  assert.equal(new Set(rows.map(r=>r.id)).size,300)
  return {name,rows,lock,tolerance:tol.messages}
}
const count=(d,k)=>d[k]=(d[k]??0)+1
function summarize(v){
  const s={strict:0,requestedEffects:0,found:0,empty:0,ambiguous:0,considered:0,recovered:0,spoken:0,reason:{}}
  for(const r of v.rows){
    s.strict+=+r.success
    s.requestedEffects+=r.hits.filter(Boolean).length
    for(const step of r.steps)for(const q of step.receipts??[]){
      if(q.type!=='tool.draw-find')continue
      if(q.status==='found')s.found++
      if(q.status==='missing')s.empty++
      if(q.status==='ambiguous')s.ambiguous++
      const x=q.resolution
      if(!x?.arm)continue
      s.considered++
      count(s.reason,x.reason)
      if(!x.overrode)continue
      s.recovered++
      if(x.disclosure){
        assert.equal(x.confidence,'weak')
        const line='I took “'+x.disclosure.source+'” to mean '+x.disclosure.label+'.'
        if(step.response?.includes(line))s.spoken++
      }
    }
  }
  return {...s,unasked:v.tolerance.unasked,ignored:v.tolerance.ignored,removed:v.tolerance.removed}
}
const control=load(base),before=summarize(control)
const pick=r=>r.steps.map(t=>t.calls)
for(const name of names){
  const v=load(name)
  for(const k of Object.keys(control.lock))for(const key of ['weights','reader','readings','cases'])
    assert.deepEqual(control.lock[k][key],v.lock[k][key])
  const stats=summarize(v)
  const differences=[]
  for(const [i,a] of control.rows.entries()){
    const b=v.rows[i]
    for(const k of ['id','before','expected','effects'])assert.deepEqual(a[k],b[k])
    const calls=!same(pick(a),pick(b)),scene=!same(a.scene,b.scene)
    const delta=Number(b.success)-Number(a.success)
    if(calls||scene||delta||a.answer!==b.answer)
      differences.push({id:a.id,calls,scene,delta,answer:a.answer!==b.answer})
  }
  const count=f=>differences.filter(f).length
  const changes={calls:count(d=>d.calls),scene:count(d=>d.scene),gains:count(d=>d.delta>0),losses:count(d=>d.delta<0)}
  assert.equal(changes.gains-changes.losses,stats.strict-before.strict)
  save(base+'-'+name+'.json',{stage,base,name,source:sha(readFileSync(import.meta.filename)),original:control.lock,
    compared:v.lock,before,stats,changes,differences})
  console.log(name,stats.strict,changes.gains,changes.losses,stats.ignored,stats.unasked,stats.removed,
    stats.considered,stats.recovered,stats.spoken,changes.calls,changes.scene)
}
