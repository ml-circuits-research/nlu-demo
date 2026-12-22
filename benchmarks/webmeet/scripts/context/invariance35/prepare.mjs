// Offline fixture compiler. Only the certified visitor readings and boards go to record.mjs.
import assert from 'node:assert/strict'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {gzipSync} from 'node:zlib'
import {basename} from 'node:path'
import {cases,board,conditions,grade} from '../clutter.mjs'
import {sha,digest,readCache,fixtures} from '../clutter-meta.mjs'
import {openModel} from '../../../../../../wireVM-webmeet/models/common/release.mjs'
import {policy} from '../../../../../../wireVM-webmeet/tools/simulation/arms.mjs'
import {readReply,closeReader,readerHash} from '../../../../../../wireVM-webmeet/tools/simulation/exchanges/reader.mjs'
import {sentences} from '../../../../../../wireVM-webmeet/models/common/training/translate.mjs'
import {request} from '../../../../../../wireVM-webmeet/wireVMTools/common/inference.mjs'
import {wireTarget} from '../../../../../../wireVM-webmeet/wireVMTools/common/policy-contract.mjs'
import {handle} from '../../../../../../wireVM-webmeet/wireVMTools/common/wires.mjs'
import {start} from '../../../../../../wireVM-webmeet/wireVMTools/diagram/scene.mjs'

const [run]=process.argv.slice(2)
assert(run&&basename(run)===run&&!run.includes('.'))
const folder=new URL('../../../cases/context/invariance35/',import.meta.url)
const out=new URL('../../../results/context/invariance35/preparation/'+run+'/',import.meta.url)
await mkdir(out,{recursive:true})
const save=(name,bytes)=>writeFile(new URL(name,out),bytes,{flag:'wx'})
const rows=bytes=>bytes.toString().trimEnd().split('\n').map(JSON.parse)
const pack=rows=>gzipSync(rows.map(r=>JSON.stringify(r)).join('\n')+'\n')
const raw=await readFile(new URL('swaps.jsonl',folder))
const unrelated=await readFile(new URL('unrelated.jsonl',folder))
assert.equal(sha(raw),'2ee60bb7212e41831f0a4c0b7880f2abcdadcded581626a3e41b24aac8843e15')
assert.equal(sha(unrelated),'2a3165da4b25d83d2bce4124fad387c9262be8114684067294019366f9755389')
const swaps=new Map(rows(raw).map(r=>[r.id,r]))
const distractors=new Map(rows(unrelated).map(r=>[r.id,r]))
assert.equal(distractors.size,300)
assert.equal(swaps.size,100)
const cache=readCache(new URL('../../../results/context/clutter/reader.jsonl',folder),
  'c07ae536d564995e7ea2d3d155fa6f271d511e70a4fb9b71026d63ee25ef4bcf')
const {runtime}=await openModel('wireVSS',{weights:false,observer:'typed'})
runtime.inputCondition='input1'
const active=await policy(runtime,'frozen')
const contract=active.lib.config

// This function operates on the previous panel's typed effect annotations only.
function direct(scene,effect){
  const locate=label=>scene.objects.find(o=>o.label===label).id
  const target=locate(effect.target)
  const value=effect.value
  const literal=v=>'literal.'+handle(v)
  switch(effect.op){
    case 'connect': return {type:'tool.draw-arrow',args:{from:target,to:locate(value)}}
    case 'rename': return {type:'tool.draw-rename',args:{target,name:literal(value)}}
    case 'grow':
    case 'shrink': return {type:'tool.draw-scale',args:{target,direction:'p.'+effect.op}}
    case 'colour':
    case 'shape': return {type:'tool.draw-set',args:{target,property:'p.'+effect.op,value:literal(value)}}
    default: throw Error('Unexpected effect in the public panel')
  }
}

