// Browser translation runs on the main thread, outside the English model worker.
export const languageGroups={
  Europe:['ro','de','fr','it','es','pl','pt','ru','uk','tr'],
  Worldwide:['zh','hi','ar','bn','id','ja','ko','vi','ta','te']
}
export const languageName=code=>new Intl.DisplayNames(['en'],{type:'language'}).of(code)

export async function openTranslation(code,progress=()=>{},api=globalThis.Translator,signal){
  if(code==='en')return {code,incoming:text=>text,outgoing:text=>text,close(){}}
  if(!Object.values(languageGroups).flat().includes(code))throw Error('Unknown language.')
  if(!api?.availability||!api?.create)throw Error('This browser has no Translator API. Try desktop Chrome over HTTPS or localhost.')
  const directions=[{sourceLanguage:code,targetLanguage:'en'},{sourceLanguage:'en',targetLanguage:code}]
  const states=await Promise.all(directions.map(pair=>api.availability(pair)))
  if(states.includes('unavailable'))throw Error('This browser cannot translate both ways for '+languageName(code)+'.')
  const amounts=[0,0]
  const sessions=[]
  const close=()=>sessions.forEach(session=>session?.destroy())
  // Both directions typically share a download. Release partial sessions on failure.
  try{
    for(const [i,pair] of directions.entries()){
      signal?.throwIfAborted()
      sessions[i]=await api.create({...pair,signal,monitor(m){
        m.addEventListener('downloadprogress',event=>{
          amounts[i]=event.loaded
          progress(Math.round(50*(amounts[0]+amounts[1])))
        })
      }})
      amounts[i]=1
    }
  }catch(error){
    close()
    if(error.name==='NotAllowedError')throw Error('Choose the language again to authorize the browser download.')
    throw Error('The browser could not load the translation pack for '+languageName(code)+'. Check the download and try again.')
  }
  async function translate(i,text){
    if(!text)return text
    const translated=await sessions[i].translate(text)
    if(!translated?.trim())throw Error('Empty translation')
    return translated.trim()
  }
  return {code,incoming:text=>translate(0,text),outgoing:text=>translate(1,text),close}
}

export function languageOptions(select){
  const english=new Option('English','en',true,true)
  select.add(english)
  for(const [label,codes] of Object.entries(languageGroups)){
    const group=document.createElement('optgroup')
    group.label=label
    for(const code of codes){
      const native=new Intl.DisplayNames([code],{type:'language'}).of(code)
      group.append(new Option(native+' · '+languageName(code),code))
    }
    select.append(group)
  }
}

export function attachLanguages({note,input,onChange}){
  let pair,pending
  async function set(code,notify){
    if(!pending&&code===(pair?.code??'en'))return true
    pending?.abort()
    const job=pending=new AbortController()
    onChange()
    const report=text=>{
      if(job!==pending)return
      note.textContent=text
      notify?.(text)
    }
    report('Preparing '+languageName(code)+'…')
    try{
      const next=await openTranslation(code,n=>report('Loading browser translation · '+n+'%'),globalThis.Translator,job.signal)
      if(job!==pending){next.close();return}
      pair?.close()
      pair=next
      input.lang=code
      input.dir='auto'
      report(code==='en'?'':'Browser translation · '+languageName(code)+' ↔ English')
      return true
    }catch(error){
      if(job!==pending)return
      report(error.message+' Chat stays in '+languageName(pair?.code??'en')+'.')
      return false
    }finally{
      if(job===pending){pending=undefined;onChange()}
    }
  }
  return {
    set,
    get busy(){return !!pending},
    get code(){return pair?.code??'en'},
    incoming:text=>pair?.incoming(text)??text,
    outgoing:text=>pair?.outgoing(text)??text
  }
}
