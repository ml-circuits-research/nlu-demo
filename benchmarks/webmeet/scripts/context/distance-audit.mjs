// No policy or language model. Offline schema checks and optional VM replay of
// frozen, uncredited setup turns using a separately collected rVSS file.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {mkdir,open,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {openModel} from '../../../../../wireVM-webmeet/models/common/release.mjs'
import {initial,edit} from '../../../../../wireVM-webmeet/wireVMTools/diagram/scene.mjs'
import {render,verifyImage} from '../../../../../wireVM-webmeet/wireVMTools/diagram/svg.mjs'
import {suite,texts,readInputs} from './distance.mjs'
import {distanceReplay} from './distance-replay.mjs'

const [arm,file,dir]=process.argv.slice(2)
assert(['--legal','editor','state','full'].includes(arm),'Use --legal or ARM READINGS.jsonl DIRECTORY')
const {cases,work,plan}=await suite()

// This is a geometry and label legality check. It does not construct evaluation
// states. Every evaluation prefix must run separately via request.step/finish.
function legal(host){
  const boards=new Map()
  let checks=0
  function inspect(scene,{op,target,value}){
    const id=s=>scene.objects.find(o=>o.kind==='node'&&o.label===s).id
    const arg=id(target)
    const [action,args]=op==='connect'?['arrow',{from:arg,to:id(value)}]:
      op==='colour'?['set',{target:arg,property:'colour',value}]:
      op==='grow'?['scale',{target:arg,direction:'grow'}]:['rename',{target:arg,name:value}]
    const [next]=edit(host,scene,action,args)
    verifyImage(host,next,render(host,next))
    checks++
    return next
  }
  for(const card of cases){
    if(!boards.has(card.group)){
      const batch=[initial(card.labels.map(k=>[k,'grey']))]
      for(const step of work)batch.push(inspect(batch.at(-1),step))
      boards.set(card.group,batch)
    }
    const seen=boards.get(card.group)
    for(const s of [seen[1],seen[50]])inspect(s,card.expected)
  }
  assert.equal(checks,1040)
  console.log(JSON.stringify({checks,boards:boards.size,cases:cases.length}))
}

const digest=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex')
async function audit(runtime){
  assert(file&&dir,'Use ARM READINGS.jsonl DIRECTORY')
  const {cache,hash,failures}=await readInputs(file,texts(cases,work))
  await mkdir(dir,{recursive:true})
  const store=await open(join(dir,'setup.jsonl'),'wx')
  const rows=await open(join(dir,'visibility.jsonl'),'wx')
  const keys=new Set()
  async function record(type,key,value){
    if(keys.has(key))return
    await store.writeFile(JSON.stringify({type,key,value})+'\n')
    keys.add(key)
  }
  const probes=distanceReplay(runtime,work,cache,{record})
  const counts={},twins=new Map()
  let n=0
  try{
    for(const card of cases)for await(const {audit} of probes(card)){
      const {trace,...row}=audit
      const traceHash=digest(trace)
      await record('trace',traceHash,trace)
      row.traceHash=traceHash
      const key=row.kind+'-'+(row.lag??'current')
      const stats=counts[key]??={total:0,failed:0,packed:0,bothNamesInHistory:0,paired:0,identical:0}
      stats.total++
      n++
      const v=row.visible
      if(!v)stats.failed++
      else{
        if(v.status==='packed')stats.packed++
        if(v.cards.every(c=>c.inHistory.length))stats.bothNamesInHistory++
      }
      const id=card.pair+'-'+key
      if(card.id.endsWith('-a'))twins.set(id,row)
      else{
        const other=twins.get(id)
        assert(other)
        twins.delete(id)
        if(other.visible && v){
          assert.equal(row.graph,other.graph)
          assert.equal(v.stateSha256,other.visible.stateSha256)
          if(['history','short'].includes(row.kind))assert.equal(v.currentSha256,other.visible.currentSha256)
          row.identicalFeatures=other.visible.featuresSha256===v.featuresSha256
          stats.paired++
          stats.identical+=Number(row.identicalFeatures)
        }
      }
      await rows.writeFile(JSON.stringify(row)+'\n')
      if(n%440===0)console.log(arm,n,'probes')
    }
    assert.equal(n,3520)
    assert.equal(twins.size,0)
    const summary={arm,menu:runtime.lib.config.dataset,positions:runtime.lib.config.positions,
      plan,readings:hash,readerFailures:failures,total:n,counts}
    await writeFile(join(dir,'summary.json'),JSON.stringify(summary,null,2)+'\n',{flag:'wx'})
    console.log(JSON.stringify({n,counts}))
  }finally{await store.close();await rows.close()}
}

const {runtime}=await openModel('toolVSS',{weights:false})
try{
  if(arm==='--legal')legal(runtime.host)
  else if(arm==='editor')await audit(runtime)
  else{
    const {policy}=await import('../../../../../wireVM-webmeet/tools/simulation/arms.mjs')
    await audit(await policy(runtime,arm))
  }
}finally{await runtime.lib.close?.()}
