import manifest from './build/manifest.mjs?v=ab3d7f1ab7c0f162'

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
export async function createSession(reader,spelling,stage=()=>{},mode='toolVSS',api,limits) {
  if(['wireVSS','textVSA','toolVSS','toolLLM','apiLLM'].includes(mode)){
    const candidate=await import('./model-comparison/wire-7a6639d261421bae/session.mjs?v=4d8cf95615582877')
    return candidate.createSession(reader,spelling,stage,mode,api,limits)
  }
  const external=mode==='apiLLM'
  if(!['toolVSS','wireVSS'].includes(mode)&&!(external&&manifest.active))throw Error('Select a response mode.')
  if(!['rvss','brainvss'].includes(reader))throw Error('Select a syntax reader.')
  if(!globalThis.crypto?.subtle)throw Error('Open the demo on localhost or HTTPS to run the local model.')
  stage('Loading '+(reader==='rvss'?'rVSS':'brainVSS')+' and '+mode)
  const [nlu,readerBytes]=await Promise.all([
    import('./build/nlu/soplang-nlu.mjs?v=ddde3b428b091194'),load('nlu/'+reader+'.zip')
  ])
  stage('Preparing local models')
  const engine=await nlu.createReader({strategy:nlu[reader],readings:1,
    ...(reader==='rvss'?{modelUrl:readerBytes}:{modelURL:readerBytes})})
  const seed=[['Client','blue'],['API','teal'],['Cache','orange']]
  const active=external?{name:mode}:manifest.active[mode]
  if(!active)throw Error('This model is not in this release.')
  const {createStudio}=await import('./model-comparison/studio.mjs?v=268a57b6567a0e28')
  const chat=await createStudio({active,stage,parse:nlu.parseCircuit,seed,api,limits})
  let spell
  if(spelling==='symbolic') {
    const {createSpellChecker}=await import('./build/spell/symbolic-spell.mjs?v=e83aa2446c687d3d')
    spell=await createSpellChecker({assets:url('spell/spell-assets.zip'),strategy:'hybrid'})
  }
  return {
    reset:chat.reset,
    saveWorld:chat.saveWorld,
    loadWorld:chat.loadWorld,
    snapshot:chat.snapshot,
    setSketching:on=>chat.setSketching?chat.setSketching(on):chat.snapshot(),
    close:async()=>{await chat.close?.();await engine.close()},
    async respond(message,gesture){
      const start=performance.now()
      if(!message.trim()||message.length>1400)throw Error('Use a message of up to 1400 characters.')
      const correction=spell?await spell.check(message):null
      const clean=correction?.cleanText??message
      const input=[]
      stage('Reading syntax')
      try{
        const prediction=await engine.propose(clean.trim())
        if(!prediction.candidates.length)throw Error(prediction.error||'No valid reading.')
        input.push(prediction.candidates[0].sop)
      }catch(error){
        return {status:'refused',modelInvoked:false,decision:'reader-error',mode,reader,spelling,input,clean,valid:[],
          text:'No valid syntax reading. '+error.message,trace:[],board:chat.snapshot(),output:[],wires:0,sources:[],
          readingMs:Math.round(performance.now()-start),generationMs:0}
      }
      const read=performance.now()
      stage(external?'Calling external API':'Predicting tools with '+mode)
      const result=await chat.respond(input,clean,gesture)
      const valid=result.output.map((s,i)=>nlu.validateSyntax(result.sentences[i],s).valid)
      return {...result,input,clean,spellChecked:!!correction,mode,reader,spelling,valid,
        decision:result.modelInvoked?mode:'reader-error',readingMs:Math.round(read-start),generationMs:Math.round(performance.now()-read)}
    }
  }
}
