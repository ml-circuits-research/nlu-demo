// Playback is a client of the composer. It has no access to the model,
// expected graphs, axis scores or assistant messages.
const el=id=>document.getElementById(id)
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms))
const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches
// Reveal exact prefixes of the original message. A line break belongs to
// the next word so the composer never scrolls to a blank line.
export function wordFrames(text){
  const words=[...text.matchAll(/\S+/gu)]
  const frames=words.map(([word],i)=>{
    const stop=/[.!?]$/.test(word)?65:/[,;:]$/.test(word)?35:0
    const end=i===words.length-1?text.length:words[i].index+word.length
    return {end,ms:85+Math.min(8,word.length)*9+stop}
  })
  const total=frames.reduce((sum,frame)=>sum+frame.ms,0)
  if(total>5800)for(const frame of frames)frame.ms*=5800/total
  return frames
}
const make=(name,text,cls)=>{
  const node=document.createElement(name)
  node.textContent=text
  if(cls)node.className=cls
  return node
}
const icons=[
  'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20 M12 9a3 3 0 1 0 0 6 3 3 0 1 0 0-6 M5 12a7 7 0 0 1 7-7',
  'M2 8q3-3 6 0t6 0t7 0M2 13q3-3 6 0t6 0t7 0M2 18q3-3 6 0t6 0t7 0',
  'M3 12h15a3 3 0 1 0-3-3M2 8h7a3 3 0 1 0-3-3M5 16h10a3 3 0 1 1-3 3',
  'M8 3 2 7l3 5 3-2v11h8V10l3 2 3-5-6-4a4 4 0 0 1-8 0Z',
  'M4 4h16v16H4z M8 8h8M8 12h3v4H8zM14 12h2M14 16h2',
  'M12 20C-8 8 8 0 12 8 16 0 32 8 12 20Z',
  'M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3ZM5 11a7 7 0 0 0 14 0M12 18v3M9 21h6',
  'M2 20 10 4l5 10 3-5 5 11ZM7 10l3 2 3-2',
  'M2 8l10-5 10 5ZM4 20h16M6 11v6M12 11v6M18 11v6',
  'M3 11h18a9 9 0 0 1-18 0ZM8 21h8M8 7c-2-2 2-2 0-5M13 7c-2-2 2-2 0-5M18 7c-2-2 2-2 0-5'
]
function icon(i){
  const ns='http://www.w3.org/2000/svg'
  const drawing=document.createElementNS(ns,'svg'),path=document.createElementNS(ns,'path')
  drawing.setAttribute('viewBox','0 0 24 24')
  drawing.setAttribute('aria-hidden','true')
  path.setAttribute('d',icons[i%icons.length])
  drawing.append(path)
  return drawing
}
export function attachDemos({input,canStart,reset,send,update,external}){
  const menu=el('demo-panel'),list=el('demo-list'),player=el('player')
  const pause=el('play-pause'),speed=el('play-speed'),stop=el('play-stop'),caption=el('play-caption')
  const progress=el('play-progress')
  let active,rate=1
  function end(){
    if(active?.typing)input.value=''
    active=null
    player.hidden=true
    document.body.classList.remove('presenting')
    update()
  }
  function toggle(){
    if(!active)return
    active.paused=!active.paused
    pause.textContent=active.paused?'Resume':'Pause'
  }
  pause.onclick=toggle
  speed.onclick=()=>{
    rate=rate===1?2:rate===2?4:rate===4 ? .5 : 1
    speed.textContent=rate+'×'
  }
  stop.onclick=()=>{end();input.focus()}
  // Freeze the clock when the page is hidden. Pending replies can finish,
  // but there is never more than one request in flight.
  async function play(story){
    if(active||!canStart())return
    if(!reset())return
    menu.close()
    const state=active={paused:false,typing:false}
    document.body.classList.add('presenting')
    player.hidden=false
    pause.hidden=speed.hidden=false
    pause.textContent='Pause'
    stop.textContent='Take over'
    progress.max=story.turns.length
    progress.value=0
    const observations=new Set()
    const tally=el('play-tally')
    tally.textContent=''
    update()
    async function advance(duration){
      let elapsed=0
      while(active===state){
        const t=performance.now()
        await wait(Math.max(4,Math.min(36,(duration-elapsed)/rate)))
        if(active!==state)return false
        if(state.paused||document.hidden)continue
        elapsed+=Math.min(100,performance.now()-t)*rate
        if(elapsed>=duration)return true
      }
      return false
    }
    try{
      for(const [i,turn] of story.turns.entries()){
        el('play-title').textContent=story.title+' · '+(i+1)+' / '+story.turns.length
        caption.textContent=turn.caption
        if(!await advance(80))return
        state.typing=true
        const frames=wordFrames(turn.say)
        if(reduced()){
          input.value=turn.say
          input.scrollTop=input.scrollHeight
          if(!await advance(frames.reduce((sum,frame)=>sum+frame.ms,0)))return
        }else for(const {end,ms} of frames){
          input.value=turn.say.slice(0,end)
          input.scrollTop=input.scrollHeight
          if(!await advance(ms))return
        }
        if(!await advance(150))return
        state.typing=false
        const result=await send(turn.say)
        if(active!==state)return
        if(result.status==='refused')throw Error('Prediction rejected. See Inspect steps in the chat.')
        for(const record of result.records??[])observations.add(record.axis)
        if(observations.size)tally.textContent=observations.size+' profile '+(observations.size===1?'axis':'axes')+' with observations'
        progress.value=i+1
        if(!await advance(Math.min(9500,Math.max(1050,(result.text?.length??0)*28))))return
      }
      caption.textContent='End of the story · continue in the chat'
    }catch(error){
      if(active!==state)return
      caption.textContent=error.message
    }
    if(active!==state)return
    active=null
    document.body.classList.remove('presenting')
    pause.hidden=speed.hidden=true
    stop.textContent='Close'
    update()
  }
  function card(story,i){
    const button=make('button','')
    button.type='button'
    button.dataset.id=story.id
    const body=make('span','')
    const label=make('small',String(i+1).padStart(2,'0')+'  /  '+story.turns.length+' steps')
    body.append(label,make('strong',story.title),make('span',story.summary))
    button.append(icon(i),body)
    button.onclick=()=>play(story)
    return button
  }
  async function openMenu(){
    menu.showModal()
    if(list.childElementCount)return
    if(external){
      const link=make('a','Open demos in a local-model chat')
      link.href='./?mode=wireVSS&demos=1'
      link.target='_blank'
      link.rel='noopener'
      list.append(link)
      return
    }
    try{
      list.textContent='Loading stories…'
      const response=await fetch(new URL('demos.json',import.meta.url),{cache:'no-cache'})
      if(!response.ok)throw Error()
      const stories=await response.json()
      list.replaceChildren(...stories.map(card))
    }catch{list.textContent='Could not load the stories. Reopen this window to retry.'}
  }
  el('demos').onclick=el('play-intro').onclick=openMenu
  el('close-demos').onclick=()=>menu.close()
  return {end,openMenu,get running(){return !!active}}
}
