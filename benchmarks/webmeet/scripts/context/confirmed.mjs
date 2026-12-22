// Join two independent, blinded readings without loading predictions.
import {createHash} from 'node:crypto'
import {readFile,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {dataset} from '../../../../../wireVM-webmeet/models/common/release.mjs'
import {prompt,parse} from '../../../../../wireVM-webmeet/tools/simulation/tables/check.mjs'
const dest=fileURLToPath(new URL('../../cases/context/verification/',import.meta.url))
const sha=b=>createHash('sha256').update(b).digest('hex')
const hash=v=>sha(JSON.stringify(v))
const json=async f=>JSON.parse(await readFile(join(dest,f)))
const lines=async f=>(await readFile(join(dest,f),'utf8')).trim().split('\n').map(JSON.parse)
const folder=join(dataset,'datasets/profiling/interview-v6/development')
const source=async f=>(await readFile(join(folder,f+'.jsonl'),'utf8')).trim().split('\n').map(JSON.parse)
const questions=await source('balanced')
const authors=(await Promise.all(['dev-a','dev-b','dev-c'].map(source))).flat()
const order=await lines('order.jsonl')
const opus=await json('opus/registration.json')
const sol=await json('sol/rate.job.json')
assert.equal(sol.model,'gpt-6.2-sol')
assert.equal(opus.model,'claude-opus-5-5')
assert.equal(opus.code,sha(await readFile(new URL('verify-development.mjs',import.meta.url))))
assert.equal(opus.order,'19abd40c462fad419bb4664043c2a327af199295a71acf051265eaaee2b21ef7')
assert.equal(sha(await readFile(join(dest,'order.jsonl'))),opus.order)
const byKey=(rows,key)=>{
  const values=new Map(rows.map(r=>[r[key],r]))
  assert.equal(values.size,rows.length)
  return values
}
const sheet=byKey(questions,'id'),answers=byKey(authors,'id')
const official=order.map(r=>sheet.get(r.visitor).turns[r.turn-1])
const inputs=order.map(({visitor,turn,key,input,axis},i)=>{
  const reply=answers.get(visitor).answers[turn-1]
  const {question}=official[i]
  assert(sha(reply)===input&&hash([question,reply])===key&&official[i].axis===axis)
  return {question,reply,id:axis}
})
assert.equal(order.length,540)
assert.equal(hash(inputs),sol.input)
assert.equal(hash(inputs),opus.inputs)
const solRows=await lines('sol/scores.jsonl')
const logs=byKey(await lines('sol/'+sol.id+'.jsonl'),'start')
const confirmations=byKey(await lines('opus/results.jsonl'),'start')
const opusLogs=byKey(await lines('opus/'+opus.id+'.reader.jsonl'),'visitor')
assert.equal(solRows.length,540)
assert(logs.size===68&&confirmations.size===68&&opusLogs.size===68)
const output=[]
for(let start=0;start<540;start+=8){
  const block=inputs.slice(start,start+8).map(({id,question,reply},j)=>({
    i:start+j,key:order[start+j].key,axes:[id],question,reply}))
  const keys=block.map(r=>r.key)
  const log=logs.get(start)
  assert.deepEqual(keys,log.keys)
  assert.deepEqual(solRows.slice(start,start+8),log.rows)
  let payload
  if(!log.error){
    const res=JSON.parse(log.response)
    assert(log.status===200&&log.upstream===sol.upstream&&!log.fallback&&log.cache!=='hit')
    assert.equal(res.model,sol.model)
    assert.equal(res.choices[0].message.content,log.raw)
    payload=JSON.parse(log.raw)
  }
  const second=confirmations.get(start)
  const {request,codes}=prompt(block,start)
  assert.deepEqual(codes,second.codes)
  assert.deepEqual(second.keys,keys)
  const rec=opusLogs.get('block-'+start)
  const body={model:opus.model,system:request.system,messages:[{role:'user',content:request.text}],
    max_tokens:opus.cap,stream:false,...opus.options}
  assert.equal(hash(body),rec.request)
  if(!second.error){
    assert(rec.model===opus.model&&rec.stop==='end_turn')
    assert.deepEqual(parse(rec.raw,block,codes),second.rows)
  }
  for(const [j,{i,key}] of block.entries()){
    const entry=order[i],label=solRows[i],axis=entry.axis
    assert(label.i===i&&label.key===key)
    let a=null,b=null
    if(!label.failed){
      const {choice}=payload['r'+j].asked
      const sign=parseInt(sha('731/table/'+hash(keys)+'/'+axis)[0],16)%2?1:-1
      assert.equal(log.signs[axis],sign)
      assert(['A','B','unknown'].includes(choice))
      a=choice==='unknown'?0:choice==='A'?sign:-sign
      assert.equal(label.scores[0][0],axis)
      assert.equal(label.scores[0][1]===null?0:Math.sign(label.scores[0][1]-3),a)
    }
    if(!second.error){
      const [target,value]=second.rows[j].directions[0]
      assert.equal(target,axis)
      b=value??0
    }
    const answer=official[i].direction
    const result=a===null||b===null?'readFailure':a!==b?'disagree':a===0?'abstain':
      a===answer?'confirmed':'contradicted'
    output.push({...entry,author:answer,sol:a,opus:b,result})
  }
}
assert.equal(output.length,540)
const target=join(dest,'confirmed.jsonl')
const data=output.map(r=>JSON.stringify(r)+'\n').join('')
if(process.argv.includes('--check'))assert.equal(data,await readFile(target,'utf8'))
else await writeFile(target,data,{flag:'wx'})
console.log(sha(data),Object.fromEntries(Object.entries(Object.groupBy(output,r=>r.result)).map(([k,r])=>[k,r.length])))
