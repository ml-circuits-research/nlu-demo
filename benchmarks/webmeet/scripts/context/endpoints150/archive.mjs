// Registered developer archives only. Never import a reader, executor or candidate.
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {basename,join,resolve} from 'node:path'
import {isDeepStrictEqual as same} from 'node:util'
import {hash,header,json,load,sha} from '../order108/io.mjs'
import * as net from '../networks115/io.mjs'
import * as sketch from '../sketch139/io.mjs'

export const key=x=>sha(JSON.stringify(x))
const frozen={
  networks115:{io:net,assigned:2307,arrows:4148,failed:95,
    digest:'30ac82a1ce75073e1d0e1c4dda314d180ca6da988289e268ccb85801700a4f7f'},
  sketch139:{io:sketch,assigned:2215,arrows:7112,failed:219,
    digest:'859a83a6f7c47ac2ff3c88b021e0585b0189fb3303daa8b7e8b20d2b540c5906'}
}
const checksum=x=>typeof x==='string'&&x.length===64&&Buffer.from(x,'hex').length===32

function panel(root,study){
  assert(Object.hasOwn(frozen,study))
  const {io,assigned,arrows,failed,digest}=frozen[study]
  const cache=join(root,'cache'),isNet=study===net.study
  const labels=isNet?cache:join(cache,'targets')
  const packets=io.packets().map(i=>[hash(header(cache,i,'input')),hash(header(labels,i,'grade'))])
  if(isNet)assert.equal(key(packets),digest)
  else{
    const path=join(labels,'population.json')
    assert.equal(hash(path),digest)
    const population=json(path)
    assert.equal(population.assigned,assigned)
    assert.deepEqual(population.packets.map(({input,grade})=>[input,grade]),packets)
  }
  return {study,split:io.split,collection:io.collection,total:io.total,assigned,arrows,failed,
    digest,packets,cache,labels,isNet}
}

function checkPolicy(p){
  assert(p.mode==='wireVSS'&&p.variant==='joint93'&&p.condition==='input4')
  assert(p.actualPredictions&&!p.teacherForcing&&!p.reusePrefix&&p.circuits&&p.nominalSpans)
  assert.deepEqual(p.projection,{base:sketch.projection.base,lookup:sketch.projection.lookup})
  assert.equal(p.sources['tests/lineage/simulation/boundary92/weights.json'],sketch.projection.weights)
  assert.equal(p.sources['tools/simulation/boundary92/project.mjs'],sketch.projection.projector)
  assert.deepEqual(p.rules,['arrow','lookup','name','property','size'])
  assert(checksum(p.weights)&&checksum(p.sidecar)&&p.stage&&p.code&&p.reader)
}

// The sketch139 paired scorer can contain a complete first arm while its
// second arm has not yet run. A complete arm is independently verifiable.
function reportFor(root,base,report,field,config,policy,raw){
  const {isNet,total,study,split,collection,assigned}=config
  const candidates=report?[report]:isNet?['report-'+base]:['results','before','report-'+base]
  const options=field?[field]:isNet?['current','before']:['paths100','sketch127']
  for(const name of candidates){
    const path=resolve(root,name,'summary.json')
    if(!existsSync(path))continue
    const doc=json(path)
    for(const side of options){
      const arm=isNet?(side==='current'?'run':'baseline'):side
      if(!doc.packets?.length||doc.packets[0][arm]!==raw[0])continue
      assert.equal(doc.study,study)
      assert.equal(doc.split,split)
      assert.equal(doc.collection,collection)
      assert.equal(doc.assigned,assigned)
      assert.equal(doc.packets.length,total)
      assert.deepEqual(doc.packets.map(p=>p[arm]),raw)
      if(isNet){
        assert(['current','before'].includes(side))
        assert(doc.allPackets)
        assert.deepEqual(doc.policies[side][key(policy)],policy)
      }else{
        assert(['paths100','sketch127'].includes(side))
        assert.equal(doc.population,config.digest)
        assert(doc.completePopulation)
        assert.deepEqual(doc.policies[side],policy)
      }
      return {side,doc,path:resolve(root,name),meta:{report:basename(name),side,
        summary:hash(path),otherPacketsIncomplete:!!doc.incomplete,
        scorer:doc.source??{code:doc.code,dependencies:doc.dependencies}}}
    }
  }
  assert(!report,'No matching complete score column in '+report)
  return null
}

function register(root,spec,config){
  const [location,score,...rest]=spec.split('=')
  const [report,side,...other]=(score??'').split('@')
  assert(location&&rest.length===0&&other.length===0&&(!side||report))
  const dir=resolve(root,location),name=basename(dir)
  assert(!['__proto__','constructor','prototype'].includes(name))
  const raw=config.packets.map((_,i)=>hash(header(dir,i,'actual')))
  const policy=json(header(dir,0,'actual')).policy
  checkPolicy(policy)
  const archive=reportFor(root,name,report,side,config,policy,raw)
  const meta={name,stage:policy.stage,policy,policyHash:key(policy),raw,
    archive:archive?.meta??null}
  return {dir,archive,meta}
}

