import {reading} from './model-comparison/wireVMTools/common/wires.mjs'
import webmeet from './model-comparison/webmeet.mjs?v=1fc8a3141558c6db'
import {support} from './model-comparison/wireVMTools/index.mjs'
import {verified} from './model-comparison/wireVMTools/common/knowledge-context.mjs'
import manifest from './build/manifest.mjs?v=fcc85a0d47b4a7cb'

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
async function loadActivityAsset(name){
  if(Object.hasOwn(webmeet.knowledgeAssets??{},name)){
    const hash=webmeet.knowledgeAssets[name]
    const url=new URL('./model-comparison/'+name,import.meta.url)
    url.searchParams.set('v',hash.slice(0,12))
    const response=await fetch(url)
    if(!response.ok)throw Error('Could not load public references.')
    return verified(await response.arrayBuffer(),hash)
  }
  if(!Object.hasOwn(webmeet.profileAssets??{},name))throw Error('Unknown profile asset')
  const hash=webmeet.profileAssets[name]
  const file=new URL('./model-comparison/'+name,import.meta.url)
  file.searchParams.set('v',hash.slice(0,12))
  const response=await fetch(file)
  if(!response.ok)throw Error('Could not load '+name)
  return verified(await response.arrayBuffer(),hash)
}

export async function createSession(reader,spelling,stage=()=>{},mode='toolVSS',api) {
  const external=mode==='apiLLM'
  if(!['toolVSS','wireVSS'].includes(mode)&&!(external&&manifest.active))throw Error('Select a response mode.')
  if(!['rvss','brainvss'].includes(reader))throw Error('Select a syntax reader.')
  if(!globalThis.crypto?.subtle)throw Error('Open the demo on localhost or HTTPS to run the local model.')
  stage('Loading '+(reader==='rvss'?'rVSS':'brainVSS')+' and '+mode)
  const [nlu,readerBytes]=await Promise.all([
    import('./build/nlu/soplang-nlu.mjs?v=fc79a9eda629c34b'),load('nlu/'+reader+'.zip')
  ])
  stage('Preparing local models')
  const engine=await nlu.createReader({strategy:nlu[reader],readings:1,
    ...(reader==='rvss'?{modelUrl:readerBytes}:{modelURL:readerBytes})})
  const seed=[['Client','blue'],['API','teal'],['Cache','orange']]
  const active=external?{name:mode}:manifest.active[mode]
  if(!active)throw Error('This model is not in this release.')
  const {createStudio}=await import('./model-comparison/studio.mjs?v=ebadea961dc93017')
  const chat=await createStudio({active,stage,parse:nlu.parseCircuit,seed,api})
  let spell
  if(spelling==='symbolic') {
    const {createSpellChecker}=await import('./build/spell/symbolic-spell.mjs?v=c07a6a411e0e8305')
    spell=await createSpellChecker({assets:url('spell/spell-assets.zip'),strategy:'hybrid'})
  }
  // Reuse downloaded weights across chats. A reset discards all observations.
  let activity,cached
  async function getActivity(){
    if(!cached){
      stage('Preparing Profile')
      cached=await support.openActivity('profiling',loadActivityAsset,mode,{lazy:true,reader,version:manifest.versions[reader],api})
    }
    return activity=cached
  }
  function clearActivity(){
    activity?.control({action:'clear'})
    activity=undefined
  }
  return {
    async profile(control){
      return (await getActivity()).control(control)
    },
    profileSnapshot:()=>activity?.snapshot(),
    reset(...args){clearActivity();return chat.reset(...args)},
    saveWorld:chat.saveWorld,
    loadWorld(sop){const scene=chat.loadWorld(sop);clearActivity();return scene},
    snapshot:chat.snapshot,undo:chat.undo,redo:chat.redo,
    close:async()=>{activity=undefined;await chat.close?.();await engine.close()},
    async respond(message,command,profileStrategy=external?'off':'mini') {
      const start=performance.now()
      const limit=1400
      if(!message.trim()||(!command&&message.length>limit))throw Error('Use a message of up to '+limit+' characters.')
      if(!command)command=chat.shortcut(message)
      if(!command&&webmeet.knowledgeAssets){
        const answer=await chat.reference(message,loadActivityAsset)
        if(answer)return {...answer,mode,reader,spelling,input:[],valid:[],readingMs:0,
          clean:message,generationMs:Math.round(performance.now()-start)}
      }
      const profiling=!command&&profileStrategy!=='off'&&webmeet.profileAssets
      const syntaxProfile=profiling&&['toolVSS','wireVSS'].includes(profileStrategy)
      async function profileTurn(input=[],wires=[],parts=[]){
        const read=performance.now()
        const answer=await (await getActivity()).message(message,profileStrategy,wires,parts)
        if(!answer)return null
        const trace=(answer.records??[]).map(r=>({action:r.operation}))
        return {...answer,status:'profile',input,output:[],valid:[],trace,clean:message,
          mode,reader,spelling,readingMs:Math.round(read-start),generationMs:Math.round(performance.now()-read)}
      }
      if(profiling&&!syntaxProfile){
        const answer=await profileTurn()
        if(answer)return answer
      }
      const gesture=command?.via?command:null
      const assess=gesture?chat.evaluateGesture(gesture):null
      if(gesture?.via==='translated')command=undefined
      const direct=!!command
      if(spell&&!command)stage('Checking spelling with Hybrid')
      const correction=spell&&!command?await spell.check(message):null
      const clean=correction?correction.cleanText:message
      const input=[]
      let problem
      if(!direct)stage('Reading syntax')
      if(!direct){
        const sentence=clean.trim()
        if(syntaxProfile&&message.length>140&&/\b(?:I|we)\b/i.test(message)&&!message.endsWith('?')){
          const pieces=message.split(/(?<=[.!?;])\s+|\n+|,\s+(?:but |and )?(?=(?:I|we)\b)/i).map(s=>s.trim()).filter(Boolean)
          if(pieces.length>1&&pieces.length<=12){
            const parts=[]
            for(const quote of pieces){
              try{
                const prediction=await engine.propose(quote)
                if(!prediction.candidates.length)continue
                const sop=prediction.candidates[0].sop
                const wires=reading(nlu.parseCircuit,sop)
                input.push(sop)
                parts.push({quote,wires})
              }catch{/* A failed reading cannot support an observation. */}
            }
            return profileTurn(input,[],parts)
          }
        }
        try{
          if(!syntaxProfile&&sentence.length>420)throw Error('The translated request exceeds 420 characters.')
          const result=await engine.propose(sentence)
          if(!result.candidates.length)throw Error(result.error||'No valid reading. Try a shorter message.')
          input.push(result.candidates[0].sop)
        }catch(error){
          if(syntaxProfile)return profileTurn([],[])
          if(!gesture)throw error
          problem=error.message
        }
      }
      if(syntaxProfile){
        const answer=await profileTurn(input,reading(nlu.parseCircuit,input[0]))
        if(answer)return answer
      }
      const read=performance.now()
      stage(command?'Running direct tool':external?'Calling external API':'Choosing tools')
      const result=problem?{status:'refused',text:'No change. '+problem,trace:[],board:chat.snapshot(),output:[],wires:0}:await chat.respond(input,clean,command)
      const end=performance.now()
      const valid=result.output.map((s,i)=>nlu.validateSyntax(result.sentences[i],s).valid)
      return {...result,input,clean,command,comparison:assess?.(result),spellChecked:!!correction,mode,reader,spelling,valid,readingMs:Math.round(read-start),generationMs:Math.round(end-read)}
    }
  }
}
