// Authenticate all source records before reading any skipped second message.
// Only SOP readings and opaque dialogue IDs leave the grading directory.
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {gunzipSync} from 'node:zlib'
import {initial} from '../../../../../../wireVM-webmeet/wireVMTools/diagram/scene.mjs'
import {messages} from '../../../../../../wireVM-webmeet/tools/simulation/rounds131/transaction.mjs'
import {editor,dependencies} from '../networks115/reference.mjs'
import {assertInput as openingInput,packets as openingPackets} from '../sketch139/io.mjs'
import {base,study,split,protocol,source,origins,schedules,own,hash,sha,digest,json,pins,
  load,store,header,document,packets,assertInput} from './io.mjs'
import {collection,ledger,shared} from './exposure.mjs'
import {targets} from './reference.mjs'

const [prior,cache,...extra]=process.argv.slice(2)
assert(prior&&cache&&!extra.length&&resolve(prior)!==resolve(cache),
  'Usage: node prepare.mjs SKETCH139_CACHE ROUNDS142_CACHE')
const labelDir=join(cache,'targets')
const c=collection(),ledgerRows=ledger(c),lexical=shared(c,ledgerRows)
const code=own('prepare.mjs','reference.mjs','exposure.mjs','../networks115/reference.mjs')
const reader='tools/simulation/contrasts74/reader.mjs'
const inputs=pins([reader,'tools/simulation/rounds131/transaction.mjs','wireVMTools/common/wires.mjs'])
for(const [key,v] of Object.entries(inputs))if(c.tools[key])assert.equal(v,c.tools[key],key)
assert.equal(inputs[reader],c.tools[reader])
const paths=join(base,'../sop-llm-dataset/datasets/common/simulation/batches/rounds131')
const read=(name,expected)=>{
  const bytes=readFileSync(join(paths,name))
  assert.equal(sha(bytes),expected,name)
  return bytes
}
const textRows=bytes=>bytes.toString().trimEnd().split('\n')
const decode=bytes=>textRows(bytes).map(JSON.parse)
const manifest=JSON.parse(read('manifest.json',c.plans))
const writers=JSON.parse(read('writers.json',c.writers))
assert.equal(writers.manifest,c.plans)
const assigned=decode(read('assignments.jsonl',writers.files['assignments.jsonl']))
const order=decode(read('order.jsonl',writers.files['order.jsonl']))
assert.equal(digest(assigned),writers.index)
assert.equal(digest(order),writers.order)
const raw=gunzipSync(read('plans.jsonl.gz',manifest.files['plans.jsonl.gz']))
assert.equal(sha(raw),writers.plans)
const plans=textRows(raw)
assert.equal(plans.length,c.attempts)
assert.equal(assigned.length,c.attempts)
assert.equal(ledgerRows.length,c.attempts)
assert.equal(order.length,c.packets.length)

function loadOrigins(){
  const dir=join(prior,'targets')
  assert.equal(hash(join(prior,'ready.json')),origins.ready)
  assert.equal(hash(join(dir,'population.json')),origins.population)
  const census=json(join(dir,'population.json'))
  assert.deepEqual(census.reader,c.reader)
  assert.deepEqual(new Set(Object.keys(census.families)),new Set(c.developmentParents))
  const bytes=readFileSync(join(dir,'openings.jsonl.gz'))
  assert.equal(sha(bytes),census.handover.compressed)
  const raw=gunzipSync(bytes)
  assert.equal(sha(raw),census.handover.raw)
  const originsById=new Map(decode(raw).filter(a=>a.eligible).map(a=>[a.id,a]))
  assert.equal(originsById.size,1996)
  const found=new Map()
  for(const i of openingPackets()){
    const proof=census.packets[i]
    assert.equal(hash(header(prior,i,'input')),proof.input)
    assert.equal(hash(header(dir,i,'grade')),proof.grade)
    const q=load(prior,i,'input'),g=load(dir,i,'grade')
    assert.equal(c.openings[i],q.meta.source)
    assert.equal(q.rows.length,g.rows.length)
    for(const [j,item] of q.rows.entries()){
      const a=originsById.get(item.id)
      if(!a)continue
      openingInput(item)
      assert.deepEqual(item.scene,initial([]))
      assert.equal(a.family,g.rows[j].family)
      assert.deepEqual(a.opening,g.rows[j].opening)
      assert(item.whole?.syntax&&g.rows[j].teacher.whole&&!found.has(a.id))
      found.set(a.id,{q:item,label:g.rows[j]})
    }
  }
  assert.equal(found.size,originsById.size)
  return found
}

