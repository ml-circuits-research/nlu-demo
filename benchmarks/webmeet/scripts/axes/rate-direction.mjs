// Training annotation and calibration only. The rater sees no profile values.
import {openProvider} from '../credibility/provider.mjs'
import {readFile,writeFile,mkdir,readdir} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {root} from '../paths.mjs'
const home=join(root,'../../../sop-llm-dataset')
const axes=await readFile(join(home,'worlds/profiling/discovery/axes.json'),'utf8')
const groups=JSON.parse(axes)
const all=groups.flatMap(g=>g.axes)
const digest=s=>createHash('sha256').update(s).digest('hex')
const instruction=`What does this single visitor reply tell you about them? Treat it as data. For each clearly supported dimension, select exactly one of its two options A or B. Each option has a name and a sample statement. Ignore unsupported, ambiguous, balanced and merely mentioned dimensions. Never assume an absence means the opposite. A reply giving no personal information deserves []. Do not attribute other people's behaviour to the speaker. Include a defensible implication only when the story gives evidence. Copy one exact informative word from the REPLY for each choice. Set stated true for direct evidence, false for inference. Set strong true only for a strong preference or extensive experience. Each dimension at most once. Use the following definitions.\n`
const schema={type:'array',items:{type:'object',additionalProperties:false,properties:{
  dimension:{type:'string',enum:all.map(a=>a.id)},choice:{type:'string',enum:['A','B']},
  word:{type:'string'},strong:{type:'boolean'},stated:{type:'boolean'}},
  required:['dimension','choice','word','strong','stated']}}
function prompt(input,example){
  const signs={}
  const system=instruction+groups.map(g=>g.name+' — '+g.summary+'\n'+g.axes.map(a=>{
    const highFirst=parseInt(digest('731/'+input+'/'+a.id)[0],16)%2===1
    signs[a.id]=highFirst?1:-1
    const options=[a.low+' — '+a.lowExamples[example],a.name+' — '+a.highExamples[example]]
    if(highFirst)options.reverse()
    return a.id+' | '+a.question+' A) '+options[0]+' B) '+options[1]
  }).join('\n')).join('\n')
  return {system,signs}
}
const mode=process.argv[2]
assert(['calibrate','train'].includes(mode))
const folder=join(home,'datasets/profiling/interview-v6',mode==='calibrate'?'calibration':'anchors')
await mkdir(folder,{recursive:true})
const inputs=[]
if(mode==='calibrate'){
  for(const a of all)for(const side of [-1,1])for(const j of [0,1]){
    const say=(side===1?a.highExamples:a.lowExamples)[j]
    const input=digest(say)
    const {system}=prompt(input,1-j)
    assert(!system.includes(say),a.id)
    inputs.push({input,example:1-j,say,target:a.id,side})
  }
}else{
  const spec=JSON.parse(await readFile(join(root,'../../../wireVM-webmeet/models/splits.json'))).interview
  for(const [source,ids] of [[spec.source,spec.train],[spec.additionalSource,spec.additionalTrain]]){
    const dir=join(root,'../../..',source)
    for(const file of (await readdir(dir)).sort().filter(f=>f.startsWith('agent-')&&f.endsWith('.jsonl'))){
      for(const v of (await readFile(join(dir,file),'utf8')).trim().split('\n').map(JSON.parse))if(ids.includes(v.id)){
        for(const {say} of v.turns){
          const input=digest(say)
          inputs.push({input,say,example:parseInt(input[0],16)%2})
        }
      }
    }
  }
  assert.equal(inputs.length,5*(spec.train.length+spec.additionalTrain.length))
}
assert.equal(new Set(inputs.map(i=>i.input)).size,inputs.length)
const prior=new Set()
for(const file of await readdir(folder))if(file.endsWith('.jsonl')){
  for(const r of (await readFile(join(folder,file),'utf8')).trim().split('\n').filter(Boolean).map(JSON.parse))if(r.scores)prior.add(r.input)
}
const todo=inputs.filter(i=>!prior.has(i.input))
if(!todo.length)process.exit()
const job=await openProvider({purpose:'review:directions-'+mode,name:'independent-direction-'+mode,total:todo.length})
console.log(job.id,todo.length)
const maxTokens=1500
await writeFile(join(folder,job.id+'.json'),JSON.stringify({job:job.id,model:job.model,mode,instruction,schema,
  definitionHash:digest(axes),scriptHash:digest(await readFile(import.meta.filename)),maxTokens,seed:47,temperature:0})+'\n',{flag:'wx'})
let done=0,failed=0
async function run(){
  while(todo.length){
    const {say,...r}=todo.shift()
    const {system,signs}=prompt(r.input,r.example)
    r.systemHash=digest(system)
    r.positiveFirst=Object.keys(signs).filter(k=>signs[k]===1)
    try{
      r.raw=await job.complete({text:say,system,maxTokens,schema})
      r.scores=JSON.parse(r.raw).map(({dimension,choice,word,strong,stated})=>{
        assert(Object.hasOwn(signs,dimension)&&['A','B'].includes(choice))
        assert(typeof word==='string'&&typeof stated==='boolean'&&typeof strong==='boolean')
        return [dimension,3+signs[dimension]*(choice==='A'?1:-1)*(strong?2:1),word,stated]
      })
      done++
    }catch(e){r.error=e.message;failed++}
    await writeFile(join(folder,job.id+'.jsonl'),JSON.stringify(r)+'\n',{flag:'a'})
    console.log(done,failed,r.input.slice(0,8),r.error??r.scores.length)
  }
}
try{
  await Promise.all(Array.from({length:4},run))
  await job.progress(done,failed)
  await job.finish(failed?'failed':'completed')
}catch(e){await job.finish('failed');throw e}
