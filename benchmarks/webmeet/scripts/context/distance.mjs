// Build or check frozen visible cases without inference. Only --prepare uses a
// model. It must be submitted through pworker with an explicit output file.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFile,writeFile,mkdir,open} from 'node:fs/promises'
import {dirname} from 'node:path'
import {pathToFileURL} from 'node:url'

const folder=new URL('../../cases/context/distance/',import.meta.url)
const sha=b=>createHash('sha256').update(b).digest('hex')
const read=name=>readFile(new URL(name,folder),'utf8')
const tables=async name=>(await read(name)).trimEnd().split('\n').map(row=>row.split('\t'))
const reader='23342f01014c631b3e9fc6275711ea44344f70e47f6b5e6bf7aa76facdc66f1c'
const lags=[1,5,20,50]
const ops=['grow','colour','connect','rename']
const operations=(op,target,value)=>({op,target,value:value==='-'?null:value})

// Each round pairs all eight candidate cards, once each, in four different tasks.
function match(index){
  const round=Math.floor(index/4),seat=(index+round)%4
  return [seat===0?7:(round+seat)%7,(round+7-seat)%7]
}

async function build(){
  const sets=JSON.parse(await read('cards.json'))
  assert.equal(new Set(Object.values(sets).flat()).size,64)
  const jobs=await tables('work.tsv')
  const tasks=[...new Set(jobs.map(r=>r[2]))]
  assert.equal(tasks.length,16)
  assert.equal(jobs.length,50)
  const work=jobs.map(([say,op,target,value],i)=>{
    assert(ops.includes(op) && say.includes(target))
    if(op==='connect')assert(tasks.includes(value) && say.includes(value))
    if(op==='colour')assert(say.includes(value))
    return {turn:i+1,say,...operations(op,target,value)}
  })
  const rows=await tables('pairs.tsv')
  assert.equal(rows.length,160)
  const cases=[]
  for(const [i,[group,template,request,op,value]] of rows.entries()){
    const number=String(i+1).padStart(3,'0')
    const pair='distance-'+number
    assert.equal(group,Object.keys(sets)[Math.floor(i/20)])
    const candidates=sets[group]
    const labels=candidates.flatMap((label,k)=>[tasks[k*2],label,tasks[k*2+1]])
    assert.equal(new Set(labels).size,24)
    assert.equal(template.split('*').length,2)
    assert.equal(template.split('~').length,2)
    assert(ops.includes(op))
    assert.equal(op==='grow',value==='-')
    assert.equal(op==='connect',labels.includes(value))
    if(op!=='grow')assert(request.includes(value))
    const span=request.match(/\[([^\[\]]+)\]/g)
    assert.equal(span?.length,1)
    const role=span[0].slice(1,-1)
    const say=request.replace(span[0],role)
    const targetFirst=template.indexOf('*')<template.indexOf('~')
    for(const [side,flip] of [['a',false],['b',true]]){
      const indices=match(i%20)
      if(flip)indices.reverse()
      // A and B always name the same two cards in the same two role slots.
      const [target,foil]=indices.map(j=>candidates[j])
      assert(!candidates.some(label=>say.includes(label)||template.includes(label)),pair)
      const cue=template.replace('*',target).replace('~',foil)
      const direct=request.replace(span[0],target)
      const id=pair+'-'+side
      const object=label=>'obj'+(labels.indexOf(label)+1)
      cases.push({id,split:'development',pair,group,labels,targetFirst,role,cue,say,direct,
        targetId:object(target),foil,foilId:object(foil),expected:operations(op,target,value)})
    }
  }
  assert.equal(new Set(cases.map(c=>c.say)).size,160)
  assert.equal(new Set(cases.map(c=>c.cue)).size,320)
  for(const op of ops){
    const subset=cases.filter(c=>c.expected.op===op)
    assert.equal(subset.length,80)
    assert.equal(subset.filter(c=>c.targetFirst).length,40)
  }
  for(const label of Object.values(sets).flat()){
    assert.equal(cases.filter(c=>c.expected.target===label).length,5)
  }
  for(let i=0;i<cases.length;i+=2){
    const a=cases[i],b=cases[i+1]
    assert.deepEqual(a.labels,b.labels)
    assert.equal(a.say,b.say)
    assert.equal(a.targetId,b.foilId)
    assert.equal(b.targetId,a.foilId)
  }
  return {cases,work}
}

export function texts(cases,work){
  const all=new Set(work.map(w=>w.say))
  for(const c of cases){
    for(const gap of lags)all.add(c.cue+' '+work[50-gap].say)
    all.add(c.say)
    all.add(c.direct)
    all.add(c.cue+' '+c.say)
  }
  return [...all]
}

