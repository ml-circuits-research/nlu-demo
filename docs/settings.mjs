import {configureApi,apiSettings,notice,label,watchApi} from './model-comparison/api-settings.mjs?v=cfc162c877042e98'
import webmeet from './model-comparison/webmeet.mjs?v=7aab829904d99764'
import {readChatPreferences, saveChatPreferences} from './chat-preferences.mjs?v=b33ed006e00de131';

import {languageOptions,openTranslation,languageName} from './translation.mjs?v=55fc5ac1af6419f1'
import manifest from './build/manifest.mjs?v=efe1f9e2d7dcb090'
const mode = document.getElementById('mode');
const reader = document.getElementById('reader');
const spelling = document.getElementById('spell');
const status = document.getElementById('settings-status');
const preferences = readChatPreferences();
const chat=window.frameElement?.chatSettings
if(chat){
  document.body.classList.add('embedded-settings')
  // A link opened inside the panel would take the place of the settings.
  for(const a of document.querySelectorAll('.page a'))a.target='_blank'
}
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
const direct=reader.querySelector('[value="direct"]'),rvssOpt=reader.querySelector('[value="rvss"]'),brainOpt=reader.querySelector('[value="brainvss"]')
const readerRow=reader.closest('.setting')
const chunkerOpt=new Option('syntacticChunker · syntactic-chunk wires','chunker')
let localReader=preferences.reader,apiSyntax=!!preferences.apiSyntax
const readerName=()=>localReader==='brainvss'?'brainVSS':'rVSS'
function formats(){
  const external=mode.value==='apiLLM',apiChunk=external&&!!manifest.apiChunker
  const usesChunker=!external&&!!manifest.active?.[mode.value]?.joint?.syntacticChunker
  if(readerRow)readerRow.hidden=usesChunker
  if(apiChunk)reader.replaceChildren(direct,chunkerOpt)
  else reader.replaceChildren(...(external?[direct]:[]),rvssOpt,brainOpt)
  reader.value=apiChunk?(apiSyntax?'chunker':'direct'):external&&!apiSyntax?'direct':localReader
  const name=readerName()
  document.getElementById('reader-note').textContent=apiChunk
    ?apiSyntax?'The provider receives syntactic-chunk wires from syntacticChunker, which include words from your request; rVSS is not downloaded.':'The provider receives your message as text. syntacticChunker supplies the chunks and allowed values; rVSS is not downloaded.'
    :external?apiSyntax?'The provider receives '+name+' wires, which include words from your request.':'The provider receives your message as text.'
    :usesChunker?'This engine uses syntacticChunker instead of a syntax reader; rVSS is not downloaded.'
    :mode.value==='toolLLM'?'The model reads text. '+name+' supplies the allowed values.'
    :name==='rVSS'?'The format used in training.':'The local models were trained on rVSS.'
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
const spellingNotes={browser:'Accept the suggestions before you send.',symbolic:'Corrections are automatic. The details under the reply show them.',off:''}
function setLimitsNote(isToolLLM){const el=document.getElementById('limits-note');if(el)el.textContent=isToolLLM?'Max tool calls per part (up to '+capacity+').':'Up to '+capacity+'. Larger contexts can be slow.'}
function describe(){
  document.getElementById('spell-note').textContent=spellingNotes[spelling.value]
  const isToolLLM=mode.value==='toolLLM'
  limits.hidden=!webmeet.joint[mode.value]
  contextSize.closest('div').hidden=isToolLLM
  document.getElementById('full-window').hidden=isToolLLM
  setLimitsNote(isToolLLM)
  formats()
  apiSection.hidden=mode.value!=='apiLLM'
  showApi()
  apiSection.classList.toggle('selected',mode.value==='apiLLM')
}
// Names and sizes come from the manifest of this build, never from this page.
const size=(...bytes)=>{
  const n=bytes.reduce((a,b)=>a+b,0)
  return n>=1e6?(n/1e6).toFixed(1)+' MB':n?Math.round(n/1e3)+' KB':'size not stated'
}
function about(){
  const set=(id,text)=>{document.getElementById(id).textContent=text}
  const file=name=>manifest.files[name].bytes,part=name=>manifest.sizes?.[name]
  for(const name of ['toolVSS','wireVSS','textVSA']){
    const {label,bytes}=manifest.active[name]
    mode.querySelector('[value="'+name+'"]').textContent=label
    set(name+'-name',label.split(' · ').slice(0,2).join(' '))
    set(name+'-size',size(bytes))
  }
  const {partition,referenceSearch,terms,links}=manifest.active.wireVSS.joint
  set('cutter-name',partition.name.replace('.json',''))
  set('cutter-size',size(part(partition.name)))
  set('place-name',referenceSearch)
  set('profile-size',size(part(terms),part(links)))
  if(document.getElementById('chunker-size'))set('chunker-size',size(part('nlu/chunker-i8.sc.gz')))
  if(document.getElementById('smalltalk-size'))set('smalltalk-size',size(part('twice-smallTalk-afe415854647.zip')))
  if(document.getElementById('reasoning-size'))set('reasoning-size',size(part('twice-reasoning-94bfa66d7274.zip')))
  if(document.getElementById('commonsense-size'))set('commonsense-size',size(part('commonsense.json.gz')))
  for(const name of ['rvss','brainvss'])set(name+'-size',size(file('nlu/'+name+'.zip')))
  set('spell-size',size(file('spell/spell-assets.zip'),file('spell/symbolic-spell.mjs')))
  set('capacity',capacity)
  setLimitsNote(mode.value==='toolLLM')
  if(!manifest.active.toolLLM||!manifest.gemma)return
  const weights=size(...manifest.gemma.parts.map(p=>p.bytes))
  set('toolLLM-size',weights+' · this browser')
  set('model-size',weights)
  document.getElementById('language-note').hidden=false
}
about()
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
  if(reader.value!=='direct'&&reader.value!=='chunker')localReader=reader.value
  if(mode.value==='apiLLM')apiSyntax=reader.value!=='direct'
  save()
})
spelling.addEventListener('change', save);

mode.disabled=false
