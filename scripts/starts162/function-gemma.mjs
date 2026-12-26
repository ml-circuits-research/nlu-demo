// FunctionGemma 270M in this browser, through llama.cpp compiled to WebAssembly. One model for each worker. It is given
// text and writes text; models/toolLLM of the wireVM decides what is a call.
const folder=new URL('./build/gemma/',import.meta.url)
async function load({name,sha256}){
  const file=new URL(name,folder)
  file.searchParams.set('v',sha256.slice(0,12))
  const response=await fetch(file)
  if(!response.ok)throw Error('Could not load '+name+' ('+response.status+')')
  const bytes=await response.arrayBuffer(),digest=await crypto.subtle.digest('SHA-256',bytes)
  if(Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('')!==sha256)throw Error('Incomplete or outdated '+name+'. Reload the page.')
  return bytes
}
export async function loadGemma({info,stage}){
  const {languageTokens,programTokens}=info.limits
  const {Wllama}=await import('./build/gemma/wllama.mjs?v=7833cc31e2e567f5')
  const url=URL.createObjectURL(new Blob([await load(info.runtime)],{type:'application/wasm'}))
  const llm=new Wllama({default:url},{suppressNativeLog:true})
  llm.setCompat(null) // No remote CDN fallback.
  const write=(prompt,max_tokens)=>llm.createCompletion({prompt,max_tokens,temperature:0,seed:731,stream:false,cache_prompt:true,stop:['<end_function_call>']})
  try{
    const pieces=[]
    for(const [i,part] of info.parts.entries()){
      stage('Loading toolLLM '+(i+1)+' of '+info.parts.length)
      pieces.push(new Blob([await load(part)]))
    }
    const weights=new Blob(pieces)
    if(weights.size!==info.bytes)throw Error('Incomplete language model.')
    stage('Preparing FunctionGemma')
    // More than one thread needs a page isolated from other origins, which the host of the site does not offer.
    await llm.loadModel([weights],{n_ctx:languageTokens,n_threads:globalThis.crossOriginIsolated?Math.min(4,navigator.hardwareConcurrency??1):1,n_gpu_layers:0,n_batch:512})
    stage('FunctionGemma is reading the tools')
    await write(info.opening,1)
  }catch(error){await llm.exit().catch(()=>{});throw error}finally{URL.revokeObjectURL(url)}
  return {
    close:()=>llm.exit(),
    async generate(text){
      const prompt=info.opening+text,tokens=await llm.tokenize(prompt)
      if(tokens.length>languageTokens-programTokens)throw Error('This board and request exceed the model context.')
      const choice=(await write(prompt,programTokens)).choices[0]
      if(choice?.finish_reason!=='stop')throw Error('Incomplete tool call.')
      return choice.text
    }
  }
}