export async function suite(){
  const data=await build()
  const raw=data.cases.map(c=>JSON.stringify(c)+'\n').join('')
  assert.equal(raw,await read('cases.jsonl'))
  const plan=JSON.parse(await read('registration.json'))
  for(const [file,digest] of Object.entries(plan.files))assert.equal(sha(await read(file)),digest,file)
  assert.equal(plan.reader,reader)
  assert.equal(plan.uniqueInputs,texts(data.cases,data.work).length)
  return {...data,plan}
}

async function freeze(){
  const {cases,work}=await build()
  const raw=cases.map(c=>JSON.stringify(c)+'\n').join('')
  await writeFile(new URL('cases.jsonl',folder),raw,{flag:'wx'})
  const files={}
  for(const file of ['cases.jsonl','work.tsv','cards.json','pairs.tsv','README.md'])files[file]=sha(await read(file))
  const plan={split:'visible development',author:'OpenAI Codex agent, original fictional fixture text',
    source:'Independent paired drawing task for review 16.1',seed:null,deterministic:true,reader,
    pairs:160,cases:320,lags,historyOnly:1280,repeated:1280,immediate:320,direct:320,short:320,
    uniqueInputs:texts(cases,work).length,files}
  await writeFile(new URL('registration.json',folder),JSON.stringify(plan,null,2)+'\n',{flag:'wx'})
  console.log(plan)
}

export async function readInputs(file,ordered,partial=false){
  let raw
  try{raw=await readFile(file,'utf8')}catch(e){if(!partial||e.code!=='ENOENT')throw e;raw=''}
  assert(!raw||raw.endsWith('\n'))
  const rows=raw?raw.trimEnd().split('\n').map(JSON.parse):[]
  assert(partial?rows.length<=ordered.length:rows.length===ordered.length)
  const cache=new Map()
  rows.forEach((r,i)=>{
    assert.equal(r.index,i)
    assert.equal(r.input,sha(ordered[i]))
    assert.equal(r.reader,reader)
    assert(r.syntax===null?r.error:typeof r.syntax==='string' && r.syntax.trim())
    cache.set(ordered[i],r)
  })
  return {cache,hash:sha(raw),failures:rows.filter(r=>!r.syntax).map(r=>r.index)}
}

async function prepare(file){
  assert(file,'Use --prepare OUTPUT.jsonl via pworker')
  const {cases,work}=await suite()
  const ordered=texts(cases,work)
  const {cache}=await readInputs(file,ordered,true)
  const site=new URL('../../../../docs/build/nlu/',import.meta.url)
  const bytes=await readFile(new URL('rvss.zip',site))
  assert.equal(sha(bytes),reader)
  const {sentences}=await import('../../../../../wireVM-webmeet/models/common/training/translate.mjs')
  if(cache.size<ordered.length){
    const original=globalThis.fetch
    try{
      globalThis.fetch=async url=>{
        const path=new URL(url)
        assert(path.href.startsWith(site.href))
        return new Response(await readFile(path))
      }
      const {createReader,rvss}=await import(new URL('soplang-nlu.mjs',site))
      const engine=await createReader({strategy:rvss,readings:1,modelUrl:Uint8Array.from(bytes).buffer})
      try{
        await mkdir(dirname(file),{recursive:true})
        const out=await open(file,'a')
        try{
          for(let index=cache.size;index<ordered.length;index++){
            const say=ordered[index]
            const row={index,input:sha(say),reader,syntax:null}
            try{
              const result=await engine.propose(say)
              const syntax=result.candidates?.[0]?.sop
              if(!syntax)throw Error(result.error||'No reading')
              sentences(syntax)
              row.syntax=syntax
            }catch(e){row.error=String(e?.message??e)}
            await out.writeFile(JSON.stringify(row)+'\n')
            if((index+1)%100===0)console.log(index+1,'of',ordered.length)
          }
        }finally{await out.close()}
      }finally{await engine.close()}
    }finally{globalThis.fetch=original}
  }
  const {hash,failures}=await readInputs(file,ordered)
  console.log(JSON.stringify({reader,file,hash,unique:ordered.length,attempted:ordered.length-cache.size,failures}))
}

if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  const [cmd,file]=process.argv.slice(2)
  if(cmd==='--freeze')await freeze()
  else if(cmd==='--prepare')await prepare(file)
  else if(cmd==='--check')console.log((await suite()).plan)
  else if(cmd==='--validate'){
    const {cases,work}=await build()
    console.log(cases.length,'sides,',texts(cases,work).length,'unique input strings')
  }else throw Error('Use --validate, --freeze, --check or --prepare OUTPUT.jsonl')
}