function opposite(row,swap){
  const [a,b]=swap.names
  assert(a!==b&&row.labels.includes(a)&&row.labels.includes(b))
  const invert=x=>x===a?b:x===b?a:x
  // The offsets were annotated before replay. Verify exact surface spans, including repeats.
  let cursor=0,output=''
  for(const [i,j,index] of swap.spans){
    assert(i>=cursor&&i<j)
    assert.equal(row.say.slice(i,j),swap.names[index])
    output+=row.say.slice(cursor,i)+swap.names[1-index]
    cursor=j
  }
  assert.equal(output+row.say.slice(cursor),swap.say)
  assert.notEqual(row.say,swap.say)
  const labels=row.expected.flatMap(e=>e.op==='connect'?[e.target,e.value]:[e.target])
  assert(labels.includes(a)&&labels.includes(b))
  const expected=row.expected.map(e=>({...e,target:invert(e.target),value:e.op==='connect'?invert(e.value):e.value}))
  assert.notDeepEqual(expected,row.expected)
  return {invert,expected}
}

const inputs=[],goals=[],issues=[]
async function trial(id,group,arm,scene,say,syntax,expected,swap){
  const before=digest(scene)
  const calls=expected.map(e=>direct(scene,e))
  const targets=[]
  let error=null
  try{
    const tx=request(active,start(scene),sentences(syntax))
    for(const c of calls){
      targets.push(wireTarget(contract,tx.enc,c))
      await tx.step(c)
    }
    targets.push(wireTarget(contract,tx.enc,null))
    const result=await active.remember({...tx.finish(),calls,observations:tx.observations})
    assert(grade(active.host,scene,result.session.scene,expected).matches)
  }catch(e){
    error=e.message
    issues.push({id,arm,error})
  }
  assert.equal(before,digest(scene))
  inputs.push({id,arm,scene,say,syntax})
  goals.push({id,arm,group,expected,swap,calls,targets,error})
}

try{
  for(const row of cases){
    const {id,group,say,expected}=row
    const reading=cache.rows.get(id)
    assert.equal(reading.readerSha256,readerHash)
    assert(!reading.readerError&&reading.syntax)
    const scene=board(row)
    const object=distractors.get(id)
    const old=scene.objects[object.index]
    assert.equal(old.label,object.name)
    assert(old.colour==='grey'&&!say.toLowerCase().includes(object.name.toLowerCase()))
    for(const e of expected){
      assert.notEqual(e.target,old.label)
      if(e.op==='connect')assert.notEqual(e.value,old.label)
    }
    const spare=board(row,conditions[1]).objects[6]
    assert(!scene.objects.some(o=>o.id===spare.id||o.label===spare.label))
    const replace=patch=>({...scene,objects:scene.objects.map(o=>o===old?{...o,...patch}:o)})
    const variants={
      original:scene,
      rename:replace({label:spare.label}),
      colour:replace({colour:'red'}),
      order:{...scene,objects:scene.objects.slice().reverse()},
      extra:{...scene,objects:[...scene.objects,spare]}
    }
    for(const [name,current] of Object.entries(variants))
      await trial(id,group,name,current,say,reading.syntax,expected,null)
    if(swaps.has(id)){
      const swap=swaps.get(id)
      const {invert,expected:oppositeExpected}=opposite(row,swap)
      const ids=swap.names.map(label=>scene.objects.find(o=>o.label===label).id)
      const moved={...scene,objects:scene.objects.map(o=>({...o,label:invert(o.label)}))}
      const rewritten=await readReply(swap.say)
      await trial(id,group,'boardSwap',moved,say,reading.syntax,expected,ids)
      await trial(id,group,'requestSwap',scene,swap.say,rewritten,oppositeExpected,ids)
      assert.deepEqual(goals.at(-2).calls,goals.at(-1).calls)
    }
  }
  assert.equal(inputs.length,1700)
  const visitor=pack(inputs),proof=pack(goals)
  await save('inputs.jsonl.gz',visitor)
  await save('goals.jsonl.gz',proof)
  const details={...fixtures,readerHash,cache:cache.cacheSha256,menu:contract.dataset,
    script:sha(await readFile(import.meta.filename)),swaps:sha(raw),unrelated:sha(unrelated),
    inputs:sha(visitor),goals:sha(proof),count:inputs.length,issues}
  await save('check.json',JSON.stringify(details,null,2)+'\n')
  console.log(JSON.stringify({...details,issues:issues.length}))
}finally{await runtime.lib.close();await closeReader()}
