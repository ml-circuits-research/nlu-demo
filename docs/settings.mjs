import {configureApi,apiSettings,notice,label,watchApi} from './model-comparison/api-settings.mjs?v=556896a22c468de6'
import webmeet from './model-comparison/webmeet.mjs?v=31d9f6d6d30f7593'
import {readChatPreferences, saveChatPreferences} from './chat-preferences.mjs?v=5fc0acd4d3f71597';

import {languageOptions,openTranslation,languageName} from './translation.mjs?v=55fc5ac1af6419f1'
import manifest from './build/manifest.mjs?v=7eca66706f9dd0e1'
const mode = document.getElementById('mode');
const reader = document.getElementById('reader');
const spelling = document.getElementById('spell');
const status = document.getElementById('settings-status');
const preferences = readChatPreferences();
const chat=window.frameElement?.chatSettings
if(chat)document.body.classList.add('embedded-settings')
const language=document.getElementById('chat-language')
const note=document.getElementById('chat-language-note')
languageOptions(language)
let selectedLanguage=chat?.language??preferences.language
language.value=selectedLanguage
const locked=()=>{
  if(!chat?.locked())return false
  status.textContent='Finish the current message or download before changing this setting.'
  return true
}
function saveChoice(change){
  const saved=saveChatPreferences({...readChatPreferences(),...change})
  status.textContent=saved?(chat?'Updated this chat and saved for future chats.':'Saved for future chats.'):
    chat?'Applied to this chat only. Your browser blocked storage.':'This browser could not save your settings.'
}
const citations=document.getElementById('knowledge-citations')
citations.checked=chat?.citations??!!preferences.citations
citations.onchange=()=>{
  chat?.setCitations(citations.checked)
  saveChoice({citations:citations.checked})
}
language.onchange=async()=>{
  if(locked()){language.value=selectedLanguage;return}
  const code=language.value
  language.disabled=true
  note.textContent='Preparing '+languageName(code)+'…'
  try{
    if(chat){
      await chat.setLanguage(code,n=>note.textContent=n)
    }else{
      const pack=await openTranslation(code,n=>note.textContent='Downloading translation · '+n+'%')
      pack.close()
    }
    selectedLanguage=code
    saveChoice({language:code})
    note.textContent=code==='en'?'English works without translation.':'Your browser translates between '+languageName(code)+' and English.'
  }catch(error){
    language.value=selectedLanguage
    note.textContent=error.message
  }finally{language.disabled=false}
}
const direct=reader.querySelector('[value="direct"]')
let localReader=preferences.reader,apiSyntax=!!preferences.apiSyntax
const readerName=()=>localReader==='brainvss'?'brainVSS':'rVSS'
function formats(){
  const external=mode.value==='apiLLM'
  if(external)reader.prepend(direct)
  else direct.remove()
  reader.value=external&&!apiSyntax?'direct':localReader
  const name=readerName()
  document.getElementById('reader-note').textContent=external
    ?apiSyntax
      ?'The provider receives '+name+' syntax wires in place of your sentence. The wires include words from your request.'
      :'The provider receives your message as text. '+name+' still supplies the allowed values for tool calls.'
    :mode.value==='toolLLM'?'The model reads text. '+name+' supplies the allowed values for tool calls.'
    :'The local model reads '+name+' syntax wires and the current world.'
  document.getElementById('local-sizes').hidden=external
}
if(manifest.active&&!manifest.active.toolLLM){
  const option=mode.querySelector('[value="toolLLM"]')
  option.disabled=true
  option.hidden=true
  document.getElementById('language-mention').hidden=true
  if(preferences.mode==='toolLLM')preferences.mode='toolVSS'
}
const apiOption=mode.querySelector('[value="apiLLM"]')
const apiSection=document.getElementById('api-section')
let showApi=()=>{}
if(manifest.active){
  apiOption.hidden=false
  apiSection.hidden=mode.value!=='apiLLM'
  const start=document.getElementById('use-api')
  start.onclick=()=>{
    if(!apiSettings()){showApi();return}
    mode.value='apiLLM'
    if(save())location.assign('./')
  }
  showApi=()=>{
    const config=apiSettings()
    document.getElementById('api-config').textContent=config?label(config):'No key saved'
    const enabled=mode.value==='apiLLM'
    start.hidden=!config
    start.textContent=config?'Start API chat with '+config.model:''
    document.getElementById('api-in-use').textContent=enabled
      ?config?'Selected for new chats.':'Save a key to start an API chat.'
      :'New chats use '+mode.value+'. The API is off.'
    document.getElementById('api-description').textContent=notice(config)
  }
  document.getElementById('api-settings').onclick=()=>configureApi(config=>{
    showApi()
    status.textContent=config?'API settings saved for this browser.':'API key cleared from this browser.'
  })
  watchApi(showApi)
  showApi()
}else{
  apiOption.disabled=true
  if(preferences.mode==='apiLLM')preferences.mode='toolVSS'
}
mode.value = preferences.mode;
spelling.value = preferences.spelling;
const contextSize=document.getElementById('context-size')
const planSize=document.getElementById('plan-size')
const limits=document.getElementById('joint-limits')
const capacity=webmeet.joint.toolVSS.positions
for(const field of [contextSize,planSize]){
  field.max=String(capacity)
  field.onchange=()=>{
    if(!field.reportValidity())return
    save()
  }
}
contextSize.value=preferences.contextSize??capacity
planSize.value=preferences.planSize??capacity

