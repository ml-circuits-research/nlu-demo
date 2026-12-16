import {attachDictation} from './dictation.mjs?v=studio4'
import {addFeedback} from './feedback.mjs?v=studio4'
import {transcript} from './transcript.mjs?v=studio4'
import {readChatPreferences} from './chat-preferences.mjs?v=studio4'
import manifest from './build/manifest.mjs?v=studio4'
import {attachBoard} from './board.mjs?v=studio4'
const el=id=>document.getElementById(id)
const prefs=readChatPreferences()
const boardModes=['toolVSS','wireVSS','toolLLM']
const override=new URL(location.href).searchParams.get('mode')
if(boardModes.includes(override))prefs.mode=override
el('mode-title').textContent=prefs.mode+' · English'
const model=manifest.drawing
const language=prefs.mode==='toolLLM'
el('terms').hidden=!language
if(language)el('bytes').textContent=Math.ceil(manifest.gemma.parts.reduce((s,f)=>s+f.bytes,0)/1e6)+' MB'
let blank=false
const board=attachBoard((control,label)=>submit(control,label))
const input=el('message'),log=el('log')
const turns=[]
let worker,busy=true,ready=false,waiting
const readerName=prefs.reader==='brainvss'?'brainVSS':'rVSS'
el('active-reader').textContent=readerName
el('active-mode').textContent=prefs.mode
input.spellcheck=prefs.spelling==='browser'
input.setAttribute('autocorrect',input.spellcheck?'on':'off')
el('spelling').textContent=({browser:'Browser',symbolic:'Hybrid',off:'Off'})[prefs.spelling]
function node(tag,content,cls='') {
  const n=document.createElement(tag)
  n.className=cls
  n.textContent=content
  return n
}
const spoken=[]
function nextSpoken(){
  if(!busy&&ready&&spoken.length)submit(undefined,spoken.shift(),true)
}
const voice=attachDictation({button:el('mic'),input,note:el('voice-note'),onChange:update,
  onSend(text){spoken.push(text);nextSpoken();update()}})

