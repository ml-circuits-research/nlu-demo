// Analysis after inference. Only elapsed time may differ on the greedy control.
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {isDeepStrictEqual as same} from 'node:util'
import {base,packets,load,json,header,hash,document} from '../networks115/io.mjs'
const [root,stage,destination]=process.argv.slice(2)
assert(root&&stage&&destination)
const menu=json(join(base,'runs/mass38/contrasts96-0/input4.json')).menu
const run=join(root,stage+'-joint93')
const files={},observed={},diff=[]
const fresh=()=>({calls:0,complete:0,searchable:0,changed:0,missing:0,stop:0,slots:0,candidates:0,
  leaves:0,pruned:0,elapsed:0,maxMs:0})
function add(t,x){
  t.calls++
  t[x.status]++
  if(x.status==='complete'&&x.dependent&&x.arity>1)t.searchable++
  t.changed+=Number(x.changed)
  t.slots+=x.slotEvaluations
  t.candidates+=x.candidates
  t.leaves+=x.leafEvaluations
  t.pruned+=x.prunedPrefixes
  t.elapsed+=x.elapsedMs
  t.maxMs=Math.max(t.maxMs,x.elapsedMs)
}
function summary(ms){
  const ordered=ms.slice().sort((a,b)=>a-b)
  return {requests:ms.length,total:ms.reduce((a,b)=>a+b,0),median:ordered[Math.floor(ms.length/2)],
    p95:ordered[Math.ceil(.95*ms.length)-1],max:ordered.at(-1)}
}
const body=r=>{const {ms,...rest}=r.whole;return rest}
const report={stage,arms:{},inputs:0,strict:{gains:0,losses:0},unasked:{added:0,removed:0},differentResults:0,
  divergentTrajectory:0,operationsChanged:0,moreDecisions:0,fewerDecisions:0}
const details=r=>Object.fromEntries(['status','strict','exactBoard','unasked','lost','nodeHits','arrowHits','reverse','styleHits'].map(k=>[k,r[k]]))
for(const i of packets()){
  const control=load(run+'-control123',i,'actual')
  const {policy}=control.meta
  assert.equal(policy.dataset,menu.dataset)
  const id=control.rows.map(r=>r.id)
  report.inputs+=id.length
  const take=(root,kind)=>{
    const ref=header(root,i,kind)
    files[ref.slice(root.lastIndexOf('/')+1)]=hash(ref)
    const part=load(root,i,kind)
    assert.deepEqual(part.rows.map(r=>r.id),id)
    return part
  }
  const score=take(join(root,'report-'+stage+'-joint93-joint123'),'score')
  const arms={}
  for(const mode of ['audit','joint']){
    const path=run+'-'+mode+'123'
    const tr=take(path,'trace'),out=take(path,'actual')
    const {contract}=tr.meta
    assert.equal(contract.mode,mode)
    assert.equal(contract.source,policy.sources['models/common/network.mjs'])
    assert.deepEqual({...out.meta.policy,sources:{...out.meta.policy.sources,["models/common/network.mjs"]:contract.source}},policy)
    assert.equal(contract.network,out.meta.policy.sources['models/common/network.mjs'])
    assert.equal(tr.meta.actual,hash(header(path,i,'actual')))
    assert.equal(out.meta.input,control.meta.input)
    assert.equal(out.meta.policy.weights,policy.weights)
    const state=report.arms[mode]??={contract,all:fresh(),operations:{},changedRequests:0}
    assert.deepEqual(state.contract,contract)
    const ms=observed[mode]??=[]
    for(const [j,{events}] of tr.rows.entries()){
      const r=out.rows[j]
      if(mode==='audit'){
        assert.deepEqual(body(r),body(control.rows[j]),r.id)
        if(Number.isFinite(control.rows[j].whole.ms))(observed.original??=[]).push(control.rows[j].whole.ms)
      }
      if(Number.isFinite(r.whole.ms))ms.push(r.whole.ms)
      assert.equal(events.length,r.whole.observed??0)
      if(events.some(e=>e.changed))state.changedRequests++
      for(const e of events){
        assert(['complete','missing','stop'].includes(e.status))
        assert.equal(e.mode,mode)
        assert(!e.changed||e.gain>0)
        assert.deepEqual(e.emitted,mode==='audit'?e.greedy:e.joint)
        const key=e.op?menu.ops[e.op]:'stop'
        assert(key)
        add(state.all,e)
        add(state.operations[key]??=fresh(),e)
      }
    }
    arms[mode]={tr,out}
  }
  for(const [j,row] of score.rows.entries()){
    const x=arms.audit.tr.rows[j].events,y=arms.joint.tr.rows[j].events
    const first=x.findIndex(e=>e.changed)
    const trim=({elapsedMs,mode,emitted,...e})=>e
    const a=first<0?x.length:first+1
    assert.deepEqual(x.slice(0,a).map(trim),y.slice(0,a).map(trim),row.id)
    const equal=same(body(arms.audit.out.rows[j]),body(arms.joint.out.rows[j]))
    if(first<0)assert(equal,row.id)
    if(first<0)continue
    const {current:c,before:b}=row
    assert(c&&b)
    report.differentResults+=Number(!equal)
    report.divergentTrajectory+=Number(!same(x.map(trim),y.map(trim)))
    report.operationsChanged+=Number(!same(x.map(e=>e.op),y.map(e=>e.op)))
    report.moreDecisions+=Number(y.length>x.length)
    report.fewerDecisions+=Number(y.length<x.length)
    if(!!b.strict!==!!c.strict)report.strict[c.strict?'gains':'losses']++
    if(!!b.unasked!==!!c.unasked)report.unasked[c.unasked?'added':'removed']++
    diff.push({id:row.id,first,op:menu.ops[x[first].op],gain:x[first].gain,original:details(b),joint:details(c),
      changedResult:!equal,decisions:[x.length,y.length]})
  }
}
report.ms=Object.fromEntries(Object.entries(observed).map(([k,v])=>[k,summary(v)]))
report.differences=diff
console.log(JSON.stringify({...report,arms:undefined,differences:diff.length,all:report.arms.audit.all,
  arrows:report.arms.audit.operations['tool.draw-arrow']}))
document(destination,{...report,files,script:hash(import.meta.filename)})
