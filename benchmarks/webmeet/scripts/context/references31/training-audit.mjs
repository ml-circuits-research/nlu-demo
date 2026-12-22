// Post-hoc inspection of paired training prefixes. No candidate selection or grading.
import assert from 'node:assert/strict'
import {open,readFile,mkdir} from 'node:fs/promises'
import {isDeepStrictEqual} from 'node:util'
import {sha,digest} from '../clutter-meta.mjs'
import {loadCandidate} from '../../../../../../wireVM-webmeet/tools/simulation/load.mjs'
import {readerHash,readReply,closeReader} from '../../../../../../wireVM-webmeet/tools/simulation/exchanges/reader.mjs'
import {sentences} from '../../../../../../wireVM-webmeet/models/common/training/translate.mjs'
import {request} from '../../../../../../wireVM-webmeet/wireVMTools/common/inference.mjs'
import {wireTarget} from '../../../../../../wireVM-webmeet/wireVMTools/common/policy-contract.mjs'
import {start} from '../../../../../../wireVM-webmeet/wireVMTools/diagram/scene.mjs'
import {space} from '../../../../../../wireVM-webmeet/models/common/space.mjs'
import {bundle,constantFeatures,seed} from '../../../../../../wireVM-webmeet/models/common/encoder.mjs'
import {inputRoles,valueRoles} from '../../../../../../wireVM-webmeet/models/common/binding.mjs'
import {results} from './fixtures.mjs'

const root=new URL('../../../../../../',import.meta.url)
const raw=await readFile(new URL('sop-llm-dataset/datasets/common/simulation/batches/backward31/accepted.jsonl',root))
const lock=JSON.parse(await readFile(new URL('wireVM-webmeet/runs/fit31/overlap.json',root)))
assert.equal(sha(raw),lock.accepted)
const rows=raw.toString().trimEnd().split('\n').map(JSON.parse)
const target=new URL('training-audit/',results)
await mkdir(target,{recursive:true})
const [mode]=process.argv.slice(2)
assert(['toolVSS','wireVSS'].includes(mode))
const log=await open(new URL(mode+'.jsonl',target),'wx')
const code=sha(await readFile(import.meta.filename))
const encode=condition=>new URL('wireVM-webmeet/runs/fit31/'+condition+'.jsonl',root)
const sorted=rows=>rows.slice().sort(([r,a],[s,b])=>r-s||a-b)
const isSameWords=(a,b)=>isDeepStrictEqual(sentences(a),sentences(b))
async function recheck(t){
  try{
    const live=await readReply(t.say)
    return {original:sha(t.syntax),reread:sha(live),syntaxEqual:isSameWords(live,t.syntax)}
  }catch(e){return {original:sha(t.syntax),error:e.message}}
}