function saved(item,config,i,plans){
  const {archive,meta}=item
  if(!archive)return null
  const {path,side,doc}=archive
  const p=doc.packets[i],sc=load(path,i,'score')
  const [input,label]=config.packets[i]
  assert.equal(p.index,i)
  assert.equal(sc.meta.study,config.study)
  assert.equal(sc.meta.split,config.split)
  assert.equal(sc.meta.input,input)
  assert.equal(sc.meta.raw,p.raw)
  assert.equal(p.input,input)
  assert.equal(hash(header(path,i,'score')),config.isNet?p.score:p.header)
  if(config.isNet){
    const field=side==='current'?'run':'baseline',id=side==='current'?'policy':'baselinePolicy'
    assert.equal(p.label,label)
    assert.equal(sc.meta.label,label)
    assert.equal(sc.meta[field],meta.raw[i])
    assert.equal(sc.meta[id],meta.policyHash)
    assert.deepEqual(sc.meta.source,doc.source)
  }else{
    assert.equal(p.grade,label)
    assert.equal(sc.meta.grade,label)
    assert.equal(sc.meta[side],meta.raw[i])
    assert.equal(sc.meta.policy[side==='paths100'?0:1],meta.policyHash)
    assert.equal(sc.meta.code,key(doc.code))
    assert.equal(sc.meta.population,config.digest)
  }
  assert.equal(sc.rows.length,plans.length)
  for(const [j,g] of sc.rows.entries()){
    assert.equal(g.id,plans[j].id)
    assert.equal(g.program,plans[j].program)
    assert.equal(g.family,plans[j].family)
    assert(g[side]&&g[side].status!=='missingRun')
  }
  return sc.rows.map(g=>g[side])
}

export function readArchive(study,root,specs,collect){
  const config=panel(root,study)
  const runs=specs.map(s=>register(root,s,config))
  assert(runs.length>0&&new Set(runs.map(r=>r.meta.name)).size===runs.length)
  const {split,collection,cache,labels,isNet,packets}=config
  const ids=new Set(),families=new Set()
  let goals=0,failures=0
  for(const [i,[input,label]] of packets.entries()){
    assert.equal(hash(header(cache,i,'input')),input)
    assert.equal(hash(header(labels,i,'grade')),label)
    const q=load(cache,i,'input'),p=load(labels,i,'grade')
    if(isNet)assert.equal(q.meta.grade,p.meta.raw)
    else assert.equal(p.meta.input,input)
    for(const h of [p.meta,q.meta]){
      assert.equal(h.study,study)
      assert.equal(h.collection,collection)
      assert.equal(h.split,split)
      assert.deepEqual(h.reader,q.meta.reader)
    }
    const expected=p.rows.map(x=>x.id)
    assert.deepEqual(q.rows.map(x=>x.id),expected)
    const evidence=runs.map(r=>{
      assert.equal(hash(header(r.dir,i,'actual')),r.meta.raw[i])
      const actual=load(r.dir,i,'actual')
      assert.equal(actual.meta.study,study)
      assert.equal(actual.meta.split,split)
      assert.equal(actual.meta.input,input)
      assert.deepEqual(actual.meta.policy,r.meta.policy)
      assert.deepEqual(actual.meta.policy.reader,q.meta.reader)
      assert.deepEqual(actual.rows.map(x=>x.id),expected)
      return {name:r.meta.name,actual:actual.rows,score:saved(r,config,i,p.rows)}
    })
    for(const [j,plan] of p.rows.entries()){
      const id=plan.id
      assert(!ids.has(id))
      ids.add(id)
      families.add(plan.family)
      goals+=plan.arrows.length
      failures+=Number(!plan.teacher.whole)
      assert.equal(key(q.rows[j].scene),plan.before)
      if(!isNet)sketch.assertInput(q.rows[j])
      collect(q.rows[j],plan,i,j,evidence.map(x=>({name:x.name,run:x.actual[j].whole,grade:x.score?.[j]})))
    }
  }
  assert.equal(ids.size,config.assigned)
  assert.equal(families.size,69)
  assert.equal(goals,config.arrows)
  assert.equal(failures,config.failed)
  return {study,split,collection,assigned:ids.size,arrows:goals,failedTeachers:failures,families:families.size,
    proof:config.digest,packets,stages:runs.map(r=>r.meta)}
}

const diff=(u,v)=>[...new Set([...Object.keys(u),...Object.keys(v)])].filter(k=>!same(u[k],v[k])).sort()
export function contrast(before,after){
  const settings=diff(before.policy,after.policy)
  const sources=diff(before.policy.sources,after.policy.sources)
  const runner=diff(before.policy.code,after.policy.code)
  const config=settings.filter(k=>!['stage','weights','sidecar','schedule','sources','code'].includes(k))
  const scoring=before.archive&&after.archive?same(before.archive.scorer,after.archive.scorer):null
  return {settings,sources,runner,config,scoring}
}
