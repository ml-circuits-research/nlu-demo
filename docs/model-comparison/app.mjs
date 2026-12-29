import {answerReset} from './reset-consent.mjs?v=763f9fba14dc56f7'
import {apiMenu,apiProfile,apiSettings,configureApi,notice,label,watchApi} from './api-settings.mjs?v=cfc162c877042e98'
import {addFeedback} from './feedback.mjs'
import {transcript} from './transcript.mjs'
import {readChatPreferences} from '../chat-preferences.mjs?v=b33ed006e00de131'
import manifest from '../build/manifest.mjs?v=b6bef06b91bae1da'
const $=q=>document.querySelector(q)
const {items,files}=await (await fetch('./manifest.json',{cache:'no-cache'})).json()
const megabytes=n=>(n/1e6).toFixed(1)+' MB'
// Every model of the build, in recommended order, then the external one. The menu order is the order of the panes.
const rank=['textVSA','wireVSS','toolVSS','toolLLM','wireVSA']
const local=[...items].sort((a,b)=>rank.indexOf(a.mode)-rank.indexOf(b.mode)).map(m=>({key:m.name,mode:m.mode,label:m.label??m.mode,
  size:megabytes(m.bytes??manifest.gemma.parts.reduce((n,p)=>n+p.bytes,0)),digest:m.sha256}))
