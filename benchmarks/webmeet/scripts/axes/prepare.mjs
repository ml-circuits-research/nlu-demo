// Reproducible matched examples for the axis experiment. Only the MiniLM arm receives text.
import {root,siteDir} from '../paths.mjs'
import assert from 'node:assert/strict'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {join} from 'node:path'
import {axes,samples,sentiment,controls} from './axis-examples.mjs'
import {parse as parseCircuit} from '../../../../docs/model-comparison/wireVMTools/common/parser.mjs'
import {reading} from '../../../../docs/model-comparison/wireVMTools/common/wires.mjs'
import {bundle,encodeCircuit} from '../../../../docs/model-comparison/models/common/encoder.mjs'
import {space} from '../../../../docs/model-comparison/models/common/space.mjs'
import {sentenceEncoder} from '../../../../docs/model-comparison/models/profiling/encoder.mjs'
const dir=process.argv[2]
assert.ok(dir,'Choose a work directory')
await mkdir(dir,{recursive:true})
const read=p=>readFile(join(root,p),'utf8')
const write=(name,data)=>writeFile(join(dir,name),JSON.stringify(data)+'\n')
const digest=data=>createHash('sha256').update(data).digest('hex')
const jsonl=v=>v.map(x=>JSON.stringify(x)).join('\n')
const lines=s=>s.trim().split('\n').map(JSON.parse)
const sources={training:jsonl(samples),sentiment:jsonl(sentiment),controls:jsonl(controls),
  holdout:await read('cases/axes/holdout.json'),scope:await read('cases/axes/scope.json'),contrasts:await read('cases/axes/contrasts.json')}
for(const suite of ['challenge','unseen','reserve','discovery','mixed'])sources[suite]=await read('cases/conversations/'+suite+'.jsonl')
sources.fresh=await read('cases/axes/fresh.jsonl')
if(process.env.AXES_VERSION==='v2')sources.stories=await read('../../../sop-llm-dataset/datasets/profiling/discovery/axes/v2/stories.jsonl')
const labels=axes.map(a=>a.id)
const rows=[]
const signed=(axis,v)=>v<0?'-'+axis:axis
for(const [suite,data] of Object.entries(sources)){
  const keys=['training','sentiment','controls','stories']
  const train=keys.includes(suite)
  const add=(id,j,text,target,ignore=[])=>{
    const signals=Object.fromEntries(target.map(key=>[key.replace(/^-/u,''),key.startsWith('-')?-1:1]))
    for(const key of ignore)signals[key]=0
    for(const key in signals)assert.ok(labels.includes(key),key)
    rows.push({suite,id,j,text,signals,train})
  }
  if(suite==='stories')lines(data).forEach(({text,signals},i)=>{
    assert.ok(Object.entries(signals).every(([axis,v])=>labels.includes(axis)&&[1,-1].includes(v)))
    add(i,0,text,Object.entries(signals).map(([k,v])=>signed(k,v)))
  })
  else if(suite==='contrasts')JSON.parse(data).forEach(([axis,y,n],i)=>{add(i,0,y,[axis]);add(i,1,n,['-'+axis])})
  else if(suite==='holdout')JSON.parse(data).forEach(([targets,text],i)=>add(i,0,text,targets?targets.split(','):[]))
  else if(suite==='scope')JSON.parse(data).forEach(([,text,targets],i)=>{
    const entries=Object.entries(targets)
    add(i,0,text,entries.filter(([,v])=>v).map(([k,v])=>signed(k,v)),entries.filter(([,v])=>!v).map(([k])=>k))
  })
  else for(const {id,turns} of lines(data))turns.forEach(({say,signals,stop,quiet,skip},j)=>{
    if(train)add(id,j,say,suite==='controls'?[]:[signed(id.slice(0,-1),id.endsWith('-')?-1:1)])
    else if(signals||stop||skip||quiet||suite==='mixed')add(id,j,say,signals??[])
  })
}
// Remove collisions from training only. Do not drop difficult test cases.
const key=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()
const test=new Set(rows.filter(r=>!r.train).map(r=>key(r.text)))
const seen=new Set()
for(const row of rows.filter(r=>r.train)){
  const k=key(row.text)
  if(test.has(k))row.omit='test overlap'
  else if(seen.has(k))row.omit='duplicate'
  seen.add(k)
}
// Keep matched training rows only. Missing readings on the test side count as failures.
if(sources.stories){
  for(const reader of ['vsa2k2hmm-d22seg-e1','v24-ka-c24-slim']){
    const [header,...cases]=lines(await read('results/syntax/'+reader+'/stories.jsonl'))
    assert.equal(header.caseSHA,digest(sources.stories))
    for(const r of rows)if(r.suite==='stories'&&!cases[r.id].turns[0])r.omit='no shared reading'
  }
}
const stamp=digest(JSON.stringify(rows))
await write('manifest.json',{labels,rows,stamp})
console.log('Examples',rows.length,stamp)
if(process.argv[3]==='mini'){
  const asset=async path=>Uint8Array.from(await readFile(join(siteDir,'model-comparison',path))).buffer
  const embed=await sentenceEncoder(await asset('models/profiling/weights/encoder.zip'),await asset('build/kernels.wasm'))
  const values=new Float32Array(rows.length*384)
  rows.forEach((r,i)=>values.set(embed(r.text),384*i))
  await writeFile(join(dir,'mini.f32'),new Uint8Array(values.buffer))
  await write('mini.json',{stamp})
}else{
  const config={dim:1024,bins:16384,public:[],classes:[],positions:256}
  const transform=space(config)
  for(const [name,reader] of [['rvss','vsa2k2hmm-d22seg-e1'],['brainvss','v24-ka-c24-slim']]){
    if(process.argv[3]&&process.argv[3]!==name)continue
    const map=new Map(),ids=new Map(),cache=new Map(),table=[],terms=[]
    for(const [suite,data] of Object.entries(sources)){
      const [meta,...cs]=lines(await read('results/syntax/'+reader+'/'+suite+'.jsonl'))
      assert.equal(meta.caseSHA,digest(data))
      assert.equal(meta.reader,reader)
      for(const c of cs)map.set(suite+'/'+c.id,c.turns)
    }
    const entries=rows.map(({suite,id,j})=>{
      const sop=map.get(suite+'/'+id)[j]
      assert.notEqual(sop,undefined)
      if(!sop)return null
      const wires=reading(s=>parseCircuit(s,{ordered:true}).map(w=>({...w,slots:w.slots??[]})),sop)
      if(!wires.length||wires.length>=256)return null
      // Preserve negation, role, position and edge identity. Normalize case only on string slots.
      for(const w of wires)for(const slot of w.slots)if(slot[1]==='str')slot[2]=slot[2].toLowerCase()
      const features=encodeCircuit(config,[],wires).features.map(transform)
      const graph=[]
      const sequence=features.map(({linked,edges},i)=>{
        for(const [dest,role] of edges)graph.push([i,dest,role])
        const k=JSON.stringify(linked)
        if(!ids.has(k)){
          ids.set(k,ids.size)
          const vec=bundle(linked,config.dim,cache)
          assert.ok(linked.length<128)
          table.push(Buffer.from(Int8Array.from(vec).buffer))
          terms.push(linked.map(p=>p[2]))
        }
        return ids.get(k)
      })
      return {sequence,graph}
    })
    await writeFile(join(dir,name+'.i8'),Buffer.concat(table))
    await write(name+'.json',{reader,stamp,entries,terms})
    console.log(name,table.length,'unique wires,',entries.filter(x=>!x).length,'no reading')
  }
}
