// Keep the examples outside the chat engine. Only a message the visitor sends reaches the worker.
export function attachExamples(input,insert){
  const el=id=>document.getElementById(id)
  const panel=el('examples-panel'),search=el('example-search')
  const category=el('example-module'),level=el('example-level'),status=el('example-count')
  const list=el('example-list')
  const groups={profiling:'Profiling',diagram:'Diagram',knowledge:'Knowledge'}
  let items
  function render(){
    if(!items)return
    const terms=search.value.toLowerCase().trim().split(/\s+/)
    const found=items.filter(row=>(!category.value||row.module===category.value)&&
      (!level.value||row.level===level.value)&&terms.every(word=>row.search.includes(word)))
    const content=document.createDocumentFragment()
    for(const [key,label] of Object.entries(groups)){
      const rows=found.filter(row=>row.module===key)
      if(!rows.length)continue
      const heading=document.createElement('h3')
      heading.textContent=label+' · '+rows.length
      content.append(heading)
      for(const row of rows){
        const button=document.createElement('button')
        button.type='button'
        button.dataset.module=key
        button.dataset.level=row.level
        const title=document.createElement('strong')
        title.textContent=row.topic+' · '+(row.level==='simple'?'Compact':'Extended')
        const message=document.createElement('span')
        message.textContent=row.text
        button.append(title,message)
        if(row.context){
          const context=document.createElement('small')
          context.textContent=row.context
          button.append(context)
        }
        button.onclick=()=>{
          if(!insert(row.text)){
            status.textContent='This would exceed '+input.maxLength+' characters. Shorten your draft or choose a shorter example.'
            return
          }
          panel.close()
          input.focus()
          input.setSelectionRange(input.value.length,input.value.length)
        }
        content.append(button)
      }
    }
    list.replaceChildren(content)
    list.scrollTop=0
    status.textContent=found.length?found.length+' of '+items.length+' examples':'No matches. Try another topic or clear a filter.'
  }
  search.oninput=category.onchange=level.onchange=render
  el('close-examples').onclick=()=>panel.close()
  el('examples').onclick=async()=>{
    el('examples-instructions').textContent=input.value.trim()?
      'Choose a message to append to your draft. You can edit it before sending.':'Choose a message to edit before sending.'
    panel.showModal()
    if(!items){
      status.textContent='Loading examples…'
      try{
        const response=await fetch(new URL('./examples.json',import.meta.url),{cache:'no-cache'})
        if(!response.ok)throw Error('Examples unavailable')
        items=(await response.json()).map(row=>({...row,
          search:[row.module,row.level,row.topic,row.text,row.context].join(' ').toLowerCase()}))
      }catch{
        status.textContent='Could not load examples. Reopen this panel to try again.'
        return
      }
    }
    render()
  }
}
