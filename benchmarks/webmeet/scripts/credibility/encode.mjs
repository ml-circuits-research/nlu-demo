// Encode the training corpus without loading evaluation features.
import assert from 'node:assert/strict'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {join} from 'node:path'
import {parse as parseCircuit} from '../../../../docs/model-comparison/wireVMTools/common/parser.mjs'
import {reading} from '../../../../docs/model-comparison/wireVMTools/common/wires.mjs'
import {bundle,encodeCircuit} from '../../../../docs/model-comparison/models/common/encoder.mjs'
import {space} from '../../../../docs/model-comparison/models/common/space.mjs'

const [dir,name]=process.argv.slice(2)
assert.ok(['rvss','brainvss'].includes(name))
await mkdir(dir,{recursive:true})
const data=new URL('../../../../../sop-llm-dataset/datasets/profiling/discovery/axes/v3/'+name+'/',import.meta.url)
const raw=await readFile(new URL('train.jsonl',data),'utf8')
const {labels,sha256:stamp,rows:n}=JSON.parse(await readFile(new URL('manifest.json',data)))
assert.equal(createHash('sha256').update(raw).digest('hex'),stamp)
const examples=raw.trim().split('\n').map(JSON.parse)
assert.equal(n,examples.length)
const rows=examples.map(({text,signals})=>({train:true,text,signals}))
const write=(file,content)=>writeFile(join(dir,file),JSON.stringify(content)+'\n')
await write('manifest.json',{labels,rows,stamp})
const reader=name
const config={dim:1024,bins:16384,public:[],classes:[],positions:256}
const transform=space(config)
const ids=new Map(),cache=new Map(),table=[],terms=[]
const entries=examples.map(example=>{
  const sop=example[name]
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
