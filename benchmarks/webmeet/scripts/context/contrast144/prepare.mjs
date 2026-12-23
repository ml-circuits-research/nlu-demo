// A weight-free handover. Read complete recorded visitor syntax once. Keep
// assignments, teacher failures, typed targets and pairing outside inputs.
import assert from 'node:assert/strict'
import {join,resolve} from 'node:path'
import {gunzipSync} from 'node:zlib'
import {readFileSync} from 'node:fs'
import {validatePlan} from '../../../../../../wireVM-webmeet/tools/simulation/contrast138/verify.mjs'
import {reference} from '../order108/grade.mjs'
import {collection,protocol,menu,schedules,base,study,split,packets,own,sha,hash,json,digest,
  header,store,assertInput,document} from './io.mjs'

const [out,...extra]=process.argv.slice(2)
assert(out&&!extra.length,'Usage: node prepare.mjs NEW_ROOT')
const origin=join(base,'../sop-llm-dataset/datasets/common/simulation/batches/contrast138')
const lineage=join(base,'tests/lineage/simulation/contrast138')
const inputs=join(out,'inputs'),targets=join(out,'targets')
for(const path of [origin,lineage])assert.notEqual(resolve(path),resolve(out))
const code=own('PROTOCOL.md','prepare.mjs','../order108/grade.mjs')
assert.equal(code['PROTOCOL.md'],protocol)
function checked(folder,name,digest){
  const bytes=readFileSync(join(folder,name))
  assert.equal(sha(bytes),digest,name)
  return bytes
}
const lines=bytes=>bytes.toString().trimEnd().split('\n').map(JSON.parse)
const source=JSON.parse(checked(lineage,'collection.json',collection))
assert(source.stage==='contrast138'&&!source.probe&&source.forced&&!source.policyInference)
assert.equal(source.parent,'repair112')
assert.equal(source.control,schedules.repair112)
assert.equal(source.attempts,6000)
assert.equal(source.pairs.development.assigned,692)
for(const [key,value] of Object.entries(schedules))
  assert.equal(hash(join(base,'tests/lineage/simulation',key,'schedule.json')),value)
for(const k of ['tools/simulation/contrast138/verify.mjs','tools/simulation/contrasts74/reader.mjs'])
  assert.equal(hash(join(base,k)),source.tools[k],k)
const readerCode=source.tools['tools/simulation/contrasts74/reader.mjs']
const manifest=JSON.parse(checked(origin,'manifest.json',source.plans))
const writers=JSON.parse(checked(origin,'writers.json',source.writers))
assert(manifest.forced&&!manifest.policyInference&&!manifest.preview)
assert.equal(writers.manifest,source.plans)
const assigned=lines(checked(origin,'assignments.jsonl',writers.files['assignments.jsonl']))
const order=lines(checked(origin,'order.jsonl',writers.files['order.jsonl']))
assert.equal(digest(assigned),writers.index)
assert.equal(digest(order),writers.order)
const raw=gunzipSync(checked(origin,'plans.jsonl.gz',manifest.files['plans.jsonl.gz']))
assert.equal(sha(raw),writers.plans)
const plans=raw.toString().trimEnd().split('\n')
const ledger=lines(gunzipSync(checked(lineage,'ledger.jsonl.gz',source.ledger)))
const pairs=lines(gunzipSync(checked(lineage,'pairs.jsonl.gz',source.pairLedger))).filter(p=>p.fold===split)
const overlap=gunzipSync(readFileSync(join(lineage,'overlap.json.gz')))
assert.equal(sha(overlap),source.overlap)
const audit=JSON.parse(overlap)
for(const key of ['priorInputs','priorWords','priorThemeExposure','lexicalOverlap','internalOverlap'])
  assert.deepEqual(audit[key],source[key])
