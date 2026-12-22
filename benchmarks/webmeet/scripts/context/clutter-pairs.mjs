// Offline error audit. Execute only immutable calls already produced by each policy.
// A one-call prefix is a diagnostic and never replaces an original outcome.
import assert from 'node:assert/strict'
import {readFile,mkdir,writeFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
import {cases,board,grade} from './clutter.mjs'
import {sha,digest,readCache,pickConditions} from './clutter-meta.mjs'
import {openModel} from '../../../../../wireVM-webmeet/models/common/release.mjs'
import {policy} from '../../../../../wireVM-webmeet/tools/simulation/arms.mjs'
import {request} from '../../../../../wireVM-webmeet/wireVMTools/common/inference.mjs'
import {start} from '../../../../../wireVM-webmeet/wireVMTools/diagram/scene.mjs'
import {sentences} from '../../../../../wireVM-webmeet/models/common/training/translate.mjs'

const root=fileURLToPath(new URL('../../results/context/clutter/',import.meta.url))
const {rows}=readCache(join(root,'reader.jsonl'),'c07ae536d564995e7ea2d3d155fa6f271d511e70a4fb9b71026d63ee25ef4bcf')
const [condition]=pickConditions('short')
const dest=join(root,'pairs')
await mkdir(dest,{recursive:true})

async function inspect(runtime,c,r){
  const input=rows.get(c.id)
  assert.equal(input.syntaxSha256,r.syntax)
  const before=board({id:c.id,labels:c.labels},condition)
  assert.equal(r.before,digest(before))
  async function execute(calls){
    const tx=request(runtime,start(before),sentences(input.syntax))
    let result
    try{
      for(const call of calls)await tx.step(call)
      result=tx.finish().session.scene
    }catch(e){return {error:e.message}}
    const [left,right]=c.expected.map(item=>grade(runtime.host,before,result,[item]).matches)
    return {after:digest(result),left,right,both:grade(runtime.host,before,result,c.expected).matches}
  }
  const first=r.calls.length?await execute(r.calls.slice(0,1)):null
  if(r.accepted){
    const final=await execute(r.calls)
    assert.equal(final.after,r.after)
    assert.equal(final.both,r.effect)
    assert.equal(r.decisions,r.calls.length+1)
  }
  const exactOne=first?.left||first?.right||false
  return {id:r.id,count:r.calls.length,accepted:r.accepted,decisions:r.decisions,error:r.error,first,
    early:r.accepted&&r.calls.length===1,
    partialThenStop:exactOne&&r.accepted&&r.calls.length===1,
    partialThenFailure:exactOne&&r.calls.length>1&&!r.pass,
    noCompleteFirst:!exactOne,originalSuccess:r.pass}
}

const args=process.argv.slice(2)
for(const id of args.filter(s=>s!=='--check')){
  assert(/^[a-z0-9-]+$/i.test(id))
  const raw=await readFile(join(root,'joint-v1',id+'.jsonl'))
  const meta=JSON.parse(await readFile(join(root,'joint-v1',id+'.json')))
  assert.equal(sha(raw),meta.candidate.sha256)
  const source=raw.toString().trimEnd().split('\n').map(s=>JSON.parse(s))
  const {runtime}=await openModel(id.split('-')[0],{weights:false,observer:'typed'})
  const report={job:meta.job,source:meta.candidate,turns:[]}
  try{
    const active=await policy(runtime,'frozen')
    for(const [i,c] of cases.entries()){
      if(c.group!=='pair')continue
      assert.equal(c.id,source[i].id)
      report.turns.push(await inspect(active,c,source[i]))
    }
  }finally{await runtime.lib.close()}
  assert.equal(report.turns.length,50)
  const keys=['accepted','early','partialThenStop','partialThenFailure','noCompleteFirst','originalSuccess']
  report.counts=Object.fromEntries(keys.map(k=>[k,report.turns.filter(t=>t[k]).length]))
  const path=join(dest,id+'.json'),payload=JSON.stringify(report,null,2)+'\n'
  if(args.includes('--check'))assert.equal(await readFile(path,'utf8'),payload)
  else{
    await writeFile(path,payload,{flag:'wx'})
    console.log(id,JSON.stringify(report.counts))
  }
}
