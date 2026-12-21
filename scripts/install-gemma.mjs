// Import an already adapted, quantized model. Never download a checkpoint at build or inference time.
import {copyFile,mkdir,readFile,writeFile,rename,rm} from 'node:fs/promises'
import {resolve} from 'node:path'
import {createHash} from 'node:crypto'
const root=resolve(import.meta.dirname,'..')
const [dist,source]=process.argv.slice(2)
if(!dist||!source)throw Error('Pass the GGUF distribution directory and the installed @wllama/wllama directory')
const target=resolve(root,'docs/build/gemma')
if(!process.argv[4])throw Error('Supply the archived editor release directory as the third argument')
const vm=resolve(process.argv[4])
const info=JSON.parse(await readFile(resolve(dist,'model.json')))
const sha256=b=>createHash('sha256').update(b).digest('hex')
const json=async name=>JSON.parse(await readFile(name,'utf8'))
const vendor=await json(resolve(source,'package.json'))
if(vendor.name!=='@wllama/wllama'||vendor.version!=='4.1.0')throw Error('Use @wllama/wllama 4.1.0')
if(info.dataset!==(await json(resolve(vm,'release.json'))).dataset)throw Error('Editor dataset mismatch')
if(!info.parts.length||info.parts.some((a,i)=>a.name!=='toolLLM-'+String(i+1).padStart(2,'0')+'.zip'))
  throw Error('Invalid part list')
const staging=resolve(root,'docs/build/gemma-next')
await mkdir(staging,{recursive:false})
try{
  for(const part of info.parts){
    const b=await readFile(resolve(dist,part.name))
    if(sha256(b)!==part.sha256||b.length!==part.bytes)throw Error('Incomplete model segment')
    await writeFile(resolve(staging,part.name),b)
  }
  for(const name of ['Notice.txt','Terms.txt','Prohibited-Use.txt'])
    await copyFile(resolve(vm,'toolLLM',name),resolve(staging,name))
  for(const [from,to] of [['esm/wasm/wllama.wasm','wllama.wasm'],['esm/index.min.js','wllama.mjs'],['LICENCE','wllama.LICENSE']])
    await copyFile(resolve(source,from),resolve(staging,to))
  await copyFile(resolve(root,'../local-llm/llama.cpp/LICENSE'),resolve(staging,'llama.cpp.LICENSE'))
  await writeFile(resolve(staging,'model.json'),JSON.stringify(info,null,2)+'\n')
  await rm(target,{recursive:true,force:true})
  await rename(staging,target)
}finally{await rm(staging,{recursive:true,force:true})}
console.log(info.name,info.sha256,info.parts.reduce((s,f)=>s+f.bytes,0),'bytes')