document.getElementById('full-window').onclick=()=>{
  contextSize.value=planSize.value=capacity
  save()
}
for(const name of ['toolVSS','wireVSS']){
  document.getElementById(name+'-size').textContent=((webmeet.joint?.[name]??manifest.active?.[name]??manifest.files['wire/'+name+'.zip']).bytes/1e6).toFixed(2)+' MB'
}
function describe(){
  if(mode.value==='wireVSS'){
    document.getElementById('limits-note').textContent='wireVSS 2.2.172 uses the learned cutter-r3 model to split requests. wireVSS chooses the calls for each part from the syntax of the request; names reach it as placeholders. Diagram tools can refine name, property, arrow, size and lookup hints, and refuse a deletion or a rename that the request contradicts. The reply names a node that was mentioned and left unchanged. In the profile, wireVSS scores the dimension of the question; the profile tool adds illustrative scores from keywords and from dimensions that go together. If a lookup fails, place111 can use a position in the same instruction to identify a single existing object. The board, profile, conversation, input and results share up to '+capacity+' positions. Earlier parts can succeed even if a later part fails.'
  }else{
    document.getElementById('limits-note').textContent='Joint100 · Up to '+capacity+' positions. The board, profile, history, current message and tool results share this space. Each call can use several positions. If a request exceeds a limit, its changes are discarded. Larger contexts can be slow.'
  }
  limits.hidden=!webmeet.joint[mode.value]
  formats()
  apiSection.hidden=mode.value!=='apiLLM'
  showApi()
  apiSection.classList.toggle('selected',mode.value==='apiLLM')
  document.getElementById('language-note').hidden=mode.value!=='toolLLM'
  if(!manifest.gemma)return
  document.getElementById('model-size').textContent=Math.ceil(manifest.gemma.parts.reduce((n,p)=>n+p.bytes,0)/1e6)+' MB'
}
describe()
function save() {
  describe()
  if(!limits.hidden&&(!contextSize.reportValidity()||!planSize.reportValidity()))return false
  const budgets=limits.hidden?{}:{contextSize:contextSize.valueAsNumber,planSize:planSize.valueAsNumber}
  const saved=saveChatPreferences({...readChatPreferences(),...budgets,mode:mode.value,reader:localReader,apiSyntax,spelling:spelling.value})
  status.textContent=saved?'Saved for new chats in this browser.':'This browser could not save your settings.'
  return saved
}
mode.addEventListener('change', save);
reader.addEventListener('change',()=>{
  if(reader.value!=='direct')localReader=reader.value
  if(mode.value==='apiLLM')apiSyntax=reader.value!=='direct'
  save()
})
spelling.addEventListener('change', save);

mode.disabled=false