const menu=[...local,{key:'apiLLM',mode:'apiLLM',label:'apiLLM · External',size:'Your API key, charges may apply',digest:apiProfile}]
const requests=[],panes=[],reviews=new Map()
const button=$('#send'),input=$('#request')
const set=(el,text)=>{el.textContent=text}
function block(parent,tag,text){
  const el=document.createElement(tag)
  set(el,text)
  parent.append(el)
  return el
}
const apiPane=()=>panes.find(p=>p.item.mode==='apiLLM')
function refresh(){
  const busy=panes.some(p=>p.busy)
  const active=panes.filter(p=>p.worker)
  button.disabled=busy||active.length===0
  button.firstChild.textContent=active.length>1?'Send to '+active.length+' models ':'Send '
  $('#reset').disabled=busy||requests.length===0
  $('#export').disabled=busy||reviews.size===0
  const api=apiPane()
  $('.local').classList.toggle('external',!!api)
  set($('.local'),api?'External API selected':'Runs in this browser')
  $('#api-warning').hidden=!api
  $('#api-input-group').hidden=!api
  $('#api-input').disabled=busy
  if(api){
    set($('#api-warning'),notice(apiSettings()))
    if(!api.worker)button.disabled=true
  }
}
// Never replay existing requests through a paid service without consent.
const consent=config=>!requests.length||confirm('Replay all '+requests.length+' previous requests through '+label(config)+'? This sends their content and may incur API charges.')
function tick(item){
  if(item.mode==='apiLLM'){
    const config=apiSettings()
    if(!config||!consent(config)){
      item.box.checked=false
      if(!config)configureApi(config=>{
        if(!config)return
        item.box.checked=true
        tick(item)
      })
      return
    }
  }
  const node=$('#pane').content.firstElementChild.cloneNode(true)
  const p={node,item,order:menu.indexOf(item),log:node.querySelector('.results'),status:node.querySelector('.status')}
  set(node.querySelector('h3'),item.label)
  set(node.querySelector('small'),item.size)
  panes.push(p)
  panes.sort((a,b)=>a.order-b.order)
  $('#panes').insertBefore(node,panes[panes.indexOf(p)+1]?.node??null)
  open(p)
}
function untick(item){
  const [p]=panes.splice(panes.findIndex(p=>p.item===item),1)
  p.worker?.terminate()
  p.worker=null
  if(p.url)URL.revokeObjectURL(p.url)
  p.node.remove()
  refresh()
}
function suspendApi(){
  const p=apiPane()
  if(p){
    p.worker?.terminate()
    p.worker=null
    p.busy=false
    set(p.status,'API settings changed. Untick this model or reopen API settings.')
  }
  refresh()
}
$('#api-input').onchange=()=>{
  const p=apiPane(),config=apiSettings()
  if(!p||!config)return
  if(consent(config))open(p)
  else $('#api-input').value=p.inputMode
}
watchApi(suspendApi)
$('#api-settings').onclick=()=>configureApi(config=>{
  suspendApi()
  const p=apiPane()
  if(p&&config&&consent(config))open(p)
})
function open(p){
  p.worker?.terminate()
  p.worker=null
  p.log.replaceChildren()
  p.count=0
  p.busy=false
  p.node.classList.remove('failed')
  const {key:selected,mode,digest}=p.item
  const external=mode==='apiLLM'
  const config=external?apiSettings():undefined
  p.inputMode=$('#api-input').value
  const syntax=p.inputMode==='syntax'
  const model=external?'apiLLM · '+label(config)+' · '+(syntax?(manifest.apiChunker?'syntactic-chunk wires':'rVSS syntax'):'NL Direct')+' · '+apiMenu:selected
  p.busy=true
  refresh()
  const worker=p.worker=new Worker(['wireVSS','textVSA','toolVSS','toolLLM','apiLLM'].includes(mode)?'./worker-4315750bbcc1a2b6.mjs?v=36ee72ed8f3a2840':'./worker.mjs?v=5a9868414157a94d',{type:'module'})
  const fail=reason=>{
    worker.terminate()
    p.worker=null
    p.busy=false
    p.node.classList.add('failed')
    set(p.status,reason)
    refresh()
  }
  worker.onerror=e=>p.worker===worker&&fail(e.message||'Worker could not load. Please reload.')
  p.valid=()=>!external||JSON.stringify(apiSettings())===JSON.stringify(config)
  worker.onmessage=({data})=>{
    if(p.worker!==worker)return
    if(data.type==='confirmDiagramReset'){answerReset(data,p.item.label);return}
    if(data.booted){const {contextSize,planSize}=readChatPreferences();worker.postMessage({start:selected,limits:{contextSize,planSize},api:config?{...config,syntax}:undefined});return}
    if(data.stage){set(p.status,data.stage);return}
    if(data.error&&!p.initialized){fail(data.error);return}
    if(data.svg){
      if(p.url)URL.revokeObjectURL(p.url)
      p.url=URL.createObjectURL(new Blob([data.svg],{type:'image/svg+xml'}))
      p.node.querySelector('img').src=p.url
    }
    if(data.ready)p.initialized=true
    if(data.done||data.error){
      const card=document.createElement('article')
      p.log.prepend(card)
      block(card,'small','Turn '+(p.count+1)+(data.elapsed!=null?'  ·  '+data.elapsed+' ms':''))
      block(card,'p',requests[p.count++])
      const reply=block(card,'h2',data.answer||data.error)
      if(data.failed||data.error)reply.classList.add('fail')
      for(const source of data.evidence||['No result'])block(card,'div',source).className='evidence'
      const detail=block(card,'details','')
      block(detail,'summary','Tool calls · '+(data.failed||data.error?'none applied':data.calls?data.calls.split('\n').length:0))
      const calls=data.calls||'No valid calls'
      block(detail,'pre',calls)
      if(data.events){
        const output=block(card,'details','')
        block(output,'summary','Returned wires')
        block(output,'pre',data.events)
      }
      if(data.apiLines){
        const steps=block(card,'details','')
        block(steps,'summary','API steps')
        block(steps,'pre',data.apiLines.join('\n'))
      }
      if(data.receipts?.length)block(detail,'pre',JSON.stringify(data.receipts,null,2))
      const key=JSON.stringify([selected,p.count,model,digest,reply.textContent,calls,data.evidence,data.apiLines])
      if(!reviews.has(key)){
        const lines=['Model · '+model+' · '+digest.slice(0,12)+' · turn '+p.count,
          'Calls · '+calls,...(data.apiLines??(data.events?['Results · '+data.events]:[])),...(data.evidence??[]).map(t=>'Source · '+t)]
        const turn={user:requests[p.count-1],source:'typed',text:reply.textContent,rating:null,comparison:{lines}}
        const controls=document.createElement('div')
        addFeedback(controls,turn)
        reviews.set(key,{turn,controls,number:p.count,order:p.order})
      }
      card.append(reviews.get(key).controls)
    }
    next(p)
  }
  p.initialized=false
  set(p.status,'Opening model…')
}
function next(p){
  p.busy=p.count<requests.length
  set(p.status,p.busy?'Processing turn '+(p.count+1)+' of '+requests.length:p.item.mode==='apiLLM'?label(apiSettings())+' · '+apiMenu+' · Ready':'Ready')
  if(p.busy){
    if(!p.valid())return suspendApi()
    p.worker.postMessage({text:requests[p.count]})
  }
  refresh()
}
for(const [i,item] of menu.entries()){
  const row=block($('#models'),'label','')
  const box=item.box=document.createElement('input')
  box.type='checkbox'
  box.value=item.key
  row.append(box)
  const title=block(row,'span',''),sep=item.label.indexOf(' · ')
  block(title,'b',sep>0?item.label.slice(0,sep):item.mode)
  if(sep>0)block(title,'span',item.label.slice(sep)).className='detail'
  else if(item.label!==item.mode)block(title,'span',' · '+item.label).className='detail'
  const size=block(row,'small','')
  if(item.mode==='apiLLM'){size.append('API key');block(size,'span',', charges may apply').className='detail'}
  else set(size,item.size)
  box.onchange=()=>(box.checked?tick:untick)(item)
  // The first two recommended local models. Each of the others loads its weights only when it is ticked.
  if(item.mode!=='apiLLM'&&i<2){box.checked=true;tick(item)}
}
set($('#shared'),'Models that read syntax also use the rVSS reader, '+megabytes(manifest.files['nlu/rvss.zip'].bytes)+'; textVSA, toolLLM and apiLLM use syntacticChunker, '+megabytes(manifest.sizes['nlu/chunker-i8.sc.gz'])+'.')
$('form').onsubmit=e=>{
  e.preventDefault()
  if(!input.value.trim()||button.disabled)return
  requests.push(input.value.trim())
  input.value=''
  for(const p of panes)if(p.worker)next(p)
  input.focus()
}
input.onkeydown=e=>{
  if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();$('form').requestSubmit()}
}
$('#export').onclick=()=>{
  const turns=[...reviews.values()].sort((a,b)=>a.number-b.number||a.order-b.order).map(r=>r.turn)
  const file=new Blob([transcript('WireVM · Model comparison · rVSS','browser',turns)],{type:'text/plain;charset=utf-8'})
  const a=document.createElement('a')
  a.href=URL.createObjectURL(file)
  a.download='circuit-chat-rvss-'+Date.now()+'.txt'
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
$('#reset').onclick=()=>{
  if([...reviews.values()].some(r=>r.turn.rating)&&!confirm('Start over and clear ratings? Use Save chat first to keep them.'))return
  reviews.clear()
  requests.length=0
  for(const p of panes)if(p.worker){
    p.log.replaceChildren()
    p.count=0
    p.busy=true
    p.worker.postMessage({reset:true})
  }
  refresh()
}
