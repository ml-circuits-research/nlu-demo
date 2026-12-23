// The frozen collection pins the recovered stream and writer receipts. Do
// not read an alternate submission or select only successful teacher runs.
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
import {join} from 'node:path'
import {gunzipSync} from 'node:zlib'
import {base,study,split,collection,packets,own,sha,hash,json,load,store,header} from './io.mjs'

const [out,...span]=process.argv.slice(2)
assert(out&&span.length<=3,'Usage: node prepare.mjs CACHE [first stride stop]')
const dir=join(base,'../sop-llm-dataset/datasets/common/simulation/batches/paths100')
const lock=join(base,'tests/lineage/simulation/paths100/collection.json')
assert.equal(hash(lock),collection)
const source=json(lock)
assert(source.stage==='paths100'&&source.forced&&!source.policyInference&&!source.probe)
const dev=new Set(source.developmentParents)
assert.equal(dev.size,69)
assert.equal(source.counts.development.requests,2307)
assert.equal(source.counts.development.whole,2212)
const paths=k=>join(dir,k)
const rows=s=>s.trimEnd().split('\n')
function verified(k){
  const bytes=readFileSync(paths(k))
  assert.equal(sha(bytes),source.sourceFiles[k],k)
  return bytes
}
const assigned=rows(verified('assignments.jsonl').toString()).map(JSON.parse)
const order=rows(verified('order.jsonl').toString()).map(JSON.parse)
const plans=gunzipSync(verified('plans.jsonl.gz'))
assert.equal(sha(plans),source.plans)
const records=rows(plans.toString())
assert.equal(records.length,10000)
assert.equal(assigned.length,records.length)
assert.equal(order.length,100)
assert.equal(assigned.filter(a=>dev.has(a.family)).length,2307)
for(const a of assigned){
  assert.equal(dev.has(a.family),parseInt(sha(a.family).slice(0,8),16)%5===0)
  if(dev.has(a.family))assert(!source.excludedParents.includes(a.family))
}
const readerPath='tools/simulation/contrasts74/reader.mjs'
const readerCode=hash(join(base,readerPath))
assert.equal(readerCode,source.tools[readerPath])
const code=own('prepare.mjs')
const common={study,split,collection,code,reader:source.reader,readerCode,plans:source.plans}
let engine
async function read(text,existing){
  if(!text)return {via:'missing',reading:null}
  if(existing){
    assert.equal(existing.say,text)
    const {syntax,sourceOrder}=existing
    assert(syntax&&sourceOrder?.length)
    return {via:'archive',reading:{syntax,sourceOrder}}
  }
  engine??=await import('../../../../../../wireVM-webmeet/tools/simulation/contrasts74/reader.mjs')
  assert.deepEqual(engine.readerId,source.reader)
  try{
    const {syntax,sourceOrder}=await engine.aligned(text)
    return {via:'fresh',reading:{syntax,sourceOrder}}
  }catch(e){return {via:'readingError',reading:{error:e.message}}}
}

async function prepare(index){
  const packet=source.packets[index]
  const {part,stream,writer,campaign,writerPart,request}=packet
  assert.equal(part,index)
  assert.deepEqual(order[index],{campaign,part:writerPart,request})
  assert(['replay','recovered'].includes(stream))
  assert.equal(stream==='recovered',source.recoveredPackets.includes(index))
  const path=paths(stream+'/part-'+index)
  assert.equal(hash(path+'.json'),packet.header)
  const meta=json(path+'.json')
  for(const key of ['sourceHash','claim','part','request','writer','raw','compressed','campaign','writerPart'])
    assert.equal(meta[key],packet[key],key)
  assert.equal(meta.file,packet.receipt)
  assert.deepEqual(meta.reader,source.reader)
  assert.deepEqual(meta.counts,packet.counts)
  const data=readFileSync(path+'.jsonl.gz')
  assert.equal(sha(data),packet.compressed)
  const proof={...common,writer,campaign,stream,packet:packet.header,receipt:packet.receipt,rawPacket:packet.raw}
  if(existsSync(header(out,index,'input'))){
    const input=load(out,index,'input'),grade=load(out,index,'grade')
    for(const [k,v] of Object.entries(proof))for(const t of [input,grade])assert.deepEqual(t.meta[k],v,k)
    assert.equal(input.meta.grade,grade.meta.raw)
    assert.deepEqual(input.rows.map(q=>q.id),grade.rows.map(q=>q.id))
    return
  }
  const raw=gunzipSync(data)
  assert.equal(sha(raw),packet.raw)
  const archived=rows(raw.toString())
  assert.equal(archived.length,100)
  const inputs=[],grades=[],counts={}
  for(const [offset,body] of archived.entries()){
    const position=index*100+offset
    const a=assigned[position]
    if(!dev.has(a.family))continue
    const p=JSON.parse(records[position]),r=JSON.parse(body)
    const {id,scene,focus,family,program,goals,context}=p
    assert.equal(id,'paths100-'+String(position).padStart(5,'0'))
    assert.deepEqual(a,{id,key:program,family,campaign,part:writerPart})
    assert.equal(r.id,id)
    assert.equal(r.parent,family)
    assert.equal(r.program,program)
    assert.equal(r.goals,goals.length)
    const [t]=p.trail
    assert.equal(t.effect,p.steps.at(-1).effect)
    assert.equal(t.focus,p.steps.at(-1).focus)
    assert.equal(t.proof.before,sha(JSON.stringify(scene)))
    assert.equal(program,sha(JSON.stringify([scene,focus,[t.calls]])))
    if(r.verified.whole)assert.equal(t.effect,r.whole.result.afterDigest)
    // Remove only the writer annotation. A disagreement in part count does
    // not withhold an available message from the real reader or policy.
    const pieces=typeof r.say==='string'?r.say.split('|||').map(s=>s.trim()):[]
    const text=pieces.join(' ').trim()
    const {via,reading}=await read(text,r.reading)
    counts[via]=(counts[via]??0)+1
    inputs.push({id,scene,focus,whole:reading})
    const {kind,graph,layout,traversal}=context
    const nodes=goals.flatMap(g=>g.create),styles=goals.flatMap(g=>g.styles)
    const arrows=goals.filter(g=>g.kind==='relation').map(g=>[g.from,g.to])
    const edits=nodes.length+styles.length+arrows.length
    assert.equal(edits,t.calls.filter(c=>!['tool.draw-find','tool.dialog-reply'].includes(c.type)).length)
    assert.equal(edits===0,kind==='remark')
    assert.equal(new Set(nodes).size,nodes.length)
    assert.equal(new Set(arrows.map(e=>JSON.stringify(e))).size,arrows.length)
    grades.push({id,offset,family,program,kind,graph,layout,traversal,edits,parts:goals.length,
      nodes,styles,arrows,expectedCalls:t.calls,before:t.proof.before,after:t.effect,expectedFocus:t.focus,
      via,text,authored:r.say,receipt:sha(body),partMismatch:pieces.length!==goals.length,
      teacher:r.verified,priorError:r.error??r.whole?.error})
  }
  const grade=store(out,index,'grade',proof,grades)
  store(out,index,'input',{...proof,grade:grade.raw},inputs)
  console.log(index,inputs.length,counts)
}
try{
  for(const i of packets(...span))await prepare(i)
}finally{await engine?.close()}
