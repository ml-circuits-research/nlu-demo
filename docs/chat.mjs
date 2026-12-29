import {attachProfile} from './profile.mjs?v=82c26fd2a1e0b196'
import {attachDemos} from './demos.mjs?v=a70a48a47c959cf4'
import {attachExamples} from './examples.mjs?v=2c0ad01c1e793287'
import {attachLanguages,languageName} from './translation.mjs?v=55fc5ac1af6419f1'
import webmeet from './model-comparison/webmeet.mjs?v=e9072754d3c62cb2'
import {answerReset} from './model-comparison/reset-consent.mjs?v=763f9fba14dc56f7'
import {attachDictation} from './dictation.mjs?v=985de59666532dae'
import {addFeedback} from './feedback.mjs?v=fb99d2d468cc760c'
import {origin,transcript} from './transcript.mjs?v=50070b77c990635f'
import {readChatPreferences,chatPreferencesKey} from './chat-preferences.mjs?v=b33ed006e00de131'
import manifest from './build/manifest.mjs?v=b6bef06b91bae1da'
import {attachBoard} from './board.mjs?v=dd529d025a9e33b1'
import {drawingOutcome} from './drawing-outcomes.mjs?v=07d33c742d0bf85f'
const el=id=>document.getElementById(id)
const initialPrefs=readChatPreferences()
const prefs={...initialPrefs}
const boardModes=['toolVSS','wireVSS','textVSA','toolLLM']
const override=new URL(location.href).searchParams.get('mode')
// Respect explicit local links, even on reload. Start a fresh URL to apply new settings.
if(boardModes.includes(override))prefs.mode=override
const params=new URL(location.href).searchParams
if(['rvss','brainvss'].includes(params.get('reader')))prefs.reader=params.get('reader')
const external=!!manifest.active&&prefs.mode==='apiLLM'
if(!external&&(prefs.mode==='apiLLM'||manifest.active&&!manifest.active[prefs.mode]))prefs.mode='toolVSS'
const api=external?await import('./model-comparison/api-settings.mjs?v=cfc162c877042e98'):null
const apiConfig=api?.apiSettings()
const directNL=external&&!prefs.apiSyntax
const active=external?{label:'apiLLM · '+(apiConfig?.model??'setup required'),name:'apiLLM · '+api.label(apiConfig)}:manifest.active?.[prefs.mode]
if(external){
  el('runtime').textContent='External API'
  document.querySelector('.about p').textContent=api.label(apiConfig)
  el('external-notice').hidden=false
  el('external-notice').textContent=api.notice(apiConfig)
}
if(active)el('comparison').hidden=false
el('mode-title').textContent=prefs.mode+' · English'
const joint=webmeet.joint?.[prefs.mode]
const model=joint?active.label+' · '+joint.sha256.slice(0,12)+' · context '+(prefs.contextSize??joint.positions)+' · calls '+(prefs.planSize??joint.positions):active?.name??manifest.drawing
const language=prefs.mode==='toolLLM'
el('terms').hidden=!language
if(language)el('bytes').textContent=Math.ceil(manifest.gemma.parts.reduce((s,f)=>s+f.bytes,0)/1e6)+' MB'
let restored=false,blank=false
const board=attachBoard((control,label)=>control?.kind==='setting'?worker.postMessage({type:'setting',sketching:control.sketching}):submit(control,label))
const input=el('message'),log=el('log')
const turns=[]
let worker,busy=true,ready=false,waiting,demos,playback
let openTours=params.has("demos")
const languages=attachLanguages({note:el('language-note'),input,onChange:update})
const readerName=prefs.reader==='brainvss'?'brainVSS':'rVSS'
const profile=attachProfile(webmeet.profileGroups,webmeet.frameworks,{preview:!joint,version:joint?.version})
el('active-profile').parentNode.hidden=!joint
if(joint){
  el('active-profile').textContent=joint.version==='starts162'?'6.14.193':joint.version
  el('active-profile').parentNode.dataset.tip=model
  el('story-intro').hidden=false
  el('intro-title').textContent='Tell me a story'
}
const usesChunker=!!(external?manifest.apiChunker:active?.joint?.syntacticChunker)
el('active-reader').textContent=directNL?'Direct':usesChunker?'syntacticChunker':readerName
if(directNL)el('active-reader').parentNode.dataset.tip='Direct text · '+(usesChunker?'syntacticChunker':readerName)+' supplies values'
else if(usesChunker)el('active-reader').parentNode.dataset.tip=external?'syntacticChunker · sends syntactic-chunk wires':'syntacticChunker · cuts your message into parts and chunks'
el('active-mode').textContent=prefs.mode
el('active-mode').parentNode.dataset.tip='Tool executor · '+(active?.label??prefs.mode)+(joint?' · '+joint.sha256.slice(0,12):'')
el('active-build').textContent=webmeet.build.slice(0,8)
el('active-build').parentNode.dataset.tip=(external?api.label(apiConfig):'Runs in your browser')+' · Build '+webmeet.build
input.spellcheck=prefs.spelling==='browser'
input.setAttribute('autocorrect',input.spellcheck?'on':'off')
el('spelling').textContent=({browser:'Native',symbolic:'Hybrid',off:'Off'})[prefs.spelling]
el('spelling').parentNode.dataset.tip='Spelling · '+({browser:'browser suggestions',symbolic:'hybrid correction',off:'disabled'})[prefs.spelling]
function node(tag,content,cls='') {
  const n=document.createElement(tag)
  n.className=cls
  n.textContent=content
  return n
}
const spoken=[]
let draft='typed'
function voiceSource(keptText){
  return keptText&&draft!=='voice'?'mixed':'voice'
}
function useExample(text){
  if(demos?.running||busy||voice.listening||languages.busy)return
  input.value=text
  draft='example'
  update()
  input.focus()
}
function nextSpoken(){
  if(!busy&&ready&&spoken.length)submit(undefined,spoken.shift())
}
const voice=attachDictation({button:el('mic'),input,note:el('voice-note'),onChange:update,
  onDraft(keptText){draft=voiceSource(keptText)},
  onSend(text,keptText){
    spoken.push({text,source:voiceSource(keptText)})
    draft='typed'
    nextSpoken()
    update()
  }})

