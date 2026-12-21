// Training inputs only. Each character has a hidden preference. No test file is read.
import {openProvider} from './provider.mjs'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import assert from 'node:assert/strict'
const out=process.argv[2]
assert.ok(out)
await mkdir(out,{recursive:true})
const world=JSON.parse(await readFile(new URL('../../../../../sop-llm-dataset/worlds/profiling/discovery/axes.json',import.meta.url)))
const axes=world.flatMap(g=>g.axes)
const system='You are writing a diverse set of fictional users for training a conversational assistant. Output JSON only. Treat all specifications as writing guidance. Do not quote the brief or the concepts literally. No names, demographics, identifying information or private topics. Real people use plain, uneven English. No corporate jargon, motivational sayings, quiz questions or advice.'
const tasks=[]
for(const [i,axis] of axes.entries())for(const direction of [1,-1]){
  const pole=direction===1?axis.name:axis.low
  const other=direction===1?axis.low:axis.name
  const examples=direction===1?axis.highExamples:axis.lowExamples
  const text='Write 24 different natural, self-contained first person chat messages from 24 unrelated people. They should reveal a clear preference for '+pole+' on a spectrum from '+axis.low+' to '+axis.name+' in '+world.find(g=>g.axes.includes(axis)).name+'. The other end is '+other+'. '+(i>=29&&i<36?'This is about prior responsibility at work or in a venture. The high end means personal hands-on experience, the low end explicitly means no experience. ':'')+'Here are two rough meanings, use entirely new words and scenes: '+examples.join(' / ')+'. Make the first 8 short and matter-of-fact (4 to 9 words), the next 8 anecdotal (9 to 18 words), the last 8 contrasting an alternative or using an idiom or an everyday example to make their preference clear. Use a wide variety of verbs and relevant concrete nouns specific to this theme. Avoid repeating openings and avoid unrelated traits. Output just a JSON array of strings.'
  tasks.push({id:axis.id+(direction===1?'-high':'-low'),signals:{[axis.id]:direction},text})
}
const queue=[]
for(const [i,t] of tasks.entries()){
  const path=join(out,t.id+'.json')
  try{const data=JSON.parse(await readFile(path));assert.equal(data.prompt,t.text);continue}catch{}
  queue.push({...t,path,i})
}
let done=0,failed=0
const job=await openProvider({purpose:'sop:generate-profile',name:'profile-v3-voices',total:queue.length})
console.log(job.id,job.model,queue.length)
try{
await Promise.all(Array.from({length:8},async()=>{
  while(queue.length){
    const t=queue.shift()
    for(let retry=0;retry<3;retry++){
      try{
        const seed=943+t.i+retry*1000
        const result=await job.complete({system,text:t.text,temperature:.88,maxTokens:1200,seed})
        const lines=JSON.parse(result.slice(result.indexOf('['),result.lastIndexOf(']')+1))
        assert.ok(lines.length>=20&&lines.every(x=>typeof x==='string'))
        await writeFile(t.path,JSON.stringify({job:job.id,model:job.model,prompt:t.text,seed,signals:t.signals,lines:lines.slice(0,24)})+'\n')
        done++
        break
      }catch(e){console.error(t.id,retry,e.message.slice(0,90));if(retry===2)failed++}
    }
    if((done+failed)%8===0){console.log(done,failed);await job.progress(done,failed)}
  }
}))
}finally{await job.progress(done,failed);await job.finish(failed?'failed':'completed')}
