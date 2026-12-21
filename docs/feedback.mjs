// Feedback stays on its own turn. It is included in a transcript, never sent to a model.
export function addFeedback(block,turn){
  const rating=document.createElement('div')
  rating.className='rating'
  rating.setAttribute('role','group')
  rating.setAttribute('aria-label','Rate this reply')
  const comment=document.createElement('div')
  comment.className='feedback'
  comment.hidden=true
  const input=document.createElement('textarea')
  input.rows=2
  input.placeholder='What should have happened?'
  input.setAttribute('aria-label','Why did you dislike this reply?')
  const hint=document.createElement('small')
  hint.textContent='Optional · included in Save chat'
  const save=document.createElement('button')
  save.type='button'
  save.textContent='Save'
  const footer=document.createElement('div')
  footer.className='feedback-actions'
  footer.append(hint,save)
  comment.append(input,footer)
  function close(){
    comment.hidden=true
    const dislike=rating.querySelector('[title="Dislike"]')
    dislike.setAttribute('aria-expanded','false')
    dislike.focus({preventScroll:true})
  }
  save.onclick=()=>{
    turn.feedback=input.value.trim()
    close()
  }
  input.onkeydown=e=>{
    if(e.isComposing)return
    if(e.key==='Escape'){e.preventDefault();close()}
    if(e.key==='Enter'&&(e.metaKey||e.ctrlKey)){e.preventDefault();save.click()}
  }
  for(const name of ['Like','Dislike']){
    const b=document.createElement('button')
    b.type='button'
    b.title=name
    b.setAttribute('aria-label',name)
    b.setAttribute('aria-pressed','false')
    b.innerHTML='<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M3 10h4v11H3zM7 11c3-3 5-6 5-9 2.7 0 4.2 1.7 3.4 5l-.6 2h4.3c1.8 0 2.7 1.4 2.3 3l-1.8 7c-.3 1.2-1.1 2-2.6 2h-6l-4-1"/></svg>'
    if(name==='Dislike')b.setAttribute('aria-expanded','false')
    b.onclick=()=>{
      const edit=name==='Dislike'&&turn.rating===name&&comment.hidden
      turn.rating=turn.rating===name&&!edit?null:name
      for(const btn of rating.children)btn.setAttribute('aria-pressed',String(btn.title===turn.rating))
      comment.hidden=turn.rating!=='Dislike'
      rating.querySelector('[title="Dislike"]').setAttribute('aria-expanded',String(!comment.hidden))
      if(!comment.hidden){
        input.value=turn.feedback??''
        input.focus()
        comment.scrollIntoView({block:'nearest'})
      }else{
        turn.feedback=''
        input.value=''
        hint.textContent='Optional · included in Save chat'
      }
    }
    rating.append(b)
  }
  block.append(rating,comment)
}
