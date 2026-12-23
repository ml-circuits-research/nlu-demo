// Offline, weight-free handover of the archived visitor readings. Reference
// graphs and teacher receipts live in a separate directory from inputs.
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {readFileSync,existsSync} from 'node:fs'
import {gunzipSync,gzipSync} from 'node:zlib'
import {editor,reference,dependencies} from '../networks115/reference.mjs'
import {study,split,base,sha,hash,json,digest,collection,schedules,packets,store,document,save,
  inputKey,assertInput,header,own} from './io.mjs'
import {opening,reading,target,exposure} from './population.mjs'

const [cache,...extra]=process.argv.slice(2)
assert(cache&&!extra.length,'Usage: node prepare.mjs CACHE')
const origin=join(base,'../sop-llm-dataset/datasets/common/simulation/batches/sketch127')
const lineage=join(base,'tests/lineage/simulation/sketch127/collection.json')
assert.equal(hash(lineage),collection)
const source=json(lineage)
assert(source.stage==='sketch127'&&source.forced&&!source.policyInference&&!source.probe)
assert.equal(source.control,schedules.paths100)
assert.equal(source.attempts,9600)
assert.equal(source.publicHits,0)
const dev=new Set(source.developmentParents)
assert.equal(dev.size,69)
assert(source.excludedParents.every(f=>!dev.has(f)))
const read=(name,expected)=>{
  const data=readFileSync(join(origin,name))
  assert.equal(sha(data),expected,name)
  return data
}
const rows=data=>data.toString().trimEnd().split('\n')
const manifest=JSON.parse(read('manifest.json',source.plans))
const writers=JSON.parse(read('writers.json',source.writers))
assert.equal(writers.manifest,source.plans)
const assigned=rows(read('assignments.jsonl',writers.files['assignments.jsonl'])).map(JSON.parse)
const order=rows(read('order.jsonl',writers.files['order.jsonl'])).map(JSON.parse)
assert.equal(assigned.length,source.attempts)
assert.equal(order.length,source.packets.length)
assert.equal(digest(assigned),writers.index)
assert.equal(digest(order),writers.order)
const themeFamilies=new Set(assigned.map(a=>a.family))
assert.equal(themeFamilies.size,299)
for(const family of themeFamilies){
  assert.equal(dev.has(family),parseInt(sha(family).slice(0,8),16)%5===0)
  assert(!source.excludedParents.includes(family))
}
const rawPlans=gunzipSync(read('plans.jsonl.gz',manifest.files['plans.jsonl.gz']))
assert.equal(sha(rawPlans),writers.plans)
const plans=rows(rawPlans)
assert.equal(plans.length,assigned.length)
const {indexed,previous,syntax}=exposure({...source,themeFamilies})
const exposureFile=join(base,'runs/sketch127/overlap.json')
if(existsSync(exposureFile)){
  assert.equal(hash(exposureFile),source.overlap)
  const previousAudit=json(exposureFile)
  assert.equal(previousAudit.hits.length,source.publicHits)
  assert.equal(previousAudit.excludeParents.length,0)
  for(const family of dev)assert.equal(previousAudit.priorExposure[family],previous[family])
}
const readerPath='tools/simulation/contrasts74/reader.mjs'
const readerCode=hash(join(base,readerPath))
assert.equal(readerCode,source.tools[readerPath])
const sourceCode=own('prepare.mjs','population.mjs','../networks115/reference.mjs','../networks115/io.mjs')
const report={study,split,collection,schedules,reader:source.reader,readerCode,plans:writers.plans,
  sourceCode,dependencies,packets:[],assigned:0,authored:0,available:0,verified:0,phase:{},byWriter:{},
  publicHits:source.publicHits,internalOverlap:source.internalOverlap,publicLedger:source.overlap,
  syntaxIndex:indexed,syntaxOverlap:{paths100:0,sketch127Added:0},inheritedThemeRows:0,
  excludedParents:source.excludedParents,families:{}}