function update(){
  voice.lock(busy)
  input.readOnly=busy||voice.listening
  el('queued').textContent=spoken.length?spoken.length+' queued':''
  const locked=busy||voice.listening
  el('send').disabled=locked||!input.value.trim()
  el('export').disabled=!turns.length
  board?.lock(locked)
  el('help').disabled=locked
}
function scroll(){el('scroll').scrollTop=el('scroll').scrollHeight}
window.addEventListener("resize",()=>{if(turns.length)scroll()})
function state(message,active=false,error=false) {
  busy=active
  el('state').textContent=message
  el('state').className=error?'error':active?'busy':''
  update()
}
function fail(message) {
  if(!ready){spoken.length=0;voice.abort()}
  waiting?.remove()
  waiting=null
  if(!ready)el('reset').textContent='Retry loading'
  state(message,!ready,true)
  nextSpoken()
}
function show(turn) {
  const block=node('article','','reply')
  const title=node('div',turn.failure?'No decoded reply':turn.lesson?'Drawing guide':turn.command?'Direct tool':'Circuit Chat','who')
  block.append(title)
  if(turn.lesson){
    const list=node('div','','lesson')
    for(const {body,example} of turn.lesson.parts){
      const line=node(example?'button':'p',body)
      if(example){
        line.title='Put this example in the message box'
        line.onclick=()=>{if(!busy&&!voice.listening){input.value=body;update();input.focus()}}
      }
      list.append(line)
    }
    const follow=node('div','','follow')
    for(const topic of turn.lesson.topics){
      const button=node('button','Help '+topic)
      button.onclick=()=>submit({kind:'help',topic},button.textContent)
      follow.append(button)
    }
    list.append(follow)
    block.append(list)
  }else block.append(node('p',turn.failure||turn.text))
  if(turn.comparison){
    const {lines,same}=turn.comparison
    const comparison=node('div','','delta'+(same===false?' different':''))
    for(const line of lines)comparison.append(node('p',line))
    block.append(comparison)
  }
  if(!turn.failure&&(!turn.fromBoard||turn.comparison?.via==='translated'))addFeedback(block,turn)
  const details=node('details','')
  details.append(node('summary','Inspect steps · '+turn.status))
  if(turn.input.length&&turn.spellChecked){
    const changed=turn.clean!==turn.user
    details.append(node('h3',changed?'Hybrid corrected the input':'Hybrid checked the input · unchanged'))
    if(changed)details.append(node('p',turn.clean))
  }else if(turn.input.length&&turn.spelling==='browser')details.append(node('p','Browser spelling · received the submitted text. Native edits are unavailable.'))
  if(turn.input.length)details.append(node('h3',(language?'Executor evidence · ':'Input · ')+readerName),node('pre',turn.input.join('\n\n')))
  if(turn.bindings?.length)details.append(node('h3','Values from the controls'),node('pre',turn.bindings.join('\n')))
  details.append(node('h3',turn.command?'Direct tool':'Proposed calls'),node('pre',turn.program||'No complete program.'))
  details.append(node('h3','Execution'),node('pre',turn.trace.map(t=>t.action+(t.result?' → '+t.result:'')).join('\n')))
  if(turn.status==='refused')details.append(node('p','The entire turn was rolled back.'))
  if(turn.output.length)details.append(node('h3','Speech · SOP Lang'),node('pre',turn.output.join('\n\n')))
  block.append(details)
  log.append(block)
}
function start(reload,empty=false) {
  blank=empty
  el('examples').hidden=blank
  el('empty-examples').hidden=!blank
  turns.length=0
  log.replaceChildren()
  waiting=null
  el('intro').hidden=false
  el('timing').textContent=''
  el('reset').innerHTML='<span aria-hidden="true">＋</span> New chat'
  state('Starting…',true)
  if(!reload&&ready){worker.postMessage({type:'reset',blank});return}
  worker?.terminate()
  ready=false
  worker=new Worker(new URL('./worker.mjs?v=studio4',import.meta.url),{type:'module'})
  worker.onerror=e=>{ready=false;fail(e.message||'Cannot open the local worker. Reload to retry.')}
  worker.onmessage=({data})=>{
    if(data.type==='error'){fail(data.message);return}
    if(data.type==='stage'){state(data.message+'…',true);return}
    if(data.board)board.paint(data.board,data.type==='ready')
    if(data.type==='reply'){
      const {board:scene,...reply}=data.reply
      if(scene)board.paint(scene,false,reply)
      const turn={user:waiting.textContent,...reply,rating:null,fromBoard:waiting.dataset.board==='true'}
      turns.push(turn)
      if(turn.spellChecked&&turn.user!==turn.clean)log.append(node('p','Hybrid → '+turn.clean,'correction'))
      const dictated=waiting.dataset.spoken==='true'
      waiting=null
      show(turn)
      el('timing').textContent=turn.readingMs+turn.generationMs+' ms'
      if(!turn.fromBoard&&!dictated)input.value=''
      scroll()
      if(turn.lesson)log.lastElementChild.scrollIntoView({block:'start'})
    }
    ready=true
    state((language?'toolLLM':readerName)+' ready')
    nextSpoken()
    if(!busy&&!voice.listening&&matchMedia('(pointer:fine)').matches)input.focus()
  }
  worker.postMessage({type:'open',...prefs})
}
function restart(empty){
  voice.abort()
  if(ready&&turns.length&&!confirm('Reset this chat and diagram? Download your SVG first if you want to keep it.'))return
  spoken.length=0
  input.value=''
  input.readOnly=false
  start(busy,empty)
}
el('reset').onclick=()=>restart(false)
el('blank').onclick=()=>restart(true)
el('export').onclick=()=>{
  const header=[prefs.mode,model+(blank?' · blank':' · sample'),(language?manifest.gemma:manifest.files['wire/'+prefs.mode+'.zip']).sha256.slice(0,12),
    readerName,manifest.versions[prefs.reader]].join(' · ')
  const file=new Blob([transcript(header,prefs.spelling,turns)],{type:'text/plain;charset=utf-8'})
  const a=node('a','')
  a.href=URL.createObjectURL(file)
  a.download='circuit-chat-'+prefs.reader+'-'+Date.now()+'.txt'
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
input.oninput=update
input.onkeydown=e=>{
  if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();if(!busy)el('composer').requestSubmit()}
}
el('composer').onsubmit=e=>{e.preventDefault();submit()}
el('help').onclick=()=>submit({kind:'help'},'Help & examples')
function submit(command,label,dictated=false){
  const text=command||dictated?label:input.value.trim()
  if(busy||voice.listening&&!dictated||!text)return
  el('intro').hidden=true
  input.readOnly=true
  waiting=node('p',text,command&&command.via!=='translated'?'correction':'user')
  if(dictated)waiting.dataset.spoken='true'
  if(command)waiting.dataset.board='true'
  log.append(waiting)
  state('Reading…',true)
  scroll()
  worker.postMessage({type:'ask',text:waiting.textContent,command})
}
for(const b of document.querySelectorAll('.starters button'))b.onclick=()=>{
  if(voice.listening)return
  input.value=b.textContent;update();input.focus()
}
start(true)