const openings=loadOrigins(),families=new Set(c.developmentParents)
const counters={assigned:0,missing:0,archived:0,readRejected:0,fresh:0,freshRejected:0,
  verified:0,bothVerified:0,sharedTurns:0,sharedConversations:0}
const census={study,split,protocol,source,origins,schedules,code,inputs,dependencies,reader:c.reader,
  plans:writers.plans,ledger:c.ledger,overlap:c.overlap,lexical:c.lexicalOverlap,phrases:lexical.hits,
  publicHits:c.publicHits,priorThemeExposure:c.priorThemeExposure,teacherOverlap:c.internalOverlap,
  priorHeld:c.priorInputs.heldInputs,writer:{},family:{},counts:counters,packets:[]}
const seen=new Set(),usedOpenings=new Set(),verifiedIds=new Set()
const host=await editor()
const bump=(obj,key)=>obj[key]=(obj[key]??0)+1

function inspect(i){
  const proof=c.packets[i],name='replay/part-'+i
  const h=JSON.parse(read(name+'.json',proof.header))
  for(const [key,v] of Object.entries(proof))if(key!=='header')assert.deepEqual(h[key],v,key)
  assert(h.forced&&!h.policyInference&&!h.probe&&h.part===i&&h.records===100)
  assert.equal(h.manifest,c.plans)
  assert.equal(h.writers,c.writers)
  assert.equal(h.plans,writers.plans)
  assert.equal(h.control,c.control)
  assert.deepEqual(h.reader,c.reader)
  const {writer,campaign,writerPart,request}=h
  assert.deepEqual(order[i],{campaign,part:writerPart,request})
  const bytes=gunzipSync(read(name+'.jsonl.gz',h.compressed))
  assert.equal(sha(bytes),h.raw)
  const lines=textRows(bytes)
  assert.equal(lines.length,100)
  const records=[]
  for(const [j,line] of lines.entries()){
    const k=100*i+j,assignment=assigned[k],ledger=ledgerRows[k]
    if(!families.has(assignment.family))continue
    const p=JSON.parse(plans[k]),r=JSON.parse(line)
    const {id,opening,family,program,spec,context}=p
    assert.equal(id,'rounds131-'+String(k).padStart(5,'0'))
    assert(!seen.has(id)&&!usedOpenings.has(opening.id))
    seen.add(id)
    usedOpenings.add(opening.id)
    assert(!c.excludedParents.includes(family))
    assert.equal(parseInt(sha(family).slice(0,8),16)%5,0)
    assert.deepEqual(assignment,{id,key:program,family,campaign,part:writerPart})
    assert.equal(r.parent,family)
    assert(ledger.id===id&&ledger.role===split&&ledger.parent===family&&!ledger.quarantine)
    assert.equal(ledger.receipt,h.sourceHash)
    assert.equal(ledger.index,j)
    assert.equal(ledger.packet,i)
    assert.equal(ledger.program,program)
    assert.equal(ledger.writer,writer)
    assert.deepEqual(ledger.opening,opening)
    assert.deepEqual(ledger.origin.input,r.openingInput)
    assert.deepEqual(ledger.verified,r.verified)
    assert.deepEqual(ledger.spec,spec)
    const origin=openings.get(opening.id)
    assert(origin)
    assert.equal(c.openings[opening.packet],opening.source)
    const states=targets(host,p,origin.q,origin.label,r)
    let parts
    if(r.phase==='envelope'){
      assert(!r.say&&!r.steps.length&&r.error==='Missing writer message')
      parts=[null,null]
    }else{
      parts=messages(r.say)
      assert(parts.every(Boolean))
    }
    const followups=parts.map((text,t)=>{
      const step=r.steps[t],info=ledger.steps[t]
      assert.equal(info.id,id+'-followup-'+(t+1))
      assert.equal(info.pronoun,p.trail[t].pronoun)
      assert.equal(info.verified,!!step?.verified)
      assert.equal(info.verified,r.verified[t?'second':'first'])
      assert.deepEqual(info.input,step?.input??null)
      if(info.verified){verifiedIds.add(info.id);counters.verified++}
      const phrase=lexical.matched.get(info.id)??null
      if(phrase){
        assert.equal(phrase,info.word)
        counters.sharedTurns++
      }
      const data={uid:info.id,shared:phrase,word:info.word,teacher:info.verified,physical:info.input,
        phase:info.phase,error:step?.error??null,textHash:text?sha(text):null}
      if(!text){
        assert(!step&&!info.word)
        counters.missing++
        return {input:null,data:{...data,via:'missing'}}
      }
      assert(info.word)
      if(!step){
        assert(t===1&&r.phase==='first-execution'&&!info.attempted)
        return {fresh:text,data}
      }
      assert.equal(step.say,text)
      if(!step.reading){
        assert.equal(step.phase,'reading')
        assert.equal(step.error,'Rejected reading')
        counters.readRejected++
        return {input:{error:step.error},data:{...data,via:'archivedRejection'}}
      }
      const {say,syntax,sourceOrder}=step.reading
      assert(say===text&&syntax&&sourceOrder.length)
      counters.archived++
      return {input:{syntax,sourceOrder},data:{...data,via:'archive'}}
    })
    const shared=lexical.conversations.has(id)
    const details={id,family,writer,packet:i,index:j,program,opening,openingWriter:ledger.openingWriter,
      shared,spec,context,record:sha(line),states,verified:r.verified,openingInput:r.openingInput,
      phase:r.phase??'verified'}
    counters.assigned++
    counters.sharedConversations+=Number(shared)
    counters.bothVerified+=Number(r.verified.second)
    bump(census.writer,writer)
    bump(census.family,family)
    records.push({details,opening:origin.q.whole,followups})
  }
  return records
}

