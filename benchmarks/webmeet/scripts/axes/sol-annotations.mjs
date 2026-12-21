// Independent training annotations through the owner's pworker. No inference path imports this.
import assert from 'node:assert/strict'
import {readFile,writeFile,mkdir,readdir} from 'node:fs/promises'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import {root} from '../paths.mjs'
const home=join(root,'../../../sop-llm-dataset')
const work=join(home,'datasets/profiling/interview-v6')
const digest=s=>createHash('sha256').update(s).digest('hex')
const config=JSON.parse(await readFile(join(work,'calibration/job-f84c2020046f.json')))
const axes=await readFile(join(home,'worlds/profiling/discovery/axes.json'),'utf8')
assert.equal(digest(axes),config.definitionHash)
const groups=JSON.parse(axes)
const model='gpt-6.2-sol',upstream='openai-sol'
const mode=process.argv[2]
assert(['calibrate','train'].includes(mode))
const purpose='sop:profile-'+mode
const folder=join(work,mode==='calibrate'?'sol-calibration':'sol-anchors')
await mkdir(folder,{recursive:true})
const tasks=[]
if(mode==='calibrate'){
  for(const a of groups.flatMap(g=>g.axes))for(const side of [-1,1])for(const j of [0,1]){
    const say=(side===1?a.highExamples:a.lowExamples)[j]
    tasks.push({input:digest(say),say,example:1-j,target:a.id,side})
  }
}else{
  const spec=JSON.parse(await readFile(join(root,'../../../wireVM-webmeet/models/splits.json'))).interview
  for(const [source,ids] of [[spec.source,spec.train],[spec.additionalSource,spec.additionalTrain]]){
    const dir=join(root,'../../..',source)
    for(const file of (await readdir(dir)).sort().filter(f=>f.startsWith('agent-')&&f.endsWith('.jsonl'))){
      for(const v of (await readFile(join(dir,file),'utf8')).trim().split('\n').map(JSON.parse))if(ids.includes(v.id)){
        for(const {say} of v.turns){
          const input=digest(say)
          tasks.push({input,say,example:parseInt(input[0],16)%2})
        }
      }
    }
  }
  assert.equal(tasks.length,5*(spec.train.length+spec.additionalTrain.length))
}
assert.equal(new Set(tasks.map(t=>t.input)).size,tasks.length)
const prior=new Set()
for(const file of await readdir(folder))if(file.endsWith('.jsonl')){
  for(const r of (await readFile(join(folder,file),'utf8')).trim().split('\n').filter(Boolean).map(JSON.parse))if(r.scores)prior.add(r.input)
}
const queue=tasks.filter(t=>!prior.has(t.input))
if(process.argv.includes('--probe'))queue.splice(1)
if(!queue.length)process.exit()
const endpoint='http://127.0.0.1:18080'
async function send(path,body,tags={}){
  const headers={'content-type':'application/json','x-client-name':'webmeet-annotations',...tags}
  if(process.env.PWORKER_TOKEN)headers.authorization='Bearer '+process.env.PWORKER_TOKEN
  const res=await fetch(endpoint+path,{method:'POST',headers,body:JSON.stringify(body),redirect:'error',
    cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(180000)})
  const data=await res.json()
  if(!res.ok)throw Error('pworker '+res.status+' '+(data?.error?.type??'request failed')+' '+(data?.error?.code??''))
  if(path.startsWith('/u/')){
    assert.equal(res.headers.get('x-pworker-upstream'),upstream)
    assert(!res.headers.has('x-pworker-fallback')&&res.headers.get('x-pworker-cache')!=='hit')
  }
  return data
}
const control='/v1/control/jobs'
const {id}=await send(control,{kind:'external',purpose,name:'sol-profile-'+mode,total:queue.length,priority:'normal',upstreams:[upstream]})
assert.match(id,/^job-[A-Za-z0-9-]+$/)
const schema={type:'object',additionalProperties:false,properties:{observations:config.schema},required:['observations']}
const tags={'x-pworker-job':id,'x-pworker-purpose':purpose,'x-pworker-cache':'off','x-pworker-priority':'normal','x-pworker-no-fallback':'1'}
console.log(id,queue.length)
const options={model,stream:false,reasoning_effort:'low',max_completion_tokens:1500,
  response_format:{type:'json_schema',json_schema:{name:'annotations',strict:true,schema}}}
await writeFile(join(folder,id+'.json'),JSON.stringify({id,mode,upstream,purpose,options,total:queue.length,
  promptSource:config.job,definitionHash:config.definitionHash,scriptHash:digest(await readFile(import.meta.filename))})+'\n',{flag:'wx'})
let done=0,failed=0
async function run(){
  while(queue.length&&!failed){
    const {say,...r}=queue.shift()
    const signs={}
    const system=config.instruction+groups.map(g=>g.name+' — '+g.summary+'\n'+g.axes.map(a=>{
      const highFirst=parseInt(digest('731/'+r.input+'/'+a.id)[0],16)%2===1
      signs[a.id]=highFirst?1:-1
      const pair=[a.low+' — '+a.lowExamples[r.example],a.name+' — '+a.highExamples[r.example]]
      if(highFirst)pair.reverse()
      return a.id+' | '+a.question+' A) '+pair[0]+' B) '+pair[1]
    }).join('\n')).join('\n')
    if(mode==='calibrate')assert(!system.includes(say))
    r.systemHash=digest(system)
    r.positiveFirst=Object.keys(signs).filter(k=>signs[k]===1)
    try{
      const data=await send('/u/'+upstream+'/v1/chat/completions',{...options,
        messages:[{role:'system',content:system},{role:'user',content:say}]},tags)
      r.model=data.model
      r.usage=data.usage
      r.raw=data.choices?.[0]?.message?.content
      assert.equal(data.model,model)
      assert.equal(data.choices[0].finish_reason,'stop')
      r.scores=JSON.parse(r.raw).observations.map(({dimension,choice,word,strong,stated})=>{
        assert(Object.hasOwn(signs,dimension)&&['A','B'].includes(choice))
        assert(typeof word==='string'&&typeof stated==='boolean'&&typeof strong==='boolean')
        return [dimension,3+signs[dimension]*(choice==='A'?1:-1)*(strong?2:1),word,stated]
      })
      done++
    }catch(e){r.error=e.message;failed++}
    await writeFile(join(folder,id+'.jsonl'),JSON.stringify(r)+'\n',{flag:'a'})
    console.log(done,failed,r.input.slice(0,8),r.error??r.scores.length)
    if((done+failed)%10===0)await send(control+'/'+id+'/progress',{done,failed})
  }
}
try{
  await Promise.all([run(),run()])
  await send(control+'/'+id+'/progress',{done,failed})
}finally{
  await send(control+'/'+id+'/finish',{state:failed||queue.length?'failed':'completed'})
}
if(failed)process.exitCode=1
