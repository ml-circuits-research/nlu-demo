// Offline only. Neither the expected operations nor the targets are sent to a model.
import assert from 'node:assert/strict'
import {isDeepStrictEqual as equal} from 'node:util'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {cases,board,casesSha256} from './clutter.mjs'
import {sha,digest} from './clutter-meta.mjs'
import {handle} from '../../../../../wireVM-webmeet/wireVMTools/common/wires.mjs'

const root=new URL('../../results/context/clutter/',import.meta.url)
const host=JSON.parse(execFileSync('unzip',['-p',fileURLToPath(new URL('../../../../docs/model-comparison/build/runtime.zip',import.meta.url)),'menu'],{maxBuffer:16*1024**2})).host
const kinds={colour:'set',shape:'set',rename:'rename',grow:'scale',shrink:'scale',connect:'arrow'}
const check=process.argv.includes('--check')
function target(item,nodes){
  const {op,value}=item
  const node=label=>nodes.find(n=>n.label===label)
  const src=node(item.target)
  const other=op==='connect'?node(value):null
  const type='tool.draw-'+kinds[op]
  const refs=other?{from:src.id,to:other.id}:{target:src.id}
  const property=type==='tool.draw-set'?{property:'p.'+op}:{}
  const sizes=Object.keys(host.book.scale)
  const literal=value&&'literal.'+handle(value)
  const args={...refs,...property,...(other?{}:op==='rename'?{name:literal}:
    type==='tool.draw-scale'?{direction:'p.'+op}:{value:literal})}
  const field=({grow:'size',shrink:'size',rename:'label'})[op]??op
  const wanted=field==='shape'?host.book.shape[value]:field==='size'?
    sizes[sizes.indexOf(src.size)+(op==='grow'?1:-1)]:value
  assert(wanted&&kinds[op])
  return {type,refs,property,args,field,wanted}
}

// Maximum bipartite matching, separately at each level. No duplicate credit.
function count(goals,actual,match){
  const owners=new Map()
  function assign(goal,seen){
    for(const [i,a] of actual.entries()){
      if(seen.has(i)||!match(goal,a))continue
      seen.add(i)
      if(!owners.has(i)||assign(owners.get(i),seen)){
        owners.set(i,goal)
        return true
      }
    }
    return false
  }
  return goals.filter(g=>assign(g,new Set())).length
}
const has=(a,b)=>Object.keys(b).every(k=>a[k]===b[k])
const tests={
  type:(g,c)=>g.type===c.type,
  referenced:(g,c)=>g.type===c.type&&has(c.args,g.refs),
  property:(g,c)=>g.type===c.type&&has(c.args,g.refs)&&has(c.args,g.property),
  exact:(g,c)=>g.type===c.type&&equal(g.args,c.args)}
const summary=[]
for(const name of ['toolVSS-joint100-sum','wireVSS-joint100-copied']){
  const raw=readFileSync(new URL('joint-v1/'+name+'.jsonl',root))
  const meta=JSON.parse(readFileSync(new URL('joint-v1/'+name+'.json',root)))
  assert.equal(sha(raw),meta.candidate.sha256)
  const rows=raw.toString().trimEnd().split('\n').map(JSON.parse)
  const out=rows.map((r,i)=>{
    const c=cases[i],scene=board(c)
    assert(r.id===c.id&&r.before===digest(scene)&&r.casesSha256===casesSha256&&r.caseSha256===digest(c))
    const goals=c.expected.map(t=>target(t,scene.objects))
    const scores=Object.fromEntries(Object.entries(tests).map(([k,f])=>[k,count(goals,r.calls,f)]))
    const effects=r.accepted?[...r.delta.added,...r.delta.updated]:[]
    scores.visible=count(goals,effects,(g,e)=>g.refs.from?
      e.kind==='edge'&&e.start===g.refs.from&&e.end===g.refs.to:
      e.id===g.refs.target&&e.fields?.[g.field]?.[1]===g.wanted)
    assert(!r.pass||scores.visible===goals.length)
    return {id:r.id,group:c.group,n:goals.length,goals,issued:r.calls.length,accepted:r.accepted,pass:r.pass,...scores}
  })
  assert(out.length===300)
  const report={name,input:sha(raw),casesSha256,groups:{},out}
  for(const group of ['single','pair','colour','shape','rename','scale','connect']){
    const sub=out.filter(r=>group==='single'?r.n===1:r.group===group)
    const totals={requests:sub.length}
    for(const key of ['n','issued',...Object.keys(tests),'visible','pass']){
      totals[key]=sub.reduce((s,r)=>s+Number(r[key]),0)
      if(key!=='pass'&&key!=='n')totals[key+'PerRequest']=Array.from({length:sub[0].n+1},(_,i)=>sub.filter(r=>r[key]===i).length)
    }
    report.groups[group]=totals
    if(['single','pair'].includes(group))summary.push([name,group,totals])
  }
  const folder=new URL('joint-calls/',root)
  mkdirSync(folder,{recursive:true})
  const file=new URL(name+'.json',folder)
  if(check)assert.deepEqual(JSON.parse(readFileSync(file)),report)
  else writeFileSync(file,JSON.stringify(report,null,2)+'\n',{flag:'wx'})
}
console.log(JSON.stringify(summary))
