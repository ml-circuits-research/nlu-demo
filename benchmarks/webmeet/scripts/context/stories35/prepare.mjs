// Unscored typed replay only. The policy archives are never opened here.
import assert from 'node:assert/strict'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {basename} from 'node:path'
import {gzipSync} from 'node:zlib'
import {openModel} from '../../../../../../wireVM-webmeet/models/common/release.mjs'
import {policy} from '../../../../../../wireVM-webmeet/tools/simulation/arms.mjs'
import {sentences} from '../../../../../../wireVM-webmeet/models/common/training/translate.mjs'
import {readReply,closeReader,readerHash} from '../../../../../../wireVM-webmeet/tools/simulation/exchanges/reader.mjs'
import {request} from '../../../../../../wireVM-webmeet/wireVMTools/common/inference.mjs'
import {wireTarget} from '../../../../../../wireVM-webmeet/wireVMTools/common/policy-contract.mjs'
import {dump} from '../../../../../../wireVM-webmeet/wireVMTools/common/state.mjs'
import {cases,results,messages,messageHash,fingerprint,snapshot,fresh,thaw,lines,sha,digest} from './fixtures.mjs'
import {describe,compare} from './effects.mjs'

const [name]=process.argv.slice(2)
assert(name&&name===basename(name)&&!name.includes('.'))
const out=new URL('preparation/'+name+'/',results)
await mkdir(out,{recursive:true})
const save=(name,bytes)=>writeFile(new URL(name,out),bytes,{flag:'wx'})
const raw=await readFile(new URL('goals.jsonl',cases))
assert.equal(sha(raw),'9d6dc865463fbbf934d799b93ce5bd3e357340f302ce4e6e9c90884b9f94617e')
const goals=lines(raw)
assert.deepEqual(goals.map(g=>[g.id,g.turns.map(t=>t.id)]),messages.map(m=>[m.id,m.turns.map(t=>t.id)]))
const proof=[],readings=[],failures=[]
const info={readerHash,messageHash,goals:sha(raw),prepare:sha(await readFile(import.meta.filename)),
  effects:sha(await readFile(new URL('effects.mjs',import.meta.url))),
  fixtures:sha(await readFile(new URL('fixtures.mjs',import.meta.url))),checks:{}}

async function held(condition){
  const {runtime}=await openModel('wireVSS',{weights:false,observer:'typed'})
  runtime.inputCondition=condition
  const active=await policy(runtime,'frozen')
  const cfg=active.lib.config
  const prefixes=[]
  const check={menu:cfg.dataset,turns:0,calls:0,newReferences:0,maxPositions:0}
  info.checks[condition]=check
  try{
    for(const [s,story] of messages.entries()){
      let state=fresh()
      const placements=[]
      for(const [i,t] of story.turns.entries()){
        let step=0
        const calls=goals[s].turns[i].calls
        try{
          assert(i?calls.length>=2&&calls.length<=5:calls.length>=4&&calls.length<=10)
          const syntax=readings.find(r=>r.id===t.id).syntax
          const input=sentences(syntax)
          const decision=fingerprint(active,state,input)
          const prefix={id:t.id,sop:dump(active.host,state),history:state.interviewHistory,
            transcript:state.transcript,decision}
          if(state.interview)assert.deepEqual([...state.interview],[...active.interview.initial])
          const restored=thaw(active,JSON.parse(JSON.stringify(prefix)))
          assert.deepEqual(snapshot(active,restored),snapshot(active,state))
          assert.deepEqual(fingerprint(active,restored,input),decision)
          prefixes.push(prefix)
          const tx=request(active,state,input)
          const targets=[]
          const initialCount=tx.enc.handles.length
          for(const call of calls){
            step++
            assert(call.type.startsWith('tool.draw-'))
            const target=wireTarget(cfg,tx.enc,call)
            check.newReferences+=target.slice(2).filter(v=>v>=initialCount-1).length
            targets.push(target)
            await tx.step(call)
          }
          targets.push(wireTarget(cfg,tx.enc,null))
          check.maxPositions=Math.max(check.maxPositions,tx.enc.features.length)
          const result=await active.remember({...tx.finish(),calls,observations:tx.observations})
          assert(!result.error&&result.changed&&result.response)
          assert.equal(result.session.index,state.index+2)
          assert.equal(result.session.scene.revision,state.scene.revision+calls.length)
          const effects=describe(calls,state.scene,result.session.scene,active.host.book)
          placements.push(...effects.filter(e=>e.type==='tool.draw-place'))
          assert(compare(result.session.scene,result.session.scene,placements).coordinates)
          const row={id:t.id,before:snapshot(active,state),after:snapshot(active,result.session),
            effects,
            observationHash:digest(tx.observations),response:result.response,reply:result.presentation.text}
          if(condition==='input4'){
            assert(result.replySyntax)
            proof.push({...row,replySyntax:result.replySyntax,targets:{input4:targets}})
          }else{
            const original=proof.find(r=>r.id===t.id)
            assert.deepEqual(row.after.scene,original.after.scene)
            assert.equal(row.after.state,original.after.state)
            assert.deepEqual(row.effects,original.effects)
            assert.equal(row.observationHash,original.observationHash)
            assert.equal(row.reply,original.reply)
            original.targets.input1=targets
          }
          state=result.session
          check.turns++
          check.calls+=calls.length
        }catch(e){
          const issue={condition,id:t.id,step,call:calls[step-1],error:e.message.slice(0,1200),
            trace:e.stack.split('\n').slice(-5)}
          failures.push(issue)
          console.error(JSON.stringify(issue))
          break
        }
      }
    }
  }finally{
    await runtime.lib.close()
  }
  const bytes=gzipSync(prefixes.map(p=>JSON.stringify(p)).join('\n')+'\n')
  check.prefixes=sha(bytes)
  await save(condition+'.jsonl.gz',bytes)
}
try{
  for(const story of messages)for(const {id,say} of story.turns)readings.push({id,syntax:await readReply(say)})
  const jsonl=rows=>rows.map(r=>JSON.stringify(r)).join('\n')+'\n'
  info.readings=sha(jsonl(readings))
  await save('readings.jsonl',jsonl(readings))
  for(const c of ['input4','input1'])await held(c)
  info.proof=sha(jsonl(proof))
  await save('proof.jsonl',jsonl(proof))
  await save('check.json',JSON.stringify({...info,failures},null,2)+'\n')
  console.log(JSON.stringify({...info,failed:failures.length}))
  assert.equal(failures.length,0)
  assert.equal(proof.length,84)
}finally{await closeReader()}
