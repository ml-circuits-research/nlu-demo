import {transcript} from './transcript.mjs?v=edit1'
import {readChatPreferences} from './chat-preferences.mjs?v=edit1'
import manifest from './build/manifest.mjs?v=edit1'
import {attachBoard} from './board.mjs?v=edit1'
const el=id=>document.getElementById(id)
const prefs=readChatPreferences()
const boardModes=['toolVSS','wireVSS']
const override=new URL(location.href).searchParams.get('mode')
if(boardModes.includes(override))prefs.mode=override
const drawing=boardModes.includes(prefs.mode)
el('mode-title').textContent=prefs.mode+' · English'
el('manual').hidden=!drawing
const model=drawing?manifest.drawing:manifest.model
document.body.classList.toggle('drawing',drawing)
el('chat-intro').hidden=el('diagram-link').hidden=drawing
el('board').hidden=el('drawing-intro').hidden=!drawing
let controlLabel,blank=false
const board=drawing?attachBoard((type,label)=>{
  controlLabel=label
  state('Updating…',true)
  worker.postMessage({type})
}):null
const input=el('message'),log=el('log')
const turns=[]
let worker,busy=true,ready=false,waiting
const readerName=prefs.reader==='brainvss'?'brainVSS':'rVSS'
el('active-reader').textContent=readerName
el('active-mode').textContent=drawing?prefs.mode:prefs.mode+' · '+model.split(' · ')[0]
input.spellcheck=prefs.spelling==='browser'
input.setAttribute('autocorrect',input.spellcheck?'on':'off')
el('spelling').textContent=({browser:'Browser',symbolic:'Hybrid',off:'Off'})[prefs.spelling]
function node(tag,content,cls='') {
  const n=document.createElement(tag)
  n.className=cls
  n.textContent=content
  return n
}
function update(){
  el('send').disabled=busy||!input.value.trim()
  el('export').disabled=!turns.length
  board?.lock(busy)
  el('help').disabled=el('samples').disabled=busy
}
function scroll(){el('scroll').scrollTop=el('scroll').scrollHeight}
if(drawing)window.addEventListener("resize",()=>{if(turns.length)scroll()})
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
  const title=node('div',turn.failure?'No decoded reply':'Circuit Chat','who')
  block.append(title)
  if(turn.catalog){
    block.append(node('p',turn.exampleList?'Choose a step to put it in the message box.':'Drawing and chat tools'))
    const list=node('div','','reference')
    for(const [heading,body] of Object.entries(turn.catalog)){
      const entry=node('details','')
      entry.append(node('summary',heading))
      if(turn.exampleList){
        for(const text of body.split('|')){
          const b=node('button',text)
          b.onclick=()=>{if(!busy){input.value=text;update();input.focus()}}
          entry.append(b)
        }
      }else entry.append(node('p',body))
      list.append(entry)
    }
    block.append(list)
  }else block.append(node('p',turn.failure||turn.text))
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
  if(!turn.failure&&!turn.command)block.append(rating)
  const details=node('details','')
  details.append(node('summary',drawing?'Inspect steps · '+turn.status:'Inspect circuits · '+turn.wires+' wires'))
  if(turn.spellChecked){
    const changed=turn.clean!==turn.user
    details.append(node('h3',changed?'Hybrid corrected the input':'Hybrid checked the input · unchanged'))
    if(changed)details.append(node('p',turn.clean))
  }else if(turn.spelling==='browser')details.append(node('p','Browser spelling · received the submitted text. Native edits are unavailable.'))
  if(turn.copyRetry)details.append(node('p','Repeated copy detected. This reply used only the current message.'))
  details.append(node('h3','Input · '+readerName),node('pre',turn.input.join('\n\n')))
  if(drawing){
    details.append(node('h3',turn.command?'Direct tool':'Proposed calls'),node('pre',turn.program||'No complete program.'))
    details.append(node('h3','Execution'),node('pre',turn.trace.map(t=>t.action+(t.result?' → '+t.result:'')).join('\n')))
    if(turn.status==='refused')details.append(node('p','The entire turn was rolled back.'))
  }
  else details.append(node('h3','Output · '+turn.mode),node('pre',turn.output.join('\n\n')))
  if(drawing&&turn.output.length)details.append(node('h3','Speech · SOP Lang'),node('pre',turn.output.join('\n\n')))
  if(!drawing&&!turn.failure)details.append(node('p',(turn.drift==null?'':turn.drift+' VSA differences · ')+(turn.cosine==null?'':'Reply cosine '+turn.cosine.toFixed(3)+' · ')+turn.valid.filter(Boolean).length+'/'+turn.valid.length+
    ' valid circuits · '+turn.status+' · prior exchanges in context '+turn.historyTurns+
    (turn.repeated?' · sentence reused from previous reply':'')+(turn.trimmed?' · context shortened':'')+' · '+turn.readingMs+' ms reading · '+turn.generationMs+' ms generation'))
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
  worker=new Worker(new URL('./worker.mjs?v=edit1',import.meta.url),{type:'module'})
  worker.onerror=e=>{ready=false;fail(e.message||'Cannot open the local worker. Reload to retry.')}
  worker.onmessage=({data})=>{
    if(data.type==='error'){fail(data.message);return}
    if(data.type==='stage'){state(data.message+'…',true);return}
    if(data.board)board.paint(data.board,data.type==='ready')
    if(data.type==='board'){
      turns.push({control:controlLabel})
      log.append(node('p',controlLabel,'correction'))
      scroll()
    }
    if(data.type==='reply'){
      const {board:scene,...reply}=data.reply
      if(scene)board.paint(scene)
      const turn={user:waiting.textContent,...reply,rating:null}
      turns.push(turn)
      if(turn.spellChecked&&turn.user!==turn.clean)log.append(node('p','Hybrid → '+turn.clean,'correction'))
      waiting=null
      show(turn)
      el('timing').textContent=turn.readingMs+turn.generationMs+' ms'
      if(!turn.command)input.value=''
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
function restart(empty){
  if(drawing&&ready&&turns.length&&!confirm('Reset this chat and diagram? Download your SVG first if you want to keep it.'))return
  input.value=''
  input.readOnly=false
  start(busy,empty)
}
el('reset').onclick=()=>restart(false)
el('blank').onclick=()=>restart(true)
el('export').onclick=()=>{
  const header=[prefs.mode,model+(drawing?(blank?' · blank':' · sample'):''),manifest.files['wire/'+prefs.mode+'.zip'].sha256.slice(0,12),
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
el('help').onclick=()=>submit('help')
el('samples').onclick=()=>submit('examples')
function submit(command){
  if(busy||(!command&&!input.value.trim()))return
  el('intro').hidden=true
  input.readOnly=true
  waiting=node('p',command?(command==='help'?'Help':'Examples'):input.value.trim(),'user')
  log.append(waiting)
  state('Reading…',true)
  scroll()
  worker.postMessage({type:'ask',text:waiting.textContent,command})
}
for(const b of document.querySelectorAll('.starters button'))b.onclick=()=>{
  input.value=b.textContent;update();input.focus()
}
start(true)
