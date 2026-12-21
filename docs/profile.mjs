const el=id=>document.getElementById(id)
function tag(name,text='',cls=''){
  const n=document.createElement(name)
  n.className=cls
  n.textContent=text
  return n
}
function button(text,action,cls=''){
  const b=tag('button',text,cls)
  b.type='button'
  b.onclick=action
  return b
}
const signals=group=>group.axes.filter(a=>a.score!==null)
const display=a=>a.score??a.hint?.score
const palette=['#126a61','#654ab0','#ae552e','#186b9a','#746036','#aa3d68','#37723d','#514ca3']

function radar(group,large=false,selected){
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
  svg.setAttribute('viewBox','-125 -125 250 250')
  svg.setAttribute('aria-hidden','true')
  const shape=(name,attrs,text)=>{
    const n=document.createElementNS(svg.namespaceURI,name)
    for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v)
    if(text)n.textContent=text
    svg.append(n)
    return n
  }
  const {axes}=group
  const point=(i,r)=>{
    const angle=i*Math.PI*2/axes.length
    return [Math.sin(angle)*r,-Math.cos(angle)*r]
  }
  const color='var(--tone)'
  const size=large?1:2.8
  for(const r of [25,50,75,100]){
    shape('polygon',{points:axes.map((_,i)=>point(i,r)).join(' '),fill:'none',stroke:'#ccdad6','stroke-width':size})
  }
  const known=[]
  axes.forEach((a,i)=>{
    const [x,y]=point(i,100)
    shape('line',{x1:0,y1:0,x2:x,y2:y,stroke:'#c4d6d1','stroke-width':size})
    if(large){
      const [tx,ty]=point(i,114)
      if(selected===a.id)shape('circle',{cx:tx,cy:ty,r:10,fill:color})
      shape('text',{x:tx,y:ty+4,'text-anchor':'middle','font-size':12,'font-weight':650,fill:selected===a.id?'white':'#54716f'},String(i+1))
    }
    if(display(a)!==undefined)known.push({i,a,p:point(i,display(a))})
  })
  if(known.length>=3){
    shape('polygon',{points:known.map(k=>k.p).join(' '),fill:color,opacity:.13})
  }
  known.forEach(({i,a,p},k)=>{
    const next=known[(k+1)%known.length]
    const gap=a.hint||next.a.hint||next.i!==(i+1)%axes.length
    const [x,y]=known.length===1?[0,0]:next.p
    if(known.length!==2||k===0)shape('line',{x1:p[0],y1:p[1],x2:x,y2:y,stroke:color,
      'stroke-width':2*size,'stroke-dasharray':gap?'5 4':'none'})
  })
  for(const {a,p:[cx,cy]} of known){
    if(a.id===selected)shape('circle',{cx,cy,r:10,fill:color,opacity:.16})
    shape('circle',{cx,cy,r:large?4.4:9,fill:a.hint?'white':color,stroke:color,'stroke-width':2*size})
  }
  return svg
}

