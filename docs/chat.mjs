import {transcript} from './transcript.mjs'
import {readChatPreferences} from './chat-preferences.mjs?v=e18-1'
import manifest from './build/manifest.mjs?v=e18-1'
const el=id=>document.getElementById(id)
const prefs=readChatPreferences()
const input=el('message'),log=el('log')
const turns=[]
let worker,busy=true,ready=false,waiting
const readerName=prefs.reader==='brainvss'?'brainVSS':'rVSS'
el('active-reader').textContent=readerName
el('active-mode').textContent=prefs.mode+' · '+manifest.model.split(' · ')[0]
input.spellcheck=prefs.spelling==='browser'
input.setAttribute('autocorrect',input.spellcheck?'on':'off')
el('spelling').textContent=({browser:'Browser',symbolic:'Hybrid',off:'Off'})[prefs.spelling]
function node(tag,content,cls='') {
  const n=document.createElement(tag)
  n.className=cls
  n.textContent=content
  return n
}
function update(){el('send').disabled=busy||!input.value.trim();el('export').disabled=!turns.length}
function scroll(){el('scroll').scrollTop=el('scroll').scrollHeight}
function state(message,active=false,error=false) {
  busy=active
  el('state').textContent=message
  el('state').className=error?'error':active?'busy':''
  update()
}
function fail(message) {
  waiting?.remove()
  waiting=null
  if(!ready)el('reset').textContent='Retry loading'
  state(message,!ready,true)
}
function show(turn) {
  const block=node('article','','reply')
  const title=node('div','Circuit Chat','who')
  block.append(title,node('p',turn.text))
  const rating=node('div','','rating')
  for(const label of ['Natural','Awkward','Off topic']) {
    const b=node('button',label)
    b.setAttribute('aria-pressed','false')
    b.onclick=()=>{
      turn.rating=turn.rating===label?null:label
      for(const btn of rating.children)btn.setAttribute('aria-pressed',String(turn.rating===btn.textContent))
    }
    rating.append(b)
  }
  block.append(rating)
  const details=node('details','')
  details.append(node('summary','Inspect circuits · '+turn.wires+' wires'))
  if(turn.spellChecked){
    const changed=turn.clean!==turn.user
    details.append(node('h3',changed?'Hybrid corrected the input':'Hybrid checked the input · unchanged'))
    if(changed)details.append(node('p',turn.clean))
  }else if(turn.spelling==='browser')details.append(node('p','Browser spelling · received the submitted text. Native edits are unavailable.'))
  if(turn.copyRetry)details.append(node('p','Repeated copy detected. This reply used only the current message.'))
  for(const [label,sop] of [['Input · '+readerName,turn.input],['Output · wireVSS',turn.output]])
    details.append(node('h3',label),node('pre',sop.join('\n\n')))
  details.append(node('p',turn.drift+' VSA differences · '+turn.valid.filter(Boolean).length+'/'+turn.valid.length+
    ' valid circuits · '+turn.status+' · prior exchanges in context '+turn.historyTurns+
    (turn.repeated?' · sentence reused from previous reply':'')+(turn.trimmed?' · context shortened':'')+' · '+turn.readingMs+' ms reading · '+turn.generationMs+' ms generation'))
  if(turn.search)details.append(node('p','searchVSS selected reply '+(turn.search.selected+1)+' of '+turn.search.options.length+' distinct candidates.'))
  block.append(details)
  log.append(block)
}
function start(reload) {
  turns.length=0
  log.replaceChildren()
  waiting=null
  el('intro').hidden=false
  el('timing').textContent=''
  el('reset').innerHTML='<span aria-hidden="true">＋</span> New chat'
  state('Starting…',true)
  if(!reload&&ready){worker.postMessage({type:'reset'});return}
  worker?.terminate()
  ready=false
  worker=new Worker(new URL('./worker.mjs?v=e18-1',import.meta.url),{type:'module'})
  worker.onerror=e=>{ready=false;fail(e.message||'Cannot open the local worker. Reload to retry.')}
  worker.onmessage=({data})=>{
    if(data.type==='error'){fail(data.message);return}
    if(data.type==='stage'){state(data.message+'…',true);return}
    if(data.type==='reply'){
      const turn={user:waiting.textContent,...data.reply,rating:null}
      turns.push(turn)
      if(turn.spellChecked&&turn.user!==turn.clean)log.append(node('p','Hybrid → '+turn.clean,'correction'))
      waiting=null
      show(turn)
      el('timing').textContent=turn.readingMs+turn.generationMs+' ms'
      input.value=''
      scroll()
    }
    ready=true
    state(readerName+' ready')
    input.readOnly=false
    if(matchMedia('(pointer:fine)').matches)input.focus()
  }
  worker.addEventListener('message',({data})=>{if(data.type==='error')input.readOnly=false})
  worker.postMessage({type:'open',...prefs})
}
el('reset').onclick=()=>{input.value='';input.readOnly=false;start(busy)}
el('export').onclick=()=>{
  const method=prefs.mode==='searchVSS'?'searchVSS on wireVSS · '+manifest.files['wire/search-e17.bin.gz'].sha256.slice(0,12):'wireVSS'
  const header=[method,manifest.model,manifest.files['wire/chat-e18-22.zip'].sha256.slice(0,12),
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
el('composer').onsubmit=e=>{
  e.preventDefault()
  if(busy||!input.value.trim())return
  el('intro').hidden=true
  input.readOnly=true
  waiting=node('p',input.value.trim(),'user')
  log.append(waiting)
  state('Reading…',true)
  scroll()
  worker.postMessage({type:'ask',text:waiting.textContent})
}
for(const b of document.querySelectorAll('.starters button'))b.onclick=()=>{
  input.value=b.textContent;update();input.focus()
}
start(true)
