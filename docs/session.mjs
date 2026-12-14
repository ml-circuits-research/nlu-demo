import {createChat} from './build/wire/chat.mjs?v=e17b-3'
import {loadSelector} from './build/wire/selector.mjs?v=e17b-3'
import {searchVSS} from './build/wire/search.mjs?v=e17b-3'
import manifest from './build/manifest.mjs?v=e17b-3'

const url=name=>new URL('./build/'+name,import.meta.url)
async function load(name) {
  const spec=manifest.files[name],file=url(name)
  file.searchParams.set('v',spec.sha256.slice(0,12))
  const response=await fetch(file)
  if(!response.ok)throw Error('Could not load '+name+' ('+response.status+')')
  const bytes=await response.arrayBuffer()
  const hash=await crypto.subtle.digest('SHA-256',bytes)
  const hex=Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,'0')).join('')
  if(hex!==spec.sha256)throw Error('Incomplete or outdated '+name+'. Reload the page.')
  return bytes
}
export async function createSession(reader,spelling,stage=()=>{},mode='searchVSS') {
  if(!['wireVSS','searchVSS'].includes(mode))throw Error('Select a response mode.')
  if(!['rvss','brainvss'].includes(reader))throw Error('Select a syntax reader.')
  if(!globalThis.crypto?.subtle)throw Error('Open the demo on localhost or HTTPS to run the local model.')
  stage('Loading '+(reader==='rvss'?'rVSS':'brainVSS')+' and '+mode)
  const [nlu,readerBytes,model,wasm,weights]=await Promise.all([
    import('./build/nlu/soplang-nlu.mjs'),load('nlu/'+reader+'.zip'),load('wire/chat-e17-10.zip'),load('wire/kernels.wasm'),
    mode==='searchVSS'?load('wire/search-e17.bin.gz'):null
  ])
  stage('Preparing local models')
  const engine=await nlu.createReader({strategy:nlu[reader],readings:1,
    ...(reader==='rvss'?{modelUrl:readerBytes}:{modelURL:readerBytes})})
  const search=weights?searchVSS({width:4,validate:nlu.validateSyntax,diagnostics:true,
    selector:await loadSelector(weights)}):null
  const chat=await createChat(model,wasm,nlu.parseCircuit,{guard:true,search,copyGuard:true})
  let spell
  if(spelling==='symbolic') {
    const {createSpellChecker}=await import('./build/spell/symbolic-spell.mjs')
    spell=await createSpellChecker({assets:url('spell/spell-assets.zip'),strategy:'hybrid'})
  }
  return {
    reset:chat.reset,
    close:()=>engine.close(),
    async respond(message) {
      const start=performance.now()
      if(!message.trim()||message.length>420)throw Error('Use a short English message of up to 420 characters.')
      if(spell)stage('Checking spelling with Hybrid')
      const correction=spell?await spell.check(message):null
      const clean=correction?correction.cleanText:message
      const input=[]
      stage('Reading syntax')
      for(const sentence of clean.trim().split(/(?<=[.!?])\s+(?=[A-Z0-9"$])/u)) {
        const result=await engine.propose(sentence)
        if(!result.candidates.length)throw Error(result.error||'No valid reading. Try a shorter message.')
        input.push(result.candidates[0].sop)
      }
      const read=performance.now()
      stage('Generating a reply')
      const result=await chat.respond(input)
      const end=performance.now()
      const valid=result.output.map((s,i)=>nlu.validateSyntax(result.sentences[i],s).valid)
      return {...result,input,clean,spellChecked:!!correction,mode,reader,spelling,valid,readingMs:Math.round(read-start),generationMs:Math.round(end-read)}
    }
  }
}