export function attachProfile(groups,send){
  const view=el('profile-view'),tabs=el('view-tabs'),back=el('profile-return')
  const empty=()=>({turn:0,asked:0,active:false,groups})
  let data=empty(),groupId=groups[0].id,axisId,locked=true
  const focus=(group,axis)=>{
    groupId=group.id
    axisId=axis?.id
    draw()
  }
  const control=(action,label,fields={},cls='')=>{
    const b=button(label,()=>{
      if(action==='clear'&&!confirm('Remove your profile, its questions and answers from this tab?'))return
      send({action,...fields})
    },cls)
    b.dataset.profileAction=action
    b.disabled=locked
    return b
  }
  function choose(name){
    el('board').dataset.view=name
    view.hidden=name!=='profile'
    for(const t of tabs.children){
      const selected=t.id===name+'-tab'
      t.setAttribute('aria-selected',String(selected))
      t.tabIndex=selected?0:-1
    }
    back.hidden=!data.active||!view.hidden
  }
  for(const name of ['profile','diagram']){
    el(name+'-tab').onclick=()=>choose(name)
  }
  tabs.onkeydown=e=>{
    if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return
    e.preventDefault()
    choose(e.key==='Home'?'diagram':e.key==='End'?'profile':view.hidden?'profile':'diagram')
    tabs.querySelector('[aria-selected=true]').focus()
  }
  tabs.hidden=el('explore-profile').hidden=false
  back.onclick=el('explore-profile').onclick=()=>choose('profile')
  function draw(){
    const g=data.groups.find(g=>g.id===groupId)
    const axes=data.groups.flatMap(g=>g.axes)
    const found=axes.filter(a=>a.score!==null).length,guesses=axes.filter(a=>a.hint).length
    view.classList.toggle('in-play',!!data.asked)
    const hero=tag('div','','profile-head')
    const copy=tag('div')
    copy.append(tag('div',data.asked?'Your stories · '+data.turn+(data.turn===1?' answer':' answers'):'A game of self-discovery','eyebrow'),
      tag('h2',data.asked?'Your profile':'What makes you tick?'))
    const actions=tag('div','','profile-actions')
    if(data.active)actions.append(control('skip','Skip'),control('pause','Pause'))
    else actions.append(control('start',data.asked?'Resume':'Start with a story',{},'primary'))
    if(data.turn)actions.append(control('review','Reflect'))
    if(data.asked)actions.append(control('clear','Clear'))
    hero.append(copy,actions)
    const line=tag('p',data.asked?
      found+' of '+axes.length+' dimensions from your words · '+guesses+' possible connections. Select a dimension to see why.':
      'Tell a few stories in your own words. See what connects across eight charts, then decide what fits. Try five to ten answers, skip anything or stop whenever you like.','profile-note')
    if(data.asked){
      const count=tag('span',String(data.turn)+(data.turn===1?' answer':' answers'),'compact-count')
      hero.prepend(count)
    }
    const privacy=tag('p','Rough estimates for reflection. Both ends of each scale are valid. Profile replies stay in memory and are excluded from chat and world downloads. Clear them here or reload.','profile-privacy')
    const cards=tag('div','','profile-grid')
    for(const [i,item] of data.groups.entries()){
      const tile=button('',()=>{focus(item);view.scrollTop=data.asked?0:view.querySelector('.profile-panel').offsetTop},'profile-tile')
      tile.style.setProperty('--tone',palette[i%palette.length])
      tile.setAttribute('aria-pressed',String(item===g))
      const info=tag('span')
      const count=signals(item).length,hints=item.axes.filter(a=>a.hint).length
      info.append(tag('strong',item.name),tag('small',count+' / '+item.axes.length+(hints?' · '+hints+' hinted':'')))
      if(data.turn&&signals(item).some(a=>a.history.at(-1).turn===data.turn))tile.classList.add('updated')
      tile.append(radar(item),info)
      cards.append(tile)
    }
    const panel=tag('div','','profile-panel')
    panel.style.setProperty('--tone',palette[data.groups.indexOf(g)%palette.length])
    const top=tag('div','','profile-panel-title')
    const intro=tag('div')
    intro.append(tag('h3',g.name),tag('p',g.summary))
    top.append(intro)
    if(data.asked)top.append(control('focus','Explore this area',{group:g.id}))
    const body=tag('div','','radar-body')
    const legend=tag('div','','radar-list')
    const selected=g.axes.find(a=>a.id===axisId)??signals(g).sort((a,b)=>b.history.at(-1).turn-a.history.at(-1).turn)[0]??g.axes.find(a=>a.hint)
    for(const [i,a] of g.axes.entries()){
      const b=button('',()=>{
        focus(g,a)
        view.querySelector('.profile-detail')?.scrollIntoView({block:'nearest'})
      },'radar-line')
      b.setAttribute('aria-pressed',String(selected===a))
      const value=display(a)
      b.append(tag('span',String(i+1)),tag('span',a.name),tag('strong',value===undefined?'—':(a.hint?'~':'')+value))
      b.title=a.low+' to '+a.name
      legend.append(b)
    }
    body.append(radar(g,true,selected?.id),legend)
    panel.append(top,body,tag('div','● From your words     ○ Possible link     — Still open','radar-key'))
    if(selected){
      const a=selected
      const detail=tag('div','','profile-detail')
      detail.append(tag('strong',a.low+'  0  →  100  '+a.name))
      if(a.hint){
        const sources=a.hint.sources.map(id=>axes.find(x=>x.id===id))
        detail.append(tag('p',(a.hint.kind==='model'?'Model estimate':'Possible link')+' from '+sources.map(x=>x.name).join(' + ')+'. '+a.hint.reason))
        for(const source of sources){
          const entry=source.history.at(-1)
          detail.append(tag('blockquote',source.name+' · “'+entry.quote+'”'))
        }
        const buttons=tag('div','','profile-actions')
        buttons.append(control('explore','Ask me about this',{axis:a.id}),control('rejectHint','Doesn’t fit',{axis:a.id}))
        detail.append(buttons)
      }else if(a.history.length){
        if(a.mixed)detail.append(tag('p','Your examples point both ways. The context may matter.'))
        if(a.adjustment)detail.append(tag('p','The questionnaire model adjusted this estimate by '+(a.adjustment>0?'+':'')+a.adjustment+' points.'))
        for(const h of [...a.history].reverse()){
          detail.append(tag('blockquote','“'+h.quote+'”'))
          const row=tag('div','','profile-actions')
          const args={axis:a.id,turn:h.turn}
          row.append(tag('small','Answer '+h.turn+' · '+(h.value>=0?a.name:a.low)+(h.confirmed?' · confirmed':'')))
          if(!h.confirmed)row.append(control('confirm','Fits',args))
          row.append(control('reverse','Opposite',args),control('dismiss','Remove',args))
          detail.append(row)
        }
      }else{
        detail.append(tag('p','There is no estimate for this dimension yet.'))
        if(data.asked)detail.append(control('explore','Ask me about this',{axis:a.id}))
      }
      panel.append(detail)
    }
    view.replaceChildren(hero,line)
    if(!data.asked)view.append(privacy,cards,panel)
    else{
      view.append(cards,panel,privacy)
      const chosen=cards.querySelector('[aria-pressed=true]')
      cards.scrollLeft=chosen.offsetLeft-(cards.clientWidth-chosen.offsetWidth)/2
    }
  }
  function paint(snapshot,action){
    const previous=data
    data=snapshot??empty()
    if(!snapshot||action==='clear'){groupId=groups[0].id;axisId=undefined}
    if(data.turn>previous.turn){groupId=data.group;axisId=data.recent;view.scrollTop=0}
    if(action==='start'||action==='clear')view.scrollTop=0
    back.hidden=!data.active||!view.hidden
    draw()
  }
  draw()
  choose(new URL(location.href).searchParams.get('view')==='profile'?'profile':'diagram')
  return {paint,get active(){return data.active},get started(){return data.asked>0},
    lock(value){
      locked=value
      for(const b of view.querySelectorAll('[data-profile-action]'))b.disabled=value
    }}
}
