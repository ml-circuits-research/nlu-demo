// Version 41 of the public profile diagnostic. Preserve the prepared histories
// and the original prediction loop. Supply the candidate as a verified archive.
import {basename} from 'node:path'
import {fileURLToPath} from 'node:url'
import {mkdir} from 'node:fs/promises'
import {assert,digest,hash,join,readFile,root,workspace,put} from '../../../../../../../wireVM-webmeet/tools/simulation/profile31/common.mjs'
import {opened} from '../../../../../../../wireVM-webmeet/tools/simulation/profile31/feature.mjs'
import {request} from '../../../../../../../wireVM-webmeet/wireVMTools/common/inference.mjs'
import {start,initial} from '../../../../../../../wireVM-webmeet/wireVMTools/diagram/scene.mjs'
import {wireTarget} from '../../../../../../../wireVM-webmeet/wireVMTools/common/policy-contract.mjs'
import {sentences} from '../../../../../../../wireVM-webmeet/models/common/training/translate.mjs'
import {literal} from '../../../../../../../wireVM-webmeet/tools/simulation/backward31/core.mjs'
import {ask} from '../../../../../../../wireVM-webmeet/tools/interview/observations.mjs'
import {loadCandidate} from '../../../../../../../wireVM-webmeet/tools/simulation/load.mjs'
import {closeReader,readerHash} from '../../../../../../../wireVM-webmeet/tools/simulation/exchanges/reader.mjs'

const [zip,...extra]=process.argv.slice(2)
assert(zip?.endsWith('.zip')&&!extra.length,'Specify one candidate ZIP and its adjacent JSON receipt')
const bytes=await readFile(zip.slice(0,-4)+'.json')
const meta=JSON.parse(bytes)
const key=basename(zip,'.zip'),mode=meta.mode
assert.equal(meta.name,key)
assert(['wireVSS','toolVSS'].includes(mode))
const base=fileURLToPath(new URL('../../../../results/context/mass38/',import.meta.url))
const output=join(base,'replies41')
const source=root('development')
const study={
  script:digest(await readFile(import.meta.filename)),
  reference:digest(await readFile(new URL('../replies.mjs',import.meta.url))),
  manifest:digest(bytes),
  weights:digest(await readFile(zip))
}
assert.equal(study.weights,meta.sha256)
assert.equal(study.reference,'eef14a05fb6f599607100e8239d685265cb2c85f48dfdbdb3bab68773225c08f')
const preparation=await readFile(join(base,'replies','preparation.json'))
study.preparation=digest(preparation)
assert.equal(study.preparation,'b56a3a0f923316df70b45eb01865e134442a38433b10d6c9e5a34d8fc357a434')
const expected=JSON.parse(preparation)
assert.equal(expected.study.script,study.reference)
async function original(name,pinned){
  const data=await readFile(join(source,name+'.json'))
  assert.equal(digest(data),pinned)
  study[name]=pinned
  return JSON.parse(data)
}
const {result}=await original('replies','a4dd2ca378e1f80194768bfacd002c3be2eedc1433d8145edef64f86e2828869')
const {records}=await original('syntax','cfbbb497e3b79719af6e9031231d5d8a5f5b767ae5daa8583cac2f45055e496a')
const inputs=new Map(records.map(t=>[t.key,t]))
function input(r){
  const t=inputs.get(r.key)
  assert(t&&t.reader===readerHash&&t.input===r.hash&&t.syntax)
  return sentences(t.syntax)
}
const available=[]
assert.equal(expected.study.replies,study.replies)
assert.equal(expected.study.syntax,study.syntax)
const {runtime,model}=await loadCandidate(mode,zip,available,undefined,{reusePrefix:false})
async function prepare(state,row,call){
  const tx=request(runtime,state,input(row))
  wireTarget(runtime.lib.config,tx.enc,call)
  await tx.step(call)
  const answer=await runtime.remember({...tx.finish(),calls:[call],observations:tx.observations})
  const exchange=answer.session.transcript.at(-1)
  assert(exchange.reply.length&&exchange.request.length)
  return answer
}
const states=new Map(),frames=[],recordsOut=[]
try{
  for(const item of result.filter(r=>r.axis)){
    const id=item.visitor+'/'+item.axis
    if(!states.has(id)){
      const same=result.filter(r=>r.visitor===item.visitor)
      const opener=same.find(r=>r.category==='interview')
      const draw=same.find(r=>r.category==='drawing')
      const question=opened(runtime.interview,available,item)
      const first=await prepare(start(initial([])),opener,ask)
      assert.equal(first.interviewQuestion,item.question)
      const second=await prepare(first.session,draw,{type:'tool.draw-node',args:{name:literal(draw.nodeName)}})
      assert.deepEqual(second.session.scene.objects.map(o=>o.label),[draw.nodeName])
      const group={question,exchange:first.session,interrupted:second.session}
      // A prepared opening is turn zero. A real visitor request opens at turn one.
      const turnOne=runtime.interview.execute(runtime.interview.initial,1,[],[ask])
      assert.equal(turnOne.question,item.question)
      const committed=digest(turnOne.world.toSOP())
      for(const [condition,s] of Object.entries(group)){
        assert.equal(digest(s.interview.toSOP()),condition==='question'?item.state:committed)
        assert.equal(s.interviewView.observations.length,0)
      }
      states.set(id,{group,order:[...available],committed})
      frames.push({id,opener:opener.key,drawing:draw.key,state:item.state,committed,
        question:first.interviewQuestion,ack:second.presentation.text,
        transcript:hash(second.session.transcript),board:hash(second.session.scene)})
    }
    const {group,order,committed}=states.get(id)
    available.splice(0,available.length,...order)
    const trials={}
    for(const [condition,state] of Object.entries(group)){
      assert.equal(digest(state.interview.toSOP()),condition==='question'?item.state:committed)
      const syntax=input(item)
      const {context}=request(runtime,state,syntax).enc
      assert.equal(context.condition,'input4')
      const before=hash([state.interviewView,state.transcript,state.scene])
      const row=trials[condition]={context,before}
      const p=await model.run(runtime,state,syntax)
      assert.equal(hash([state.interviewView,state.transcript,state.scene]),before)
      Object.assign(row,{calls:p.calls,decisions:p.decisions,error:p.error??null,
        observations:p.session.interviewView.observations,
        boardChanged:hash(p.session.scene)!==hash(state.scene),response:p.response??''})
    }
    recordsOut.push({key:item.key,id,axis:item.axis,trials})
  }
  assert.equal(states.size,48)
  assert.equal(recordsOut.length,144)
  const prefix=recordsOut.map(r=>({...r,trials:Object.fromEntries(
    Object.entries(r.trials).map(([k,{context,before}])=>[k,{context,before}]))}))
  const verified={frames:hash(frames),prefix:hash(prefix)}
  assert.deepEqual(expected.verified,verified)
  assert.deepEqual(expected.frames,frames)
  assert.deepEqual(expected.prefix,prefix)
  assert.equal(study.weights,digest(await readFile(zip)))
  await mkdir(output,{recursive:true})
  await put(join(output,key+'.json'),{study,verified,mode,key,records:recordsOut})
  console.log(key,study.weights,recordsOut.length,verified)
}finally{
  await runtime.lib.close()
  await closeReader()
}
