import {inspector,picker,legend} from './properties.mjs?v=board1'
import {intent} from './build/wire/editor-intent.mjs?v=board1'

const el=id=>document.getElementById(id)
const ns='http://www.w3.org/2000/svg'
const presets={
  row:[[7,18],[20,18],[33,18]],column:[[20,6],[20,18],[20,30]],
  grid:[[12,10],[28,10],[12,26],[28,26]],
  ring:[[20,5],[35,16],[29,30],[11,30],[5,16]],
  hub:[[20,18],[8,6],[32,6],[8,30],[32,30]],
  tree:[[20,6],[7,29],[20,29],[33,29]],flow:[[7,18],[32,6],[32,18],[32,30]]
}
function layoutIcon(name){
  const points=presets[name],svg=document.createElementNS(ns,'svg')
  svg.setAttribute('viewBox','0 0 40 36')
  svg.setAttribute('aria-hidden','true')
  const add=(tag,attrs)=>{
    const child=document.createElementNS(ns,tag)
    for(const [k,v] of Object.entries(attrs))child.setAttribute(k,v)
    svg.append(child)
  }
  if(['tree','hub','flow'].includes(name))
    for(const [x,y] of points.slice(1))add('line',{x1:points[0][0],y1:points[0][1],x2:x,y2:y,stroke:'#91b5ad'})
  for(const [i,[x,y]] of points.entries())add('circle',{cx:x,cy:y,r:4,fill:i?'#34786d':'#d88838'})
  return svg
}