const host=await editor(),seen=new Set(),programs=new Set(),handover=[]
const increment=(obj,k)=>obj[k]=(obj[k]??0)+1
function observe(row,grade){
  row.assigned++
  row.authored+=Number(grade.text)
  row.available+=Number(grade.via==='archive')
  row.verified+=Number(grade.teacher.whole)
  increment(row.phase,grade.phase)
}
const bucket=()=>({assigned:0,authored:0,available:0,verified:0,phase:{}})
for(const i of packets()){
  const receipt=source.packets[i]
  const inputPath='replay/part-'+i
  const packet=JSON.parse(read(inputPath+'.json',receipt.header))
  assert(packet.forced&&!packet.policyInference&&!packet.probe&&packet.records===100)
  const {part,writerPart,campaign,writer,request}=packet
  assert.equal(part,i)
  for(const [k,v] of Object.entries(receipt))if(k!=='header')assert.deepEqual(packet[k],v,k)
  assert.deepEqual(order[i],{campaign,part:writerPart,request})
  assert.deepEqual(packet.reader,source.reader)
  assert.equal(packet.manifest,source.plans)
  assert.equal(packet.writers,source.writers)
  assert.equal(packet.plans,writers.plans)
  const raw=gunzipSync(read(inputPath+'.jsonl.gz',receipt.compressed))
  assert.equal(sha(raw),receipt.raw)
  const original=rows(raw)
  assert.equal(original.length,100)
  const inputs=[],labels=[]
  for(const [j,line] of original.entries()){
    const index=i*100+j,a=assigned[index]
    if(!dev.has(a.family))continue
    const p=JSON.parse(plans[index]),r=JSON.parse(line)
    assert.equal(p.id,'sketch127-'+String(index).padStart(5,'0'))
    assert.deepEqual(a,{id:p.id,key:p.program,family:p.family,campaign,part:writerPart})
    assert(!seen.has(p.id)&&!programs.has(p.program))
    seen.add(p.id)
    programs.add(p.program)
    const {whole,via}=reading(r)
    const q=inputKey(p.id,p.scene,p.focus,whole)
    assertInput(q)
    const overlap=whole?.syntax?syntax.get(digest(whole.syntax)):undefined
    const hit=overlap??{paths100:0,sketch127Added:0}
    for(const key of Object.keys(hit))report.syntaxOverlap[key]+=Number(hit[key]>0)
    const origin=opening(p,r,i,j,receipt.header)
    const goal=target(p,r,origin,via,hit)
    // Reuse the exact VM codec and editor from the earlier graph benchmark.
    reference(host,q,goal)
    const family=report.families[p.family]??={...bucket(),priorThemeRows:previous[p.family]??0}
    observe(report,goal)
    observe(family,goal)
    observe(report.byWriter[writer]??=bucket(),goal)
    inputs.push(q)
    labels.push(goal)
    handover.push({id:p.id,family:p.family,fold:split,opening:origin,phase:goal.phase,
      available:via==='archive',eligible:goal.teacher.whole})
  }
  const meta={study,split,collection,reader:source.reader,readerCode,sourceCode,source:receipt.header}
  store(cache,i,'input',meta,inputs)
  const input=hash(header(cache,i,'input'))
  const targets=join(cache,'targets')
  store(targets,i,'grade',{...meta,input,writer,campaign},labels)
  report.packets.push({i,input,grade:hash(header(targets,i,'grade')),writer,count:labels.length})
}
const {attempts,whole,read:available}=source.counts.development
assert.equal(report.assigned,attempts)
assert.equal(report.available,available)
assert.equal(report.verified,whole)
assert.deepEqual([report.assigned,report.authored,report.available,report.verified],[2215,2167,2156,1996])
assert.deepEqual(new Set(Object.keys(report.families)),dev)
for(const f of Object.values(report.families)){
  assert(f.verified>0)
  report.inheritedThemeRows+=f.priorThemeRows
}
assert.equal(report.inheritedThemeRows,7030)
const data=handover.map(x=>JSON.stringify(x)+'\n').join('')
report.handover={raw:sha(data),compressed:save(join(cache,'targets','openings.jsonl.gz'),gzipSync(data))}
const token=document(join(cache,'targets','population.json'),report)
const ready={study,split,collection,reader:report.reader,sourceCode,inputs:report.packets.map(r=>r.input)}
const readyHash=document(join(cache,'ready.json'),ready)
console.log({assigned:report.assigned,authored:report.authored,available,verified:whole,
  families:dev.size,phase:report.phase,syntaxOverlap:report.syntaxOverlap,token,readyHash})
