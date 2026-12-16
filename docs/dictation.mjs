// The browser owns microphone access and recognition. Never submit an utterance automatically.
export function attachDictation({button,input,note,onChange,recognizer=globalThis.SpeechRecognition??globalThis.webkitSpeechRecognition}){
  let session
  const privacy='Your browser may send speech to its recognition provider.'
  function label(text){
    button.title=text
    button.setAttribute('aria-label',text)
  }
  const supported=!!recognizer&&globalThis.isSecureContext!==false
  const idle=supported?'Dictate in English':'Speech recognition is unavailable. Use your keyboard or a supported browser over HTTPS.'
  label(idle)
  note.textContent=supported?privacy:idle
  button.setAttribute('aria-pressed','false')
  function update(){
    button.setAttribute('aria-pressed',String(!!session))
    label(session?'Stop dictation':idle)
    input.readOnly=!!session
    onChange()
  }
  function end(current,reason='',cancel=false){
    if(current!==session)return
    session=null
    if(cancel)input.value=current.saved
    update()
    const caret=cancel?current.start:current.caret
    input.setSelectionRange(caret,cancel?current.end:caret)
    note.textContent=reason||privacy
    if(document.activeElement===button||document.activeElement===input)input.focus()
  }
  function abort(){
    if(!session)return
    const current=session
    end(current,'Dictation cancelled.',true)
    try{current.engine.abort()}catch{}
  }
  function run(){
    if(!supported||button.disabled)return
    if(session){
      note.textContent='Finishing dictation…'
      try{session.engine.stop()}catch{abort()}
      return
    }
    const saved=input.value,start=input.selectionStart,endAt=input.selectionEnd
    const prefix=saved.slice(0,start),suffix=saved.slice(endAt)
    let engine
    try{engine=new recognizer()}catch{note.textContent='Could not open speech recognition.';return}
    const current=session={engine,saved,start,end:endAt,caret:start,heard:false}
    engine.lang='en-US'
    engine.interimResults=true
    engine.continuous=false
    engine.maxAlternatives=1
    engine.onresult=e=>{
      if(session!==current)return
      const speech=Array.from(e.results,r=>r[0].transcript.trim()).join(' ').trim()
      if(!speech)return
      const insert=(prefix&&/\S$/.test(prefix)&&!/^[,.?!]/.test(speech)?' ':'')+speech+
        (suffix&&/^[^\s,.?!]/.test(suffix)?' ':'')
      if(prefix.length+insert.length+suffix.length>input.maxLength&&input.maxLength>0){
        end(current,'That command is too long. Try a shorter one.',true)
        try{engine.abort()}catch{}
        return
      }
      current.heard=true
      input.value=prefix+insert+suffix
      current.caret=prefix.length+insert.length
      input.setSelectionRange(current.caret,current.caret)
      input.scrollTop=input.scrollHeight
    }
    engine.onerror=e=>{
      const message=({'not-allowed':'Allow microphone access in browser settings to dictate.',
        'service-not-allowed':'Speech recognition is disabled in this browser.',
        'no-speech':'No speech detected. Try again.',
        'audio-capture':'Microphone unavailable.',
        network:'Browser speech recognition could not connect.'})[e.error]
      end(current,message||'Dictation stopped. You can type instead.',true)
    }
    engine.onend=()=>end(current,current.heard?'Review the text and press Send.':'No speech detected. Try again.',!current.heard)
    update()
    note.textContent='Listening in English… Tap the mic to stop or press Esc to cancel.'
    try{engine.start()}catch{end(current,'Could not start dictation. Try again.',true)}
  }
  button.onclick=run
  window.addEventListener('pagehide',abort)
  window.addEventListener('keydown',event=>{
    if(event.key==='Escape'&&session){event.preventDefault();abort()}
  })
  return {get listening(){return !!session},abort,lock(busy){button.disabled=!supported||busy}}
}