assert.equal(audit.hits.length,source.publicHits)
assert.equal(pairs.length,692)
assert.equal(pairs.filter(p=>p.eitherQuarantined).length,40)
assert.equal(pairs.filter(p=>p.both).length,663)
assert.equal(order.length,60)
for(const a of [plans,ledger,assigned])assert.equal(a.length,6000)
const families=new Set(source.developmentParents),byId=new Map(ledger.map(l=>[l.id,l]))
assert.equal(families.size,69)
assert.equal(byId.size,6000)
const enrolled=new Set()
for(const p of pairs){
  const a=byId.get(p.edit),b=byId.get(p.remark)
  assert(a.kind==='edit'&&b.kind==='remark'&&a.pair===p.pair&&b.pair===p.pair)
  assert(a.twin===b.id&&b.twin===a.id&&a.parent!==b.parent&&a.board!==b.board)
  for(const field of ['operation','writer','orderCell','references','category','aside','question','packet'])
    assert.equal(a[field],b[field],field)
  assert.equal(p.eitherQuarantined,a.quarantine||b.quarantine)
  assert.equal(p.both,a.verified.whole&&b.verified.whole)
  for(const l of [a,b]){
    assert(l.fold===split&&!l.retained&&families.has(l.parent))
    assert(!enrolled.has(l.id))
    enrolled.add(l.id)
  }
}
assert.equal(ledger.filter(l=>l.fold===split).length,enrolled.size)
const retained=ledger.filter(l=>l.retained)
assert.equal(retained.length,source.counts.train.whole)
assert(retained.every(l=>l.role==='train'&&!families.has(l.parent)&&l.input?.sha256))
function index(items,field){
  const map=new Map()
  for(const l of items){
    const key=field(l)
    assert(key)
    if(!map.has(key))map.set(key,[])
    map.get(key).push(l.id)
  }
  return key=>map.get(key)??[]
}
const exact=index(retained,l=>l.text),normalized=index(retained,l=>l.word)
const physical=index(retained,l=>l.input.sha256)
function exposure(l){
  const older=source.priorWords.hits.filter(x=>x.matches.includes(l.id))
  for(const a of older)assert.equal(a.hash,l.text)
  const prefix=source.priorInputs.hits.filter(x=>x.current===l.id)
  for(const a of prefix)assert.equal(a.hash,l.input.sha256)
  return {public:audit.hits.filter(x=>x.id===l.id),priorText:older,
    retainedText:exact(l.text),retainedNormalized:normalized(l.word),
    priorPhysical:prefix,retainedPhysical:physical(l.input.sha256),
    priorThemeRows:source.priorThemeExposure.byFamily[l.parent]??0}
}
const common={study,split,collection,protocol,reader:source.reader,readerCode}
const census={...common,code,schedules,pairs:pairs.length,assigned:enrolled.size,
  families:families.size,priorRows:source.priorInputs.scanned,priorTexts:source.priorWords.known,
  retained:retained.length,priorThemeExposure:source.priorThemeExposure,
  ledger:source.ledger,pairLedger:source.pairLedger,overlap:source.overlap,
  assignment:source.plans,writers:source.writers,packets:[]}
const seen=new Set()
for(const i of packets()){
  const meta=source.packets[i],path='replay/part-'+i
  const h=JSON.parse(checked(origin,path+'.json',meta.header))
  assert(h.part===i&&h.forced&&!h.policyInference&&!h.probe&&h.records===100)
  for(const key of ['file','claim','writer','request','sourceHash','raw','compressed'])
    assert.equal(h[key],meta[key],key)
  assert.equal(h.menu,menu)
  assert.equal(h.request,order[i].request)
  assert.deepEqual(h.reader,source.reader)
  const data=gunzipSync(checked(origin,path+'.jsonl.gz',meta.compressed))
  assert.equal(sha(data),meta.raw)
  const replays=lines(data)
  assert.equal(replays.length,100)
  const questions=[],labels=[]
  for(const [j,r] of replays.entries()){
    const k=i*100+j,l=ledger[k],a=assigned[k]
    assert(l.packet===i&&l.index===j&&l.id===r.id&&l.id===a.id)
    assert.equal(l.fold,r.fold)
    assert.equal(l.writer,h.writer)
    assert.equal(l.program,a.key)
    assert.equal(l.retained,l.role==='train'&&l.verified.whole)
    if(!enrolled.has(l.id))continue
    assert(!seen.has(l.id))
    seen.add(l.id)
    const p=JSON.parse(plans[k])
    validatePlan(p)
    assert.equal(p.id,l.id)
    assert.equal(p.pair,l.pair)
    assert.equal(p.twin,l.twin)
    assert.equal(p.key,l.program)
    assert.equal(p.family,l.parent)
    assert.equal(p.fold,split)
    assert.equal(p.kind,l.kind)
    assert.equal(digest(p.scene),l.board)
    assert.deepEqual(l.verified,r.verified)
    assert.deepEqual(l.input,r.input)
    assert.equal(l.error,r.error??null)
    assert.equal(l.phase,r.phase??null)
    assert.equal(sha(r.say),l.authored)
    const parts=r.say.split('|||').map(s=>s.trim())
    const text=parts.join(' ')
    assert.equal(sha(text),l.text)
    assert.equal(r.reading.say,text)
    const {id,scene,focus,family,kind,operation,orderCell,goal,mention}=p
    const {syntax,sourceOrder}=r.reading
    const q={id,scene,focus,whole:{syntax,sourceOrder}}
    assertInput(q)
    questions.push(q)
    const [turn]=p.trail
    const t={id,family,kind,operation,orderCell,goal,mention,program:p.key,
      before:turn.proof.before,delta:turn.proof.delta,expectedFocus:turn.focus,effect:turn.effect,
      expectedCalls:turn.calls,message:{whole:text,body:parts.at(-1),aside:parts.length===2?parts[0]:null},
      provenance:l,exposure:exposure(l),anchors:r.mentions.items}
    reference(q,t)
    labels.push(t)
  }
  const q=store(inputs,i,'input',common,questions)
  const input=hash(header(inputs,i,'input'))
  const p=store(targets,i,'grade',{...common,replay:meta.header,input},labels)
  census.packets.push({index:i,input,grade:hash(header(targets,i,'grade')),n:q.n,
    replay:meta.header,questions:q.raw,targets:p.raw})
}
assert.deepEqual(seen,enrolled)
const population=document(join(targets,'population.json'),census)
const ready=document(join(inputs,'ready.json'),{...common,schedules,count:seen.size,
  inputs:census.packets.map(p=>p.input)})
console.log(JSON.stringify({ready,population,assignments:seen.size,pairs:pairs.length}))