export function attachBoard(submit) {
  const preview=el('preview'),link=el('svg'),sheet=el('sheet'),hits=el('hit-map'),panel=el('inspector')
  const menu=el('layout-list'),select=el('objects')
  let current,zoom=1,busy=true,via='direct',selected='',drag
  function mode(next){
    via=next
    for(const id of ['direct','translated']){
      el(id).setAttribute('aria-selected',String(id===via))
      el(id).tabIndex=id===via?0:-1
    }
    el('surface').setAttribute('aria-labelledby',via)
    el('mode-note').textContent=via==='direct'?'Edit directly · click an object for properties or drag a node.':
      'Each edit goes through the model as English. Compare the result in chat.'
    el('board').dataset.mode=via
  }
  for(const id of ['direct','translated']){
    el(id).onclick=()=>mode(id)
    el(id).onkeydown=e=>{
      if(['ArrowLeft','ArrowRight','Home','End'].includes(e.key)){
        e.preventDefault()
        mode(e.key==='Home'?'direct':e.key==='End'?'translated':via==='direct'?'translated':'direct')
        el(via).focus()
      }
    }
  }
  function scale(value) {
    zoom=Math.max(.5,Math.min(4,value))
    sheet.style.width=sheet.style.height=zoom*100+'%'
    el('fit').textContent=zoom===1?'Fit':Math.round(100*zoom)+'%'
    el('fit').ariaLabel='Fit to board. Current zoom '+Math.round(100*zoom)+' percent'
    el('smaller').disabled=zoom===.5
    el('bigger').disabled=zoom===4
  }
  el('smaller').onclick=()=>scale(zoom-.25)
  el('bigger').onclick=()=>scale(zoom+.25)
  el('fit').onclick=()=>scale(1)
  function send(action){
    if(!current||busy)return
    submit({...action,via},intent(current,action))
  }
  el('undo').onclick=()=>send({kind:current.pending?'cancel':'undo'})
  el('redo').onclick=()=>send({kind:'redo'})
  function showLayouts(open){
    menu.hidden=!open
    el('layouts').setAttribute('aria-expanded',String(open))
  }
  el('layouts').onclick=()=>showLayouts(menu.hidden)
  document.addEventListener('pointerdown',e=>{if(!e.target.closest('.layout-picker'))showLayouts(false)})
  document.addEventListener('keydown',e=>{
    if(e.key!=='Escape')return
    if(!menu.hidden)showLayouts(false)
    else if(drag)cancelDrag()
    else if(!busy)choose('')
  })
  function layoutButtons(){
    menu.replaceChildren()
    for(const preset of current.layouts){
      const b=document.createElement('button')
      b.dataset.layout=preset
      b.append(layoutIcon(preset),preset[0].toUpperCase()+preset.slice(1))
      b.onclick=()=>{
        showLayouts(false)
        const picked=current.objects.find(o=>o.id===selected&&o.kind==='node')
        const first=preset==='hub'?picked?.id||current.objects.find(o=>o.id===current.focus&&o.kind==='node')?.id:undefined
        send({kind:'layout',preset,first})
      }
      menu.append(b)
    }
  }
  function lock(active){
    busy=active
    el('blank').disabled=el('add-object').disabled=busy||!current
    el('undo').disabled=busy||!current?.canUndo
    el('redo').disabled=busy||!current?.canRedo
    el('layouts').disabled=busy||!current||current.objects.filter(o=>o.kind==='node').length<2
    select.disabled=el('legend').disabled=busy||!current?.objects.length
    menu.inert=panel.inert=busy
    hits.style.pointerEvents=busy?'none':''
    if(busy)showLayouts(false)
  }
  function choose(key,notify=false){
    if(!current)return
    selected=key
    el('legend').setAttribute('aria-pressed',String(key==='legend'))
    picker(select,current,selected)
    if(key==='legend')legend(panel,current,id=>choose(id,!!id))
    else inspector(panel,current,key,send,()=>choose(''))
    for(const target of hits.children)target.classList.toggle('picked',target.dataset.id===key)
    if(notify&&key)send({kind:'select',target:key})
  }
  select.onchange=()=>choose(select.value,true)
  el('legend').onclick=()=>choose(selected==='legend'?'':'legend')
  el('add-object').onclick=()=>choose('new')

  // Keep generated SVG in the image. Only whitelisted geometry enters the pointer overlay.
  function overlay(svg){
    const doc=new DOMParser().parseFromString(svg,'image/svg+xml')
    hits.setAttribute('viewBox',doc.documentElement.getAttribute('viewBox'))
    hits.replaceChildren()
    for(const g of doc.querySelectorAll('g[id][data-kind]')){
      const target=document.createElementNS(ns,'g')
      target.dataset.id=g.id
      target.dataset.kind=g.dataset.kind
      for(const e of g.children){
        if(!['rect','polygon','ellipse','polyline'].includes(e.localName))continue
        const item=document.createElementNS(ns,e.localName)
        for(const k of ['x','y','width','height','rx','ry','cx','cy','points'])
          if(e.hasAttribute(k))item.setAttribute(k,e.getAttribute(k))
        target.append(item)
      }
      hits.append(target)
    }
  }
  function eventPoint(e,matrix){return new DOMPoint(e.clientX,e.clientY).matrixTransform(matrix)}
  hits.onpointerdown=e=>{
    if(busy||e.button!==0||drag)return
    const g=e.target.closest('[data-id]')
    if(!g){choose('');return}
    const o=current.objects.find(o=>o.id===g.dataset.id)
    const matrix=hits.getScreenCTM().inverse()
    drag={g,o,matrix,p:eventPoint(e,matrix),pid:e.pointerId,left:e.clientX,top:e.clientY}
    hits.setPointerCapture(e.pointerId)
  }
  hits.onpointermove=e=>{
    if(!drag||drag.pid!==e.pointerId||drag.o.kind!=='node')return
    const {p,matrix,left,top,g}=drag
    if(Math.hypot(e.clientX-left,e.clientY-top)<4&&!drag.moved)return
    const pos=eventPoint(e,matrix)
    drag.dx=Math.round(pos.x-p.x)
    drag.dy=Math.round(pos.y-p.y)
    drag.moved=true
    g.classList.add('dragging')
    g.setAttribute('transform','translate('+drag.dx+' '+drag.dy+')')
  }
  function cancelDrag(){
    if(!drag)return
    drag.g.removeAttribute('transform')
    drag.g.classList.remove('dragging')
    drag=null
  }
  hits.onpointercancel=hits.onlostpointercapture=cancelDrag
  hits.onpointerup=e=>{
    if(!drag||e.pointerId!==drag.pid)return
    const {o,dx,dy,moved}=drag
    cancelDrag()
    if(busy)return
    if(moved&&(dx||dy)){
      selected=o.id
      send({kind:'properties',target:o.id,fields:{x:o.x+dx,y:o.y+dy}})
    }else choose(o.id,true)
  }

  function paint(board,reset=false,turn){
    if(reset){scale(1);selected=''}
    cancelDrag()
    current=board
    const {objects,svg,pending,bars=[]}=board
    const count=kind=>objects.filter(o=>o.kind===kind).length
    const number=(n,word)=>n+' '+word+(n===1?'':'s')
    el('counts').textContent=[number(count('node'),'node'),number(count('edge'),'arrow'),
      ...(count('group')?[number(count('group'),'group')]:[]),...(bars.length?[number(bars.length,'bar')]:[])].join(' · ')
    el('undo').textContent=pending?'Cancel':'Undo'
    const labels=new Map(objects.map(o=>[o.id,o.label]))
    preview.alt=objects.map(o=>o.kind==='edge'?labels.get(o.start)+' → '+labels.get(o.end)+' '+o.label:o.colour+' '+o.kind+' '+o.label).concat(bars.map(([k,v])=>k+' '+v)).join(', ')
    if(preview.src)URL.revokeObjectURL(preview.src)
    link.href=preview.src=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml;charset=utf-8'}))
    link.hidden=preview.hidden=!objects.length&&!bars.length
    el('empty').hidden=!preview.hidden
    el('empty').textContent='Add your first node in the chat or use + Add.'
    el('message').placeholder=pending?'Answer the question…':'Chat or describe a change…'
    overlay(svg)
    if(!menu.children.length)layoutButtons()
    if(selected==='new'&&turn?.status==='changed')selected=current.focus
    if(selected!=='new'&&selected!=='legend'&&!labels.has(selected))selected=''
    if(!objects.length&&selected==='legend')selected=''
    if(turn?.status!=='refused'||panel.hidden||selected==='legend')choose(selected)
    else for(const target of hits.children)target.classList.toggle('picked',target.dataset.id===selected)
  }
  return {paint,lock}
}
