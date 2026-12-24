import {handles} from './handles.mjs?v=e1e0938c2017f155'
import {floating} from './floating.mjs?v=97587430c8c729ae'
import {inspector,picker,legend} from './properties.mjs?v=475ca6e61a45b1aa'
import {intent} from './model-comparison/wireVMTools/diagram/intent.mjs?v=c9ee1d77cd65cf9c'

const el=id=>document.getElementById(id)
const ns='http://www.w3.org/2000/svg'
const presets={
  row:[[7,18],[20,18],[33,18]],column:[[20,6],[20,18],[20,30]],
  grid:[[12,10],[28,10],[12,26],[28,26]],
  ring:[[20,5],[35,16],[29,30],[11,30],[5,16]],
  hub:[[20,18],[8,6],[32,6],[8,30],[32,30]],
  tree:[[20,6],[7,29],[20,29],[33,29]],flow:[[7,18],[32,6],[32,18],[32,30]],
  triangle:[[20,5],[28,18],[35,31],[20,31],[5,31],[13,18]],
  square:[[7,5],[24,5],[33,14],[33,31],[16,31],[7,22]],
  diamond:[[20,5],[29,14],[29,22],[20,31],[11,22],[11,14]],
  pentagon:[[20,5],[31,13],[30,26],[20,31],[10,26],[9,13]],
  hexagon:[[20,5],[31,12],[31,25],[20,31],[9,25],[9,12]],
  octagon:[[20,5],[30,12],[30,24],[20,31],[10,24],[10,12]],
  oval:[[20,7],[35,12],[35,24],[20,29],[5,24],[5,12]],
  heart:[[20,10],[33,5],[31,19],[20,31],[9,19],[7,5]],
  eight:[[35,23],[22,21],[10,13],[5,23],[18,21],[30,13]],
  arc:[[5,25],[8,16],[15,11],[25,11],[32,16],[35,25]],
  horseshoe:[[7,5],[7,21],[12,31],[28,31],[33,21],[33,5]],
  vee:[[5,6],[11,18],[17,30],[23,30],[29,18],[35,6]],
  wave:[[5,18],[11,14],[17,15],[23,21],[29,22],[35,18]],
  spiral:[[17,13],[13,21],[10,6],[26,5],[30,21],[17,31]],
  zigzag:[[5,15],[11,21],[17,15],[23,21],[29,15],[35,21]],
  stairs:[[5,8],[15,8],[15,18],[25,18],[25,28],[35,28]],
  diagonal:[[7,5],[12,10],[17,15],[23,21],[28,26],[33,31]],
  snake:[[5,11],[20,11],[35,11],[35,26],[20,26],[5,26]],
  ladder:[[14,5],[27,5],[14,18],[27,18],[14,31],[27,31]],
  honeycomb:[[5,13],[17,13],[29,13],[11,23],[23,23],[35,23]],
  pyramid:[[20,5],[13,18],[27,18],[6,31],[20,31],[34,31]],
  funnel:[[34,5],[20,5],[6,5],[27,18],[13,18],[20,31]],
  cross:[[15,18],[25,18],[15,28],[5,18],[15,8],[35,18]],
  fan:[[20,30],[5,13],[12,8],[20,6],[28,8],[35,13]],
  sunflower:[[20,18],[25,23],[11,17],[29,11],[18,31],[12,5]]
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
  let current,zoom=1,busy=true,selected='',frame
  const place=floating(panel,el('surface'))
  const edit=handles(hits,(id,fields,gesture)=>{
    selected=id
    send({kind:'properties',target:id,fields,...gesture})
  },choose)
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
  el('fit').onclick=()=>{scale(1);frame=null;if(current)paint(current)}
  function send(action){
    if(!current||busy)return
    submit({...action,via:'translated'},intent(current,action))
  }
  el('undo').onclick=()=>send({kind:current.pending?'cancel':'undo'})
  el('redo').onclick=()=>send({kind:'redo'})
  // The box shows the setting of the conversation and never its own state: a tap asks for the other value
  // and the drawing that comes back sets the box.
  el('sketching').onclick=event=>{
    event.preventDefault()
    event.stopPropagation()
    if(current&&!busy)submit({kind:'setting',sketching:current.sketching===false})
  }
  function showLayouts(open){
    menu.hidden=!open
    el('layouts').setAttribute('aria-expanded',String(open))
  }
  el('layouts').onclick=()=>showLayouts(menu.hidden)
  document.addEventListener('pointerdown',e=>{if(!e.target.closest('.layout-picker'))showLayouts(false)})
  document.addEventListener('keydown',e=>{
    if(e.key!=='Escape')return
    if(!menu.hidden)showLayouts(false)
    else if(!edit.cancel()&&!busy)choose('')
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
    el('sketching').disabled=busy||!current
    if(current)el('sketching').checked=current.sketching!==false
    el('layouts').disabled=busy||!current
    select.disabled=el('legend').disabled=busy||!current?.objects.length
    menu.inert=panel.inert=busy
    hits.style.pointerEvents=busy?'none':''
    if(busy){edit.cancel();showLayouts(false)}
  }
  function choose(key,notify=false){
    if(!current)return
    const resetPanel=key!==selected
    selected=key
    el('legend').setAttribute('aria-pressed',String(key==='legend'))
    picker(select,current,selected)
    if(key==='legend')legend(panel,current,id=>choose(id,!!id))
    else inspector(panel,current,key,send,()=>choose(''))
    for(const target of hits.children)target.classList.toggle('picked',target.dataset.id===key)
    if(resetPanel)panel.scrollTop=0
    place(Array.from(hits.children).find(g=>g.dataset.id===key),resetPanel)
    edit.display(current,key)
    if(notify&&key)send({kind:'select',target:key})
  }
  select.onchange=()=>choose(select.value,true)
  el('legend').onclick=()=>choose(selected==='legend'?'':'legend')
  el('add-object').onclick=()=>choose('new')
  const showIds=on=>{hits.classList.toggle('no-ids',!on);el('ids').setAttribute('aria-pressed',String(on))}
  let idsOn=true
  try{idsOn=localStorage.getItem('webmeet.ids')!=='0'}catch{}
  showIds(idsOn)
  el('ids').onclick=()=>{idsOn=!idsOn;showIds(idsOn);try{localStorage.setItem('webmeet.ids',idsOn?'1':'0')}catch{}}

  // Keep generated SVG in the image. Only whitelisted geometry enters the pointer overlay.
  function overlay(doc){
    hits.setAttribute('viewBox',doc.documentElement.getAttribute('viewBox'))
    hits.replaceChildren()
    const view=hits.viewBox.baseVal,unit=view.width/(hits.clientWidth||view.width||1)
    for(const g of doc.querySelectorAll('g[id][data-kind]')){
      const target=document.createElementNS(ns,'g')
      target.dataset.id=g.id
      target.dataset.kind=g.dataset.kind
      for(const e of g.children){
        if(!['rect','polygon','ellipse','polyline'].includes(e.localName))continue
        if(e.localName==='polyline'&&g.dataset.kind!=='edge')continue
        const item=document.createElementNS(ns,e.localName)
        for(const k of ['x','y','width','height','rx','ry','cx','cy','points'])
          if(e.hasAttribute(k))item.setAttribute(k,e.getAttribute(k))
        target.append(item)
      }
      hits.append(target)
      const number=g.id.startsWith('obj')?g.id.slice(3):'',letter={node:'n',edge:'a'}[g.dataset.kind],shape=target.firstElementChild
      if(!letter||!number||!shape)continue
      let at
      try{
        if(letter==='a'){const p=shape.getPointAtLength(shape.getTotalLength()/2);at=[p.x+6*unit,p.y-6*unit]}
        else{const box=shape.getBBox();at=[box.x+box.width+3*unit,box.y-3*unit]}
      }catch{continue}
      const tag=document.createElementNS(ns,'text')
      tag.setAttribute('class','oid')
      tag.setAttribute('x',at[0]);tag.setAttribute('y',at[1]);tag.setAttribute('font-size',11*unit)
      tag.textContent=letter+number
      target.append(tag)
    }
  }
  // Freeze the on-screen frame across selections and edits that fit. The downloaded
  // SVG always has its own tightly fitted viewBox. Fit explicitly recentres the board.
  function content(doc){
    const xs=[],ys=[],n=(e,k)=>Number(e.getAttribute(k))
    const put=(list,...values)=>{if(values.every(Number.isFinite))list.push(...values)}
    for(const e of doc.querySelectorAll('g[data-kind] *')){
      if(e.localName==='rect'){put(xs,n(e,'x'),n(e,'x')+n(e,'width'));put(ys,n(e,'y'),n(e,'y')+n(e,'height'))}
      else if(e.localName==='ellipse'){put(xs,n(e,'cx')-n(e,'rx'),n(e,'cx')+n(e,'rx'));put(ys,n(e,'cy')-n(e,'ry'),n(e,'cy')+n(e,'ry'))}
      else if(e.localName==='polygon'||e.localName==='polyline')(e.getAttribute('points')??'').trim().split(/[\s,]+/).map(Number).forEach((v,i)=>put(i%2?ys:xs,v))
      else if(e.localName==='text'&&e.hasAttribute('x')){const half=4.8*e.textContent.length;put(xs,n(e,'x')-half,n(e,'x')+half);put(ys,n(e,'y')-14,n(e,'y')+8)}
    }
    if(!xs.length||!ys.length)return null
    const m=40,w=Math.max(460,Math.max(...xs)-Math.min(...xs)+2*m),h=Math.max(320,Math.max(...ys)-Math.min(...ys)+2*m)
    return [Math.round((Math.min(...xs)+Math.max(...xs)-w)/2),Math.round((Math.min(...ys)+Math.max(...ys)-h)/2),Math.round(w),Math.round(h)]
  }
  let shownLayout
  function project(svg,reset,changed){
    const doc=new DOMParser().parseFromString(svg,'image/svg+xml'),root=doc.documentElement
    const next=(current?.bars?.length?null:content(doc))??root.getAttribute('viewBox').split(' ').map(Number)
    const relaid=shownLayout!==undefined&&shownLayout!==current?.layout
    shownLayout=current?.layout
    const loose=frame&&next[2]<frame[2]*.72&&next[3]<frame[3]*.72
    if(reset||relaid||!frame||loose||next.some((v,i)=>i<2?v<frame[i]-8:v+next[i-2]>frame[i]+frame[i-2]+8))
      frame=next
    const [x,y,w,h]=frame
    for(const [k,v] of Object.entries({width:w,height:h,viewBox:frame.join(' ')}))root.setAttribute(k,v)
    root.firstElementChild.setAttribute('fill','transparent')
    overlay(doc)
    // The preview can animate. Export and world history retain the verified SVG.
    if(changed?.size){
      const motion=!matchMedia('(prefers-reduced-motion: reduce)').matches
      const moving=[...changed.values()].some(({old,item})=>old&&(old.x!==item.x||old.y!==item.y))
      const groups=[...root.querySelectorAll('g[id][data-kind]')]
      const animate=(group,tag,attrs)=>{
        const node=doc.createElementNS(ns,tag)
        for(const [key,v] of Object.entries(attrs))node.setAttribute(key,v)
        group.append(node)
      }
      let delay=0
      for(const group of groups.sort((a,b)=>Number(b.dataset.kind==='node')-Number(a.dataset.kind==='node'))){
        const item=current.objects.find(o=>o.id===group.id)
        if(!item)continue
        const edge=item.kind==='edge'
        const text=group.querySelector('text')
        if(text&&!edge&&item.extent&&!item.font){
          const [width,height,font]=item.extent
          const room=(item.shape==='diamond'||item.shape==='star' ? .52 : .8)*width
          const size=Math.max(font,Math.min(font*1.55,room/(.63*item.label.length),height*.32))
          text.setAttribute('font-size',size)
          text.setAttribute('font-weight',550)
          text.setAttribute('y',item.y+size*.34)
        }
        if(!edge)for(const paint of group.querySelectorAll('[stroke-width]'))paint.setAttribute('stroke-width',3.6)
        if(!motion||!changed.has(item.id)&&!(edge&&moving))continue
        const old=changed.get(item.id)?.old
        const start=moving?edge?430:0:delay
        if(!edge&&old&&(old.x!==item.x||old.y!==item.y)){
          animate(group,'animateTransform',{attributeName:'transform',type:'translate',
            from:(old.x-item.x)+' '+(old.y-item.y),to:'0 0',dur:'.58s',calcMode:'spline',keySplines:'.24 .72 .26 1'})
        }else{
          // A single timeline leaves the base drawing visible if motion is disabled.
          const duration=start+480
          animate(group,'animate',{attributeName:'opacity',values:start?'0;0;1':'0.28;1',
            keyTimes:start?'0;'+start/duration+';1':'0;1',dur:duration+'ms'})
        }
        if(edge&&group.querySelector('polyline')&&!moving&&item.style==='solid'){
          const line=group.querySelector('polyline')
          line.setAttribute('pathLength','1')
          animate(line,'animate',{attributeName:'stroke-dasharray',values:'0 1;1 1',begin:start+'ms',dur:'.5s'})
        }
        delay=Math.min(1300,delay+135)
      }
    }
    return new XMLSerializer().serializeToString(root)
  }
  function paint(board,reset=false,turn){
    if(reset){scale(1);selected=''}
    edit.cancel()
    const fresh=!current?.objects.length||!board.objects.length||turn?.program?.includes('tool.draw-layout')
    let changed
    if(document.body.classList.contains('presenting')&&turn?.status==='changed'){
      const old=new Map(current?.objects.map(o=>[o.id,o]))
      changed=new Map(board.objects.filter(o=>JSON.stringify(old.get(o.id))!==JSON.stringify(o)).map(item=>[item.id,{old:old.get(item.id),item}]))
    }
    current=board
    const {objects,svg,pending,bars=[]}=board
    const count=kind=>objects.filter(o=>o.kind===kind).length
    const number=(n,word)=>n+' '+word+(n===1?'':'s')
    el('counts').textContent=[number(count('node'),'node'),number(count('edge'),'arrow'),
      ...(count('group')?[number(count('group'),'group')]:[]),...(bars.length?[number(bars.length,'bar')]:[])].join(' · ')
    el('undo').classList.toggle('cancel',!!pending)
    el('undo').title=pending?'Cancel':'Undo'
    el('undo').setAttribute('aria-label',el('undo').title)
    const labels=new Map(objects.map(o=>[o.id,o.label]))
    preview.alt=objects.map(o=>o.kind==='edge'?labels.get(o.start)+' → '+labels.get(o.end)+' '+o.label:o.colour+' '+o.kind+' '+o.label).concat(bars.map(([k,v])=>k+' '+v)).join(', ')
    if(preview.src)URL.revokeObjectURL(preview.src)
    if(link.hasAttribute('href'))URL.revokeObjectURL(link.href)
    const image=text=>URL.createObjectURL(new Blob([text],{type:'image/svg+xml;charset=utf-8'}))
    link.href=image(svg)
    preview.src=image(project(svg,reset||fresh,changed))
    link.hidden=preview.hidden=!objects.length&&!bars.length
    el('empty').hidden=!preview.hidden
    el('empty').textContent='Add your first node in the chat or use + Add.'
    el('message').placeholder=pending?'Answer the question…':'Describe your project or ask a question…'
    if(!menu.children.length)layoutButtons()
    const preset=board.layout||'row'
    const name=preset[0].toUpperCase()+preset.slice(1)
    const layouts=el('layouts')
    layouts.textContent=name+' ▾'
    layouts.title='Layout · '+name+(board.manualLayout?' · manual positions preserved':' · used for new nodes')
    layouts.setAttribute('aria-label',layouts.title)
    for(const b of menu.children)b.setAttribute('aria-pressed',String(b.dataset.layout===preset))
    if(selected==='new'&&turn?.status==='changed')selected=current.focus
    if(selected!=='new'&&selected!=='legend'&&!labels.has(selected))selected=''
    if(!objects.length&&selected==='legend')selected=''
    if(turn?.status!=='refused'||panel.hidden||selected==='legend')choose(selected)
    else{
      for(const target of hits.children)target.classList.toggle('picked',target.dataset.id===selected)
      edit.display(current,selected)
    }
  }
  return {paint,lock}
}
