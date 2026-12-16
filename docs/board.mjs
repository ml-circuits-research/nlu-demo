const el=id=>document.getElementById(id)
export function attachBoard(control) {
  const preview=el('preview'),link=el('svg'),sheet=el('sheet')
  let current,zoom=1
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
  el('undo').onclick=()=>control('undo',current.pending?'Cancelled clarification':'Undo')
  el('redo').onclick=()=>control('redo','Redo')
  function lock(busy){
    el('blank').disabled=busy||!current
    el('undo').disabled=busy||!current?.canUndo
    el('redo').disabled=busy||!current?.canRedo
  }
  function paint(board,reset=false){
    if(reset)scale(1)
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
    el('empty').textContent='Add your first node in the chat.'
    el('message').placeholder=pending?'Answer the question…':'Chat or describe a change…'
  }
  return {paint,lock}
}
