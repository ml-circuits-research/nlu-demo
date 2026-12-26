// FunctionGemma for the page, from OUT.gguf and OUT.txt of wireVM-webmeet/tools/simulation/compare3/export.py: the weights
// in pieces that the host of the site takes, and build/gemma/model.json with the tools the model is shown before each request.
import {copyFile,readFile,readdir,rm,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
const hash=b=>createHash('sha256').update(b).digest('hex'),piece=48e6

export async function installLanguage({from,folder,execution,menu}){
  const weights=await readFile(from+'.gguf'),opening=await readFile(from+'.txt','utf8')
  if(!opening.startsWith('<start_of_turn>developer\n')||!opening.endsWith('<end_of_turn>\n'))throw Error('Unexpected opening of the language model')
  for(const f of await readdir(folder))if(/^toolLLM-/.test(f))await rm(join(folder,f))
  const parts=[]
  for(let i=0;i*piece<weights.length;i++){
    const bytes=weights.subarray(i*piece,(i+1)*piece),name='toolLLM-'+String(i+1).padStart(2,'0')+'.part'
    await writeFile(join(folder,name),bytes)
    parts.push({name,sha256:hash(bytes),bytes:bytes.length})
  }
  const wasm=await readFile(join(folder,'wllama.wasm'))
  const info={name:'toolLLM · modified FunctionGemma 270M',menu,execution,bytes:weights.length,sha256:hash(weights),
    limits:{languageTokens:4096,programTokens:160},opening,runtime:{name:'wllama.wasm',sha256:hash(wasm)},parts}
  await copyFile(new URL('./function-gemma.mjs',import.meta.url),join(folder,'../../function-gemma.mjs'))
  await writeFile(join(folder,'model.json'),JSON.stringify(info,null,2)+'\n')
  return info
}
