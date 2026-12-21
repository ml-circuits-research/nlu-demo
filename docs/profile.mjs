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

export function attachProfile(groups,frameworks,{preview=false}={}){
  const view=el('profile-view'),tabs=el('view-tabs')
  const empty=()=>({turn:0,asked:0,active:false,groups})
  let data=empty(),groupId=groups[0].id,axisId
  const focus=(group,axis)=>{
    groupId=group.id
    axisId=axis?.id
    draw()
  }
  function choose(name){
    el('board').dataset.view=name
    view.hidden=name!=='profile'
    for(const t of tabs.children){
      const selected=t.id===name+'-tab'
      t.setAttribute('aria-selected',String(selected))
      t.tabIndex=selected?0:-1
    }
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
  tabs.hidden=false
  view.classList.toggle('preview',preview)
  function draw(){
    const g=data.groups.find(g=>g.id===groupId)
    const axes=data.groups.flatMap(g=>g.axes)
    const found=axes.filter(a=>a.score!==null).length,guesses=axes.filter(a=>a.hint).length
    view.classList.toggle('in-play',!!data.asked)
    const hero=tag('div','','profile-head')
    const copy=tag('div')
    copy.append(tag('div',data.asked?'Your stories · '+data.turn+(data.turn===1?' answer':' answers'):'Profile · 8 charts','eyebrow'),
      tag('h2',preview?'Explore your profile':data.asked?'Your profile':'What will show up here?'))
    hero.append(copy)
    const line=tag('p',preview?'Chart preview · The current chat cannot score these dimensions yet. Choose a chart to explore its axes.':data.asked?
      found+' from your words · '+guesses+' possible links. Choose a dimension to see what led to it.':
      'Your first story is enough to begin. Pick a chart to see what it means. Unexplored areas stay blank.','profile-note')
    if(data.asked&&data.turn){
      const count=tag('span',String(data.turn)+(data.turn===1?' answer':' answers'),'compact-count')
      hero.prepend(count)
    }
    const privacy=tag('p','Rough estimates for reflection. Both ends of each scale are valid. Profile replies stay in memory and are excluded from chat and world downloads. Reload to start over.','profile-privacy')
    const cards=tag('div','','profile-grid')
    for(const [i,item] of data.groups.entries()){
      const tile=button('',()=>{
        const offset=cards.scrollLeft
        focus(item)
        const next=view.querySelector('.profile-grid')
        next.scrollLeft=offset
        next.children[i].focus({preventScroll:true})
        if(preview)next.children[i].scrollIntoView({block:'nearest',inline:'nearest'})
        else view.scrollTop=data.asked?0:view.querySelector('.profile-panel').offsetTop
      },'profile-tile')
      tile.style.setProperty('--tone',palette[i%palette.length])
      tile.setAttribute('aria-pressed',String(item===g))
      const info=tag('span')
      const count=signals(item).length,hints=item.axes.filter(a=>a.hint).length
      info.append(tag('strong',item.name),tag('small',(count?count+(count===1?' observation':' observations'):hints?'':'Unexplored')+(hints?(count?' · ':'')+hints+(hints===1?' link':' links'):'')))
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
    const basis=frameworks[g.id]
    const source=tag('details','','profile-basis')
    source.append(tag('summary',basis.basis),tag('p',basis.note))
    if(basis.url){
      const link=tag('a','Read about this framework ↗')
      link.href=basis.url
      link.target='_blank'
      link.rel='noopener'
      source.append(link)
    }
    intro.append(source)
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
    panel.append(top,body,tag('div',preview?'Select a dimension to see both ends of the scale.':'● From your words     ○ Possible link     — Still open','radar-key'))
    if(selected){
      const a=selected
      const detail=tag('div','','profile-detail')
      detail.append(tag('strong',a.low+(preview?'  1  →  5  ':'  0  →  100  ')+a.name))
      if(a.hint){
        const sources=a.hint.sources.map(id=>axes.find(x=>x.id===id))
        detail.append(tag('p',(a.hint.kind==='model'?'Model estimate':'Possible link')+' from '+sources.map(x=>x.name).join(' + ')+'. '+a.hint.reason))
        for(const source of sources){
          const entry=source.history.at(-1)
          detail.append(tag('blockquote',source.name+' · “'+entry.quote+'”'))
        }
      }else if(a.history.length){
        if(a.mixed)detail.append(tag('p','Your examples point both ways. The context may matter.'))
        if(a.adjustment)detail.append(tag('p','The questionnaire model adjusted this estimate by '+(a.adjustment>0?'+':'')+a.adjustment+' points.'))
        for(const h of [...a.history].reverse()){
          detail.append(tag('blockquote','“'+h.quote+'”'))
          detail.append(tag('small','Answer '+h.turn+' · '+(h.value>=0?a.name:a.low)))
        }
      }else{
        detail.append(tag('p','There is no estimate for this dimension yet.'))
      }
      panel.append(detail)
    }
    if(data.goals?.length&&!data.turn)line.textContent='Your goals in your own words. Select a chart to explore a related interest.'
    view.replaceChildren(hero,line)
    if(data.goals?.length){
      const goals=tag('div','','profile-goals')
      goals.append(tag('strong','What you want to do'))
      for(const phrase of data.goals.slice(-3).reverse())goals.append(tag('div','“'+phrase+'”'))
      view.append(goals)
    }
    if(data.turn){
      const latest=axes.filter(a=>a.history.at(-1)?.turn===data.turn)
      const list=tag('div','','profile-updates')
      list.append(tag('span','From your last answer'))
      for(const a of latest){
        const g=data.groups.find(item=>item.axes.includes(a))
        const link=button(a.mixed?a.name+' · mixed':a.score<50?a.low:a.name,()=>focus(g,a))
        link.title=a.history.at(-1).quote
        link.style.setProperty('--tone',palette[data.groups.indexOf(g)%palette.length])
        list.append(link)
      }
      view.append(list)
    }
    if(preview)view.append(cards,panel)
    else if(!data.asked)view.append(privacy,cards,panel)
    else{
      view.append(cards,panel,privacy)
      const chosen=cards.querySelector('[aria-pressed=true]')
      cards.scrollLeft=chosen.offsetLeft-(cards.clientWidth-chosen.offsetWidth)/2
    }
  }
  function paint(snapshot){
    const previous=data
    data=snapshot??empty()
    if(!snapshot){groupId=groups[0].id;axisId=undefined}
    if(data.turn>previous.turn){groupId=data.group;axisId=data.recent;view.scrollTop=0}
    if(!snapshot)view.scrollTop=0
    if(data.turn>previous.turn||data.goals?.at(-1)&&data.goals.at(-1)!==previous.goals?.at(-1))choose('profile')
    draw()
  }
  draw()
  choose(new URL(location.href).searchParams.get('view')==='profile'?'profile':'diagram')
  return {paint,choose,get started(){return data.asked>0}}
}