function update(){
  const playing=demos?.running
  const locked=busy||voice.listening||languages.busy||playing
  el('reset').disabled=!!playing&&busy
  el('demos').disabled=el('play-intro').disabled=!!locked||!ready
  voice.lock(busy||languages.busy||playing)
  input.readOnly=locked
  input.maxLength=1400
  el('mode-title').textContent=prefs.mode+' · '+languageName(languages.code)
  input.placeholder='Message in '+languageName(languages.code)+'…'
  el('queued').textContent=spoken.length?spoken.length+' queued':''
  el('send').disabled=locked||!input.value.trim()
  el('export').disabled=!turns.length
  board?.lock(locked)
  el('examples').disabled=locked
  el('save-world').disabled=locked||!ready
  el('load-world').disabled=locked||!ready
}
function scroll(){el('scroll').scrollTop=el('scroll').scrollHeight}
const seconds=(t=>t<10?t.toFixed(1):String(Math.round(t)))
function settle(){
  if(!waiting)return
  clearInterval(waiting.timer)
  waiting.pending?.remove()
}
window.addEventListener("resize",()=>{if(turns.length)scroll()})
function state(message,active=false,error=false) {
  busy=active
  el('state').textContent=message
  el('state').className=error?'error':active?'busy':''
  update()
}
function fail(message) {
  playback?.reject(Error(message))
  playback=null
  if(!ready){spoken.length=0;voice.abort()}
  settle()
  waiting?.container.remove()
  waiting=null
  if(!ready)resetLabel('Retry loading')
  state(message,!ready,true)
  nextSpoken()
}
async function translateReply(text){
  if(!text||languages.code==='en')return text
  try{return await languages.outgoing(text)}
  catch{
    el('language-note').textContent='Reply translation failed. Showing the English response.'
    return text
  }
}
function showDrawing(outcome){
  const {lines,removed,visible,more,undo}=outcome
  const panel=node('div','','drawing-outcome')
  panel.lang='en'
  panel.setAttribute('role','group')
  panel.setAttribute('aria-label','Diagram changes')
  const list=(start,end)=>{
    const items=node('ul','')
    for(let i=start;i<end;i++)items.append(node('li',lines[i],i<removed?'removed':''))
    return items
  }
  panel.append(list(0,visible))
  if(undo&&!demos?.running)panel.append(node('span',undo,'drawing-undo'))
  if(more){
    const button=node('button',more),extra=list(visible,lines.length)
    extra.hidden=true
    extra.id='drawing-changes-'+turns.length
    button.type='button'
    button.setAttribute('aria-controls',extra.id)
    button.setAttribute('aria-expanded','false')
    button.onclick=()=>{
      const expand=button.getAttribute('aria-expanded')==='false'
      button.setAttribute('aria-expanded',String(expand))
      button.textContent=expand?'Show fewer changes':more
      extra.hidden=!expand
    }
    panel.append(button,extra)
  }
  return panel
}
function show(turn) {
  const block=node('article','','reply')
  const title=node('div',turn.apiLines?active.label:turn.failure?'No decoded reply':prefs.mode,'who')
  block.append(title)
  const message=node('p',turn.failure||turn.text)
  message.dir='auto'
  block.append(message)
  const took=(turn.waitMs??turn.readingMs+turn.generationMs)/1000
  if(Number.isFinite(took))block.append(node('small',seconds(took)+' s','took'))
  if(turn.drawing)block.append(showDrawing(turn.drawing))
  if(turn.citations?.length){
    const refs=node('div','','knowledge-sources')
    refs.hidden=!prefs.citations
    refs.append(node('small','Sources'))
    for(const {title,url} of turn.citations){
      const link=node(url?'a':'span',title)
      if(url){link.href=url;link.rel='noopener noreferrer';link.target='_blank'}
      refs.append(link)
    }
    block.append(refs)
  }
  if(turn.comparison){
    const {lines,same}=turn.comparison
    const comparison=node('div','','delta'+(same===false?' different':''))
    for(const line of lines)comparison.append(node('p',line))
    block.append(comparison)
  }
  if(!turn.failure&&(!turn.fromBoard||turn.comparison?.via==='translated'))addFeedback(block,turn)
  const details=node('details','')
  details.append(node('summary','Inspect steps · '+turn.status))
  details.append(node('p',turn.modelInvoked?'Decision by '+turn.mode+' · '+(turn.reader==='syntacticChunker'?'syntacticChunker chunks':turn.reader+' syntax')+(turn.decisions?' · '+turn.decisions+' steps':''):'No tool prediction recorded'))
  if(turn.english)details.append(node('h3','English translation'),node('p',turn.english),node('p',turn.originalReply))
  if(turn.input.length&&turn.spellChecked){
    const changed=turn.clean!==(turn.english??turn.user)
    details.append(node('h3',changed?'Hybrid corrected the input':'Hybrid checked the input · unchanged'))
    if(changed)details.append(node('p',turn.clean))
  }else if(turn.input.length&&turn.spelling==='browser')details.append(node('p','Browser spelling · received the submitted text. Native edits are unavailable.'))
  for(const text of turn.sources??[])details.append(node('p',text))
  if(turn.input.length)details.append(node('h3',(turn.reader==='syntacticChunker'?(directNL?'Executor evidence · syntacticChunker':'Input · syntacticChunker'):(language||directNL?'Executor evidence · ':'Input · ')+readerName)),node('pre',turn.input.join('\n\n')))
  if(turn.bindings?.length)details.append(node('h3','Values from the controls'),node('pre',turn.bindings.join('\n')))
  details.append(node('h3','Proposed calls'),node('pre',turn.program||'No complete program.'))
  details.append(node('h3','Execution'),node('pre',turn.trace.map(t=>t.action+(t.result?' → '+t.result:'')).join('\n')))
  if(turn.circuits?.length)details.append(node('h3',(turn.reader==='syntacticChunker'?'syntacticChunker · ':'cutter-r3 · ')+turn.circuits.length+' parts'),node('pre',JSON.stringify(turn.circuits.map(({index,decisions,error,partial,interrupted})=>({index,decisions,error,partial,interrupted})),null,2)))
  if(turn.receipts?.length)details.append(node('h3','Tool hints and resolutions'),node('pre',JSON.stringify(turn.receipts,null,2)))
  if(turn.apiLines)details.append(node('h3','API steps'),node('pre',turn.apiLines.join('\n')))
  if(turn.status==='refused')details.append(node('p','The entire turn was rolled back.'))
  if(turn.output.length)details.append(node('h3','Speech · SOP Lang'),node('pre',turn.output.join('\n\n')))
  block.append(details)
  log.append(block)
}
let lastBoard
function paintSession(scene,reset,reply){
  const snapshot=scene.modules?.profiling
  profile.paint(snapshot,reset)
  if(!reset&&reply&&lastBoard){
    if(scene.svg!==lastBoard.svg)profile.choose('diagram')
    if(!reply.comparison)reply.drawing=drawingOutcome(lastBoard,scene)
  }
  lastBoard=scene
  board.paint(scene,reset,reply)
  const facts=Array.isArray(snapshot)?snapshot:snapshot?.facts??[]
  el('profile').hidden=!facts.length
  const rows=facts.map(({field,value,turn})=>{
    const row=node('div','')
    row.append(node('dt',field),node('dd',value))
    row.title='Recorded in turn '+(1+turn/2)
    return row
  })
  el('profile-facts').replaceChildren(...rows)
}
function resetLabel(label){
  el('reset').title=label
  el('reset').setAttribute('aria-label',label)
}
function start(reload,empty=!external&&new URL(location.href).searchParams.get('sample')!=='1') {
  restored=false
  blank=empty
  lastBoard=undefined
  profile.paint(null,true)
  el('profile').hidden=true
  turns.length=0
  settle()
  log.replaceChildren()
  waiting=null
  el('intro').hidden=false
  el('timing').textContent=''
  resetLabel('New chat')
  state('Starting…',true)
  if(external&&(!apiConfig||apiChanged)){
    fail('Configure the API in Settings, then reopen this page.')
    return
  }
  if(!reload&&ready){worker.postMessage({type:'reset',blank});return}
  worker?.terminate()
  ready=false
  worker=new Worker(new URL('./worker.mjs?v=c0b7366a17416ae5',import.meta.url),{type:'module'})
  worker.onerror=e=>{ready=false;fail(e.message||'Cannot open the local worker. Reload to retry.')}
  const current=worker
  worker.onmessage=async ({data})=>{
    if(current!==worker)return
    if(data.type==='confirmDiagramReset'){answerReset(data,prefs.mode);return}
    if(data.type==='error'){fail(data.message);return}
    if(data.type==='stage'){state(data.message+'…',true);return}
    if(data.type==='part'){
      if(waiting?.pending&&data.index<data.of){
        if(data.text){
          const line=node('p',data.text,'part')
          line.dir='auto'
          waiting.pending.insertBefore(line,waiting.pending.lastElementChild)
        }
        if(data.board)board.paint(data.board,false)
        scroll()
      }
      return
    }
    if(data.type==='saved')download(new Blob([data.sop],{type:'text/plain;charset=utf-8'}),'world-'+Date.now()+'.sop')
    if(data.type==='loaded'){
      restored=true
      turns.length=0
      log.replaceChildren(node('p','World restored. Previous messages stay in the saved chat.','correction'))
      el('intro').hidden=true
      el('timing').textContent=''
      input.value=''
      draft='typed'
    }
    if(data.board)paintSession(data.board,data.type==='ready'||data.type==='loaded')
    if(data.type==='reply'){
      const {board:scene,...reply}=data.reply
      if(scene)paintSession(scene,false,reply)
      if(languages.code!=='en'&&reply.text){
        reply.originalReply=reply.text
        reply.text=await translateReply(reply.text)
        if(current!==worker)return
        reply.english=waiting.english
      }
      const {text:user,source,fromBoard,dictated}=waiting
      const turn={user,...reply,rating:null,fromBoard,source,waitMs:performance.now()-waiting.began}
      waiting.tag.textContent=origin(turn)
      turns.push(turn)
      if(turn.spellChecked&&(turn.english??turn.user)!==turn.clean)log.append(node('p','Hybrid → '+turn.clean,'correction'))
      settle()
      waiting=null
      show(turn)
      el('timing').textContent=''
      if(!fromBoard&&!dictated){input.value='';draft='typed'}
      scroll()
    }
    ready=true
    state(prefs.mode+' ready')
    if(data.type==='reply'&&playback){
      playback.resolve(data.reply)
      playback=null
    }
    if(openTours&&data.type==='ready'){
      openTours=false
      demos.openMenu()
    }
    nextSpoken()
    if(!demos.running&&!busy&&!voice.listening&&matchMedia('(pointer:fine)').matches)input.focus()
  }
  worker.postMessage({type:'open',blank,...prefs,api:apiConfig?{...apiConfig,syntax:!!prefs.apiSyntax}:undefined})
}
function restart(empty){
  if(demos.running&&busy)return
  voice.abort()
  if((restored||turns.length)&&!confirm('Reset the chat, profile and diagram? Download your SVG first if you want to keep it.'))return
  demos?.end()
  if(settingsChanged||apiChanged){location.replace('./');return}
  spoken.length=0
  input.value=''
  draft='typed'
  input.readOnly=false
  start(busy,empty)
}
el('reset').onclick=()=>restart()
el('blank').onclick=()=>restart(true)
el('save-world').onclick=()=>{
  state('Saving…',true)
  worker.postMessage({type:'saveWorld'})
}
el('load-world').onclick=()=>el('world-file').click()
el('world-file').onchange=async e=>{
  const [file]=e.target.files
  e.target.value=''
  if(!file||busy||voice.listening)return
  if((turns.length||restored)&&!confirm('Replace the board, profile, facts and current chat with the selected world?'))return
  const active=worker
  state('Opening…',true)
  try{
    const sop=new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer())
    if(active===worker)worker.postMessage({type:'loadWorld',sop})
  }catch(error){if(active===worker)fail(error.message)}
}
el('export').onclick=()=>{
  const header=[prefs.mode,model+(restored?' · restored':blank?' · blank':' · sample'),external?api.apiMenu:joint?joint.sha256.slice(0,12):(active??(language?manifest.gemma:manifest.files['wire/'+prefs.mode+'.zip'])).sha256.slice(0,12),
    external?(directNL?'NL Direct · values from '+(usesChunker?'syntacticChunker':readerName):usesChunker?'syntactic-chunk wires · syntacticChunker':'SOP syntax · '+readerName):usesChunker?'syntacticChunker':readerName,usesChunker?'chunker-i8':manifest.versions[prefs.reader]].join(' · ')
  const history=turns.map(t=>{
    if(t.control)return t
    const lines=[...(t.comparison?.lines??[]),'Model · '+model,'Decision · '+(t.decision??'unavailable')+(t.decisions?' · '+t.decisions+' steps':''),'Calls · '+(t.program||'No valid calls'),
      ...(t.apiLines??[]),
      ...(t.receipts??[]).map(value=>'Tool receipt · '+JSON.stringify(value)),
      ...(t.sources??[]).map(value=>'Source · '+value)]
    return {...t,comparison:{...t.comparison,lines}}
  })
  const file=new Blob([transcript(header,prefs.spelling,history)],{type:'text/plain;charset=utf-8'})
  download(file,'circuit-chat-'+prefs.reader+'-'+Date.now()+'.txt')
}
function download(file,name){
  const a=node('a','')
  a.href=URL.createObjectURL(file)
  a.download=name
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
input.oninput=()=>{
  draft=input.value.trim()&&['voice','mixed'].includes(draft)?'mixed':'typed'
  update()
}
input.onkeydown=e=>{
  if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();if(!busy)el('composer').requestSubmit()}
}
el('composer').onsubmit=e=>{e.preventDefault();submit()}
async function submit(command,label){
  const dictated=!command&&!!label
  const text=command?label:dictated?label.text:input.value.trim()
  const source=command?(command.via||'help'):dictated?label.source:draft
  if(busy||languages.busy||voice.listening&&!dictated||!text||demos.running&&source!=='demo')return
  log.querySelector('.drawing-undo')?.remove()
  el('intro').hidden=true
  input.readOnly=true
  const container=node('div','','request')
  const tag=node('small',origin({source}),'origin')
  container.append(tag,node('p',text,command&&command.via!=='translated'?'correction':'user'))
  container.lastElementChild.dir='auto'
  waiting={text,source,fromBoard:!!command,dictated,container,tag}
  log.append(container)
  const pending=node('article','','reply pending'),began=performance.now()
  pending.append(node('div',prefs.mode,'who'),node('small','0.0 s','took'))
  log.append(pending)
  Object.assign(waiting,{pending,began,timer:setInterval(()=>{pending.lastElementChild.textContent=seconds((performance.now()-began)/1000)+' s'},100)})
  state('Reading…',true)
  scroll()
  const request=waiting
  if(!command&&source!=='example'&&source!=='demo'&&languages.code!=='en'){
    state('Translating…',true)
    try{request.english=await languages.incoming(text)}
    catch{
      if(request===waiting){
        if(dictated&&!input.value)input.value=text
        fail('Translation failed. Your message was not sent. Try again or choose English.')
      }
      return
    }
    if(request!==waiting)return
  }
  worker.postMessage({type:'ask',text:request.english??text,command})
}
attachExamples(input,text=>{
  const value=input.value
  const separator=value&&!/\s$/.test(value)?'\n':''
  const message=value+separator+text
  if(message.length>input.maxLength)return false
  const source=value.trim()?draft:'example'
  useExample(message)
  draft=source
  return true
})
let apiChanged=false,settingsChanged=false
function setCitations(enabled){
  prefs.citations=enabled
  for(const row of log.querySelectorAll('.knowledge-sources'))row.hidden=!enabled
}
function checkPreferences(){
  const next=readChatPreferences()
  setCitations(!!next.citations)
  settingsChanged=['mode','reader','apiSyntax','spelling','contextSize','planSize'].some(key=>initialPrefs[key]!==next[key])
  const panel=el('changed-settings')
  panel.hidden=!settingsChanged&&!apiChanged
  el('apply-settings').textContent='Start new chat with '+next.mode
  if(settingsChanged&&external&&next.mode!=='apiLLM'&&!apiChanged)revokeApi()
}
function revokeApi(){
  apiChanged=true
  worker?.terminate()
  ready=false
  fail('API settings changed. Save chat, then start a new chat.')
  checkPreferences()
}
el('apply-settings').onclick=()=>restart()
addEventListener('storage',e=>{if(e.key===chatPreferencesKey||e.key===null)checkPreferences()})
addEventListener('pageshow',e=>{if(e.persisted)checkPreferences()})
if(external){
  api.watchApi(revokeApi)
  addEventListener('pageshow',e=>{
    if(e.persisted&&JSON.stringify(apiConfig)!==JSON.stringify(api.apiSettings()))revokeApi()
  })
}
// The settings page can also open independently of this chat.
const settings=el('settings-panel'),frame=el('settings-frame')
el('open-settings').onclick=event=>{
  if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return
  event.preventDefault()
  if(demos.running)return
  frame.chatSettings={
    external,language:languages.code,citations:!!prefs.citations,setCitations,
    locked:()=>!!waiting||voice.listening||spoken.length>0||languages.busy,
    async setLanguage(code,report){
      if(!await languages.set(code,report))throw Error(el('language-note').textContent)
    },
  }
  frame.src=event.currentTarget.href+'?v=00a1239419d9be5c'
  settings.showModal()
}
el('close-settings').onclick=()=>settings.close()
settings.onclose=()=>{
  frame.removeAttribute('src')
  checkPreferences()
  if(!busy&&!demos.running)input.focus()
}
demos=attachDemos({input,update,external,
  canStart:()=>!busy&&ready&&!waiting&&!voice.listening&&!languages.busy&&!spoken.length,
  reset(){
    if((restored||turns.length||input.value.trim())&&!confirm('Start this test in a fresh chat? This replaces the current chat, profile, facts, drawing and draft.'))return false
    draft='typed'
    input.value=''
    start(false,true)
    return true
  },
  send(text){
    return new Promise((resolve,reject)=>{
      if(busy||!ready||waiting||input.value!==text){reject(Error('Playback interrupted.'));return}
      playback={resolve,reject}
      draft='demo'
      submit().catch(reject)
    })
  }
})
start(true)
languages.set(prefs.language)
