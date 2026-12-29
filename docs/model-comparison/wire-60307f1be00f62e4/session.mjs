import manifest from './build/manifest.mjs?v=de6b2187aea69fae'

const url=name=>new URL('../../build/'+name,import.meta.url)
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
export async function createSession(reader,spelling,stage=()=>{},mode='toolVSS',api,limits) {
  const external=mode==='apiLLM'
  if(!['toolVSS','wireVSS','textVSA','toolLLM'].includes(mode)&&!(external&&manifest.active))throw Error('Select a response mode.')
  if(!['rvss','brainvss'].includes(reader))throw Error('Select a syntax reader.')
  if(!globalThis.crypto?.subtle)throw Error('Open the demo on localhost or HTTPS to run the local model.')
  const seed=[['Client','blue'],['API','teal'],['Cache','orange']]
  const active=external?{name:mode,...(manifest.apiChunker?{joint:{syntacticChunker:manifest.apiChunker}}:{})}:manifest.active[mode]
  if(!active)throw Error('This model is not in this release.')
  const chunkerSpec=active.joint?.syntacticChunker
  let nlu,engine,chunker,toReading,parse
  if(chunkerSpec){
    stage('Loading syntacticChunker and '+mode)
    const asset=async name=>{
      const sha=manifest.assets[name],file=new URL('../build/'+name,import.meta.url)
      file.searchParams.set('v',sha.slice(0,12))
      const response=await fetch(file)
      if(!response.ok)throw Error('Could not load '+name+' ('+response.status+')')
      const bytes=await response.arrayBuffer()
      const digest=await crypto.subtle.digest('SHA-256',bytes)
      const hex=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('')
      if(hex!==sha)throw Error('Incomplete or outdated '+name+'. Reload the page.')
      return bytes
    }
    const [{loadChunker},{messageReading},{parse:parseSOP},chunkerBytes,wasmBytes]=await Promise.all([
      import('./build/nlu/chunker.mjs?v=640e2faefdc5d7b8'),
      import('./model-comparison/models/common/chunker-reading.mjs?v=7763d3900e0be02b'),
      import('./model-comparison/wireVMTools/common/parser.mjs?v=de672c4b40ba342d'),
      asset(chunkerSpec.file),asset('kernels.wasm')
    ])
    stage('Preparing local models')
    chunker=await loadChunker(chunkerBytes,{wasm:wasmBytes})
    toReading=messageReading
    parse=s=>parseSOP(s,{ordered:true})
  }else{
    stage('Loading '+(reader==='rvss'?'rVSS':'brainVSS')+' and '+mode)
    const [mod,readerBytes]=await Promise.all([
      import('./build/nlu/soplang-nlu.mjs?v=fff88f4ea3746113'),load('nlu/'+reader+'.zip')
    ])
    nlu=mod
    stage('Preparing local models')
    engine=await nlu.createReader({strategy:nlu[reader],readings:1,includeSourceOrder:true,
      ...(reader==='rvss'?{modelUrl:readerBytes}:{modelURL:readerBytes})})
    parse=nlu.parseCircuit
  }
  const {createStudio}=await import('./model-comparison/studio.mjs?v=4aa356fdddca023e')
  const chat=await createStudio({active,stage,parse,seed,api,limits})
  let spell
  if(spelling==='symbolic') {
    const {createSpellChecker}=await import('../../build/spell/symbolic-spell.mjs?v=c07a6a411e0e8305')
    spell=await createSpellChecker({assets:url('spell/spell-assets.zip'),strategy:'hybrid'})
  }
  return {
    reset:chat.reset,
    saveWorld:chat.saveWorld,
    loadWorld:chat.loadWorld,
    snapshot:chat.snapshot,
    setSketching:on=>chat.setSketching?chat.setSketching(on):chat.snapshot(),
    close:async()=>{await chat.close?.();await engine?.close()},
    async respond(message,gesture){
      const start=performance.now()
      if(!message.trim()||message.length>1400)throw Error('Use a message of up to 1400 characters.')
      const correction=spell?await spell.check(message):null
      const clean=correction?.cleanText??message
      const input=[]
      stage(chunker?'Reading chunks':'Reading syntax')
      try{
        const trimmed=clean.trim()
        if(chunker){
          const res=chunker.read(trimmed)
          if(!res.chunks.length)throw Error('No valid reading.')
          input.push(res.wires)
          input.chunked=toReading(trimmed,res)
        }else{
          const prediction=await engine.propose(trimmed)
          if(!prediction.candidates.length)throw Error(prediction.error||'No valid reading.')
          input.push(prediction.candidates[0].sop)
          input.coordinates=[prediction.candidates[0].sourceOrder]
        }
      }catch(error){
        return {status:'refused',modelInvoked:false,decision:'reader-error',mode,reader:chunker?'syntacticChunker':reader,spelling,input,clean,valid:[],
          text:'No valid syntax reading. '+error.message,trace:[],board:chat.snapshot(),output:[],wires:0,sources:[],
          readingMs:Math.round(performance.now()-start),generationMs:0}
      }
      const read=performance.now()
      stage(external?'Calling external API':'Predicting tools with '+mode)
      const result=await chat.respond(input,clean,gesture)
      const valid=nlu?result.output.map((s,i)=>nlu.validateSyntax(result.sentences[i],s).valid):result.output.map(()=>true)
      return {...result,input,clean,spellChecked:!!correction,mode,reader:chunker?'syntacticChunker':reader,spelling,valid,
        decision:result.modelInvoked?mode:'reader-error',readingMs:Math.round(read-start),generationMs:Math.round(performance.now()-read)}
    }
  }
}
