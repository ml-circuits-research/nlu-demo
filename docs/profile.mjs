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
const inferred=a=>a.history.length>0&&a.history.every(h=>h.basis==='inferred')
const scoreText=n=>n.toLocaleString('en',{maximumFractionDigits:2})
const count=(n,label)=>n+' '+label+(n===1?'':'s')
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
  for(const r of [20,40,60,80,100]){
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
    if(a.score!==null)known.push({i,a,p:point(i,20*a.score)})
  })
  if(known.length===axes.length){
    shape('polygon',{points:known.map(k=>k.p).join(' '),fill:color,opacity:.13})
  }
  known.forEach(({i,p},k)=>{
    const next=known[(k+1)%known.length]
    const gap=next.i!==(i+1)%axes.length
    const [x,y]=next.p
    if(!gap)shape('line',{x1:p[0],y1:p[1],x2:x,y2:y,stroke:color,
      'stroke-width':2*size})
  })
  for(const {a,p:[cx,cy]} of known){
    if(a.id===selected)shape('circle',{cx,cy,r:10,fill:color,opacity:.16})
    shape('circle',{cx,cy,r:large?4.4:9,fill:inferred(a)?'white':color,stroke:color,'stroke-width':2*size})
  }
  return svg
}

export function attachProfile(groups,frameworks,{preview=false,version='joint100'}={}){
  const view=el('profile-view'),tabs=el('view-tabs')
  const axes=groups.flatMap(g=>g.axes)
  const nameOf=id=>axes.find(a=>a.id===id)?.name??id
  let charts,observations=[],questions=[],groupId=groups[0].id,axisId,previous
  function choose(name){
    el('board').dataset.view=name
    view.hidden=name!=='profile'
    for(const t of tabs.children){
      const selected=t.id===name+'-tab'
      t.setAttribute('aria-selected',String(selected))
      t.tabIndex=selected?0:-1
    }
    const url=new URL(location.href)
    if(name==='profile')url.searchParams.set('view',name)
    else url.searchParams.delete('view')
    if(url.href!==location.href)history.replaceState(history.state,'',url)
    if(!view.hidden)revealChart()
  }
  function revealChart(){
    const cards=view.querySelector('.profile-grid')
    const active=cards?.querySelector('[aria-pressed=true]')
    if(active)cards.scrollLeft=active.offsetLeft-(cards.clientWidth-active.offsetWidth)/2
  }
  for(const name of ['profile','diagram'])el(name+'-tab').onclick=()=>choose(name)
  tabs.onkeydown=e=>{
    if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return
    e.preventDefault()
    choose(e.key==='Home'?'diagram':e.key==='End'?'profile':view.hidden?'profile':'diagram')
    tabs.querySelector('[aria-selected=true]').focus()
  }
  tabs.hidden=false
  view.classList.toggle('preview',preview)
  function select(group,axis){
    groupId=group.id
    axisId=axis?.id
    draw()
    const selected=view.querySelector((axis?'.radar-line':'.profile-tile')+'[aria-pressed=true]')
    selected?.focus({preventScroll:true})
    if(axis)view.querySelector('.profile-detail').scrollIntoView({block:'nearest'})
    else if(!preview)view.scrollTop=0
  }
  function draw(){
    const group=charts.find(g=>g.id===groupId)
    const found=charts.reduce((n,g)=>n+signals(g).length,0)
    const direct=observations.filter(h=>h.basis==='stated').length
    const last=observations.at(-1)?.turn
    view.classList.toggle('in-play',!preview)
    const hero=tag('div','','profile-head')
    const copy=tag('div')
    copy.append(tag('div','Profile · '+count(groups.length,'chart'),'eyebrow'),
      tag('h2',preview?'Explore your profile':'Your profile'))
    hero.append(copy)
    const note=tag('p',preview?'Chart preview · The current chat cannot score these dimensions yet. Choose a chart to explore its axes.':
      found?'Choose a dimension to see its scores and sources.':'Share a story in the chat. Dimensions stay blank until the model records an observation.','profile-note')
    view.replaceChildren(hero,note)
    if(!preview){
      note.append(' These scores illustrate what the model guesses from our conversation. They can be wrong. Use them for reflection only.')
      const results=tag('a',version==='repair112'?'Historical joint100 results':'Experimental · See the development results','profile-basis')
      results.href='https://github.com/ml-circuits-research/nlu-demo/blob/main/benchmarks/webmeet/results/context/joint-100/same-weights.md'
      results.target='_blank'
      results.rel='noopener'
      view.append(results)
    }
    if(!preview){
      const totals=tag('div','','profile-totals')
      totals.append(tag('strong',found+' of '+axes.length+' dimensions'),
        tag('span',count(observations.length,'observation')+' · '+direct+' direct · '+(observations.length-direct)+' inferred'))
      view.append(totals)
    }
    const cards=tag('div','','profile-grid')
    for(const [i,item] of charts.entries()){
      const tile=button('',()=>select(item),'profile-tile')
      tile.style.setProperty('--tone',palette[i%palette.length])
      tile.setAttribute('aria-pressed',String(item===group))
      const info=tag('span')
      info.append(tag('strong',item.name),tag('small',preview?'Unexplored':signals(item).length+' / '+item.axes.length+' scored'))
      if(last&&item.axes.some(a=>a.history.at(-1)?.turn===last))tile.classList.add('updated')
      tile.append(radar(item),info)
      cards.append(tile)
    }
    const panel=tag('div','','profile-panel')
    panel.style.setProperty('--tone',palette[charts.indexOf(group)%palette.length])
    const intro=tag('div')
    intro.append(tag('h3',group.name),tag('p',group.summary))
    const basis=frameworks[group.id]
    if(basis){
      const source=tag(basis.url?'a':'span',basis.basis+(basis.url?' ↗':''),'profile-basis')
      if(basis.url){
        source.href=basis.url
        source.target='_blank'
        source.rel='noopener'
      }
      intro.append(source)
    }
    const top=tag('div','','profile-panel-title')
    top.append(intro)
    const body=tag('div','','radar-body')
    const legend=tag('div','','radar-list')
    const selected=group.axes.find(a=>a.id===axisId)??signals(group).sort((a,b)=>(b.history.at(-1)?.turn??0)-(a.history.at(-1)?.turn??0))[0]
    for(const [i,a] of group.axes.entries()){
      const b=button('',()=>select(group,a),'radar-line')
      b.setAttribute('aria-pressed',String(selected===a))
      b.append(tag('span',String(i+1)),tag('span',a.name),tag('strong',a.score===null?'—':scoreText(a.score)))
      b.title=a.low+' to '+a.name
      legend.append(b)
    }
    body.append(radar(group,true,selected?.id),legend)
    panel.append(top,body,tag('div',preview?'Select a dimension to see both ends of the scale.':'● Model predicted a direct statement     ○ Inferred only     — Unscored','radar-key'))
    if(selected){
      const detail=tag('div','','profile-detail')
      detail.append(tag('strong',selected.low+'  1  →  5  '+selected.name))
      if(selected.score===null)detail.append(tag('p','There is no estimate for this dimension yet.'))
      else{
        detail.append(tag('p','Mean '+scoreText(selected.score)+' / 5 · '+count(selected.history.length,'observation')))
        for(const h of [...selected.history].reverse()){
          const row=tag('div','','profile-record')
          row.append(tag('strong',h.score+' / 5'),tag('span',h.basis==='stated'?'Direct':'Inferred'),
            tag('small','Turn '+h.turn),tag('code',h.source??''))
          detail.append(row)
        }
      }
      panel.append(detail)
    }
    view.append(cards,panel)
    if(questions.length){
      const history=tag('details','','profile-questions')
      history.append(tag('summary',count(questions.length,'question')+' · '+questions.filter(q=>q.status==='answered').length+' answered · '+questions.filter(q=>q.status==='declined').length+' declined'))
      for(const q of [...questions].reverse()){
        history.append(tag('strong','Turn '+q.turn+' · '+nameOf(q.axis)+' · '+(q.status??'awaiting reply')),tag('p',q.prompt))
      }
      view.append(history)
    }
    if(!preview)view.append(tag('p','Scores are estimates for reflection. Both ends of each scale are valid. A score of 3 is balanced. Each reply counts once per dimension.','profile-privacy'))
    revealChart()
  }
  function paint(snapshot,reset=false){
    if(preview&&charts)return
    const state=preview||Array.isArray(snapshot)?{}:snapshot??{}
    const signature=JSON.stringify([state.observations,state.axes,state.questions])
    if(!reset&&previous===signature)return
    previous=signature
    const old=new Set(observations.map(h=>h.id))
    observations=[...(state.observations??[])].sort((a,b)=>a.turn-b.turn)
    questions=[...(state.questions??[])].sort((a,b)=>a.turn-b.turn)
    charts=groups.map(g=>({...g,axes:g.axes.map(a=>({...a,
      score:state.axes?.[a.id]??null,history:observations.filter(h=>h.axis===a.id)
    }))}))
    const newest=observations.findLast(h=>reset||!old.has(h.id))
    if(reset||newest){
      axisId=newest?.axis
      groupId=groups.find(g=>g.axes.some(a=>a.id===axisId))?.id??groups[0].id
      view.scrollTop=0
    }
    draw()
    if(newest&&!reset)choose('profile')
  }
  paint(null,true)
  choose(new URL(location.href).searchParams.get('view')==='profile'?'profile':'diagram')
  return {paint,choose}
}