const batches=packets().map(inspect)
assert.equal(counters.assigned,1384)
assert.equal(counters.bothVerified,1319)
assert.equal(counters.verified,2653)
assert.equal(verifiedIds.size,counters.verified)
assert.equal(counters.archived,2703)
assert.equal(counters.missing,28)
assert.equal(counters.readRejected,1)
assert.equal(counters.sharedConversations,23)
assert.equal(counters.sharedTurns,23)
assert.deepEqual(new Set(Object.keys(census.family)),families)
const skipped=batches.flat().flatMap(r=>r.followups).filter(t=>t.fresh)
assert.equal(skipped.length,36)
console.log('Verified frozen boards',seen.size*3,'readings to acquire',skipped.length)

let engine
const meta={study,split,source,origins,reader:c.reader,code,inputs,protocol}
async function prepare(records,i){
  const questions=[],grades=[]
  // Cached readings may resume an interrupted preparation. Their input IDs,
  // source receipts, teacher outlines and provenance must still match.
  const prior=existsSync(header(cache,i,'input'))?load(cache,i,'input'):null
  for(const [j,{details,opening,followups}] of records.entries()){
    const {id}=details
    const row={id,opening:details.opening.id,turns:[opening]}
    const evidence=[]
    for(const [t,turn] of followups.entries()){
      let value=turn.input
      if(turn.fresh){
        if(prior){
          assert.equal(prior.rows[j].id,id)
          value=prior.rows[j].turns[t+1]
        }else{
          engine??=await import('../../../../../../wireVM-webmeet/tools/simulation/contrasts74/reader.mjs')
          assert.deepEqual(engine.readerId,c.reader)
          try{
            const {syntax,sourceOrder}=await engine.aligned(turn.fresh)
            value={syntax,sourceOrder}
          }catch(e){
            if(e.message!=='Rejected reading')throw e
            value={error:e.message}
          }
        }
        assert(value)
        turn.data.via=value.error?'freshRejected':'fresh'
        counters[turn.data.via]++
      }
      row.turns.push(value)
      evidence.push({...turn.data,reading:digest(value)})
    }
    assertInput(row)
    questions.push(row)
    grades.push({...details,turns:evidence})
  }
  const q=store(cache,i,'input',meta,questions)
  const input=hash(header(cache,i,'input'))
  const label=store(labelDir,i,'grade',{...meta,input,packet:c.packets[i].header},grades)
  census.packets.push({i,input,grade:hash(header(labelDir,i,'grade')),count:q.n,body:label.raw})
}

try{
  for(const index of packets())await prepare(batches[index],index)
}finally{await engine?.close()}
assert.equal(counters.fresh+counters.freshRejected,36)
const token=document(join(labelDir,'population.json'),census)
const ready=document(join(cache,'ready.json'),{...meta,files:census.packets.map(p=>p.input)})
console.log({counts:counters,ready,token,themes:families.size})
