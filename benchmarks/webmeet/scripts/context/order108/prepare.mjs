// Development only. Read all assigned diagnostic messages, including those
// rejected by teacher forcing. No replay outcome decides what to score.
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {gunzipSync} from 'node:zlib'
import {registry} from '../../../../../../wireVM-webmeet/tools/simulation/rectangle108/submitted.mjs'
import {top,fold} from '../../../../../../wireVM-webmeet/tools/simulation/rectangle108/design.mjs'
import {file} from '../../../../../../wireVM-webmeet/tools/simulation/backward31/core.mjs'
import {aligned,close,readerId} from '../../../../../../wireVM-webmeet/tools/simulation/contrasts74/reader.mjs'
import {base,range,own,pins,sha,hash,json,load,store,header} from './io.mjs'

const args=process.argv.slice(2),final=args.at(-1)==='--final'
if(final)args.pop()
const [source,folder,...span]=args
assert(folder&&span.length<=3)
assert(source==='replay'||/^probe-[a-z0-9-]+$/.test(source))
const dir=resolve(folder),archives=source==='replay'?file(top+'replay'):join(base,'runs/rectangle108',source)
assert.notEqual(dir,archives)
const tools=own(['prepare.mjs','io.mjs'])
const deps=pins(['tools/simulation/rectangle108/submitted.mjs','tools/simulation/rectangle108/design.mjs',
  'tools/simulation/author38/verified-packets.mjs','tools/simulation/contrasts74/reader.mjs'])
const {plans,receipt,order,lock}=registry()
const development=plans.filter(p=>p.fold==='development')
assert.equal(development.length,2767)
assert.equal(new Set(development.map(p=>p.family)).size,69)
const writerRegistry=hash(file(top+'writers.json'))
const study={study:'order108',split:'development',source,reader:readerId,tools,deps,writerRegistry,plans:lock.sha256}

function replay(part,packet){
  const path=join(archives,'part-'+part)
  if(!packet||!existsSync(path+'.json'))return null
  const receipt=json(path+'.json'),data=readFileSync(path+'.jsonl.gz')
  const {items,...meta}=packet
  for(const [key,value] of Object.entries(meta))assert.deepEqual(receipt[key],value,key)
  assert.equal(receipt.probe,source!=='replay')
  assert(receipt.forced&&!receipt.policyInference)
  assert.deepEqual(receipt.reader,readerId)
  assert.equal(receipt.compressed,sha(data))
  const raw=gunzipSync(data)
  assert.equal(receipt.raw,sha(raw))
  const rows=raw.toString().trimEnd().split('\n').map(JSON.parse)
  assert.equal(rows.length,100)
  return {rows,header:hash(path+'.json'),raw:receipt.raw}
}

// The only transformation applied to an authored message removes the
// annotation delimiter. Never infer a goal boundary from visitor words.
function split(say){
  if(typeof say!=='string'||!say.trim())return {missing:'missingMessage'}
  const parts=say.split('|||').map(p=>p.trim())
  if(parts.length>2||parts.some(p=>!p||p.includes('||')))return {missing:'malformedSeparator'}
  return {whole:parts.join(' '),body:parts.at(-1),aside:parts.length===2?parts[0]:null}
}

async function read(text,reused){
  if(!text)return null
  let r
  if(reused){
    assert.equal(reused.say,text)
    r=reused
  }else{
    try{r=await aligned(text)}
    catch(e){return {error:e.message}}
  }
  assert(r.syntax&&r.sourceOrder?.length)
  return {syntax:r.syntax,sourceOrder:r.sourceOrder}
}

async function cache(part){
  const packet=receipt(part)
  const archive=replay(part,packet)
  const marker=header(dir,part,'input')
  const {campaign,request}=order[part]
  const proof={...study,campaign,request,writer:packet?.writer??null,packet:packet?.file??null,
    claim:packet?.claim??null,replay:archive?.header??null,replayRaw:archive?.raw??null}
  if(existsSync(marker)){
    const {meta}=load(dir,part,'input')
    for(const [key,val] of Object.entries(proof))assert.deepEqual(meta[key],val,key)
    const grade=load(dir,part,'grade')
    assert.equal(meta.grade,grade.meta.raw)
    return
  }
  if(!archive&&!final){
    console.log('Pending replay',part)
    return
  }
  const inputs=[],grades=[]
  const records=plans.slice(part*100,(part+1)*100)
  for(const [position,p] of records.entries()){
    if(p.fold!=='development')continue
    assert.equal(fold(p.family),'development')
    const prior=archive?.rows[position]
    const say=packet?.items[position]?.say
    if(prior){
      assert.equal(prior.id,p.id)
      assert.equal(prior.program,p.key)
      assert.equal(prior.fold,p.fold)
      assert.equal(prior.say,say)
    }
    const message=!packet?{missing:'missingPacket'}:!packet.items.length?{missing:'invalidPacket'}:split(say)
    const whole=await read(message.whole,prior?.reading)
    const bare=message.aside?await read(message.body):null
    const {id,scene,focus,family,kind,operation,orderCell,goal,mention}=p
    inputs.push({id,scene,focus,whole,bare})
    const [turn]=p.trail
    grades.push({id,position,family,kind,operation,orderCell,goal,mention,program:p.key,
      before:turn.proof.before,delta:turn.proof.delta,expectedFocus:turn.focus,effect:turn.effect,
      expectedCalls:turn.calls,message,readSource:prior?.reading?'replay':message.whole?'fresh':'unavailable',
      prior:prior?{verified:prior.verified,phase:prior.phase,error:prior.error}:null})
  }
  const grade=store(dir,part,'grade',proof,grades)
  const input=store(dir,part,'input',{...proof,grade:grade.raw},inputs)
  console.log(part,input.n,'available',inputs.filter(p=>p.whole?.syntax).length,
    'bare',inputs.filter(p=>p.bare?.syntax).length,'reused',grades.filter(p=>p.readSource==='replay').length)
}

try{
  for(const part of range(...span))await cache(part)
}finally{await close()}