async function examine(condition){
  const archive=mode+'-'+condition+'-'+(mode==='toolVSS'?'sum':'copied')
  const path=new URL('wireVM-webmeet/models/'+mode+'/weights/candidates/exchanges-v1/'+archive+'.zip',root)
  const weights=sha(await readFile(path))
  const history=await readFile(encode(condition))
  const evidence=new Map(history.toString().trimEnd().split('\n').map(JSON.parse).map(t=>[t.id,t]))
  let first
  const trace=value=>{
    if(!first.logits){
      first.logits=digest(value.logits)
      first.scores=value.scores
    }
  }
  trace.snapshot=value=>{first.vector??=digest([...value])}
  const {runtime,model}=await loadCandidate(mode,path,undefined,trace,{reusePrefix:false})
  const cfg=runtime.lib.config, convert=space(cfg)
  const constants=constantFeatures(cfg)
  const fixed=constants.map(convert)
  const publicRoles=constants.map(valueRoles)
  const atoms=new Map()
  function fingerprint(state,reading){
    const tx=request(runtime,state,reading),{enc}=tx
    const codes=enc.features.map(convert)
    const all=fixed.concat(codes)
    const values=publicRoles.concat(enc.features.map(valueRoles))
    const start=constants.length+enc.worldCount, end=all.length-1
    const query=inputRoles(values,all,start,end)
    const links=codes.slice(enc.worldCount).flatMap(f=>f.edges)
    const wires=codes.map(({linked,edges},i)=>[enc.types[constants.length+i],linked,edges])
    const vectors=codes.map(({linked})=>[...bundle(linked,cfg.dim,atoms)])
    const dimensions=enc.handles.map((id,i)=>[id,i,enc.types[i]]).filter(t=>t[0]&&t[0].startsWith('obj'))
    const summary={codes:digest(wires),orderedAtoms:digest(wires.map(w=>w[1])),
      classes:digest(wires.map(w=>w[0])),links:digest(wires.map(w=>w[2])),
      termIDs:digest(wires.map(w=>w[1].map(a=>a[2]))),vectors:digest(vectors),
      current:digest(tx.inputWires),currentValues:digest(enc.currentValues),
      world:digest(tx.stateWires),worldCount:enc.worldCount,position:codes.length-1,
      history:enc.context.history,turns:enc.context.turns,
      objectPointers:dimensions,query:digest(query),bag:digest(sorted(query)),
      directObjectLinks:links.filter(([index])=>dimensions.some(([,id])=>id===index)).length}
    return {enc,summary,query}
  }
  async function choose(state,reading){
    first={}
    const r=await model.run(runtime,state,reading)
    assert(first.vector&&first.logits)
    const pointer=first.scores[0]
    return {session:r.session,trace:{decisions:r.decisions,error:r.error??null,calls:r.calls,
      response:r.response,visible:r.presentation?.text??null,replySyntax:r.replySyntax?sha(r.replySyntax):null,
      firstVector:first.vector,firstLogits:first.logits,
      firstArguments:pointer?digest(pointer):null}}
  }
  try{
    for(const r of rows){
      assert.equal(r.split,'train')
      if(!r.history.length||lock.excludeParents.includes(r.parent))continue
      assert.equal(r.history.length,1)
      const past=r.history[0]
      const initial={...start(past.scene),focus:past.focus??''}
      const before=sentences(past.syntax), now=sentences(r.syntax)
      const ownPrefix=await choose(initial,before)
      const actual=fingerprint(ownPrefix.session,now)
      const live=await choose(ownPrefix.session,now)

      // Replay prior training calls only for a controlled comparison with the recorded prefix.
      const tx=request(runtime,initial,before)
      for(const call of past.calls)await tx.step(call)
      const replay=await runtime.remember({...tx.finish(),calls:past.calls,observations:tx.observations})
      assert.deepEqual(replay.session.scene,r.scene)
      assert.equal(replay.session.focus,r.focus??'')
      assert.equal(replay.presentation.text,past.reply)
      const expected=fingerprint(replay.session,now)
      const forced=await choose(replay.session,now)
      const t=evidence.get(r.id)
      assert.equal(expected.summary.query,t.query)
      assert.equal(expected.summary.position,t.step)
      assert.equal(r.calls.length,1)
      const goal=wireTarget(cfg,expected.enc,r.calls[0])
      const slot=cfg.slots[goal[1]].indexOf('target')
      assert(slot>=0)
      const ptr=goal[2+slot], obj=expected.enc.handles[ptr]
      assert.equal(obj,past.calls[0].args.target)
      const legal=expected.summary.objectPointers.filter(([,index,kind])=>
        index<constants.length+goal[0]&&cfg.domain[goal[1]][slot][kind])
      const surface=r.scene.objects.find(o=>o.id===obj).label
      const answerRead=condition==='input4'?await readReply(past.reply):null
      const out={id:r.id,parent:r.parent,mode,condition,weights,code,readerHash,
        training:lock.accepted,trace:sha(history),menu:cfg.dataset,
        earlier:await recheck(past),terminal:await recheck(r),
        recordedReply:sha(past.reply),replayedReply:sha(replay.presentation.text),
        replyRead:replay.replySyntax?sha(replay.replySyntax):null,
        rereadReply:answerRead?sha(answerRead):null,goal,operation:cfg.ops[goal[1]],slot,
        legal,object:obj,address:ptr,kind:cfg.classes[expected.enc.types[ptr]],
        nameInQuery:expected.query.some(([_,value])=>seed('v'+surface)===value),
        expected:expected.summary,actual:actual.summary,
        teacherDecision:forced.trace,actualDecision:live.trace,prefix:ownPrefix.trace,
        sameCalls:isDeepStrictEqual(ownPrefix.trace.calls,past.calls),
        sameReply:ownPrefix.trace.visible===past.reply,
        sameWorld:actual.summary.world===expected.summary.world,
        sameCodes:actual.summary.codes===expected.summary.codes,
        teacherEffect:!forced.trace.error&&isDeepStrictEqual(forced.session.scene,r.after),
        actualEffect:!live.trace.error&&isDeepStrictEqual(live.session.scene,r.after)}
      await log.writeFile(JSON.stringify(out)+'\n')
    }
  }finally{await runtime.lib.close()}
  console.log(mode,condition,'done')
}
try{for(const condition of ['input1','input5','input4'])await examine(condition)}
finally{await log.close();await closeReader()}
