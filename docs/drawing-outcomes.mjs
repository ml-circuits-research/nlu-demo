// Presentation only. Accept a studio snapshot or the same committed VM world.
// No visitor text, predicted actions, expected results or DOM are needed.
const quoted=value=>value?'“'+value+'”':'none'
const objectName=(items,id)=>quoted(items.get(id)?.label||id)
const endpoints=(items,o)=>objectName(items,o.start)+' → '+objectName(items,o.end)
const members=(items,o)=>o.members.map(id=>objectName(items,id)).join(', ')
const position=o=>'('+o.x+', '+o.y+')'
const subject=(items,o)=>o.kind==='edge'?'arrow '+endpoints(items,o)+(o.label?' · '+quoted(o.label):''):
  o.kind+' '+objectName(items,o.id)
const properties={
  colour:'Colour',background:'Fill',shape:'Shape',size:'Size',width:'Width',height:'Height',font:'Text size',
  style:'Style',startcap:'Start marker',endcap:'End marker',routing:'Routing',route:'Path',tail:'Start angle',tip:'End angle'
}
function value(k,v){
  if(v==null||v===''||v===0&&['width','height','font'].includes(k))return 'auto'
  if(k==='tail'||k==='tip')return v+'°'
  return v
}
function changes(old,now,a,b){
  const fields=[],details=[]
  const show=(text,...keys)=>{details.push(text);fields.push(...keys)}
  const changed=(...keys)=>keys.filter(k=>a[k]!==b[k])
  if(b.kind==='edge'&&(a.start!==b.start||a.end!==b.end))
    show('Now '+endpoints(now,b),...changed('start','end'))
  if(a.label!==b.label)show(b.kind==='edge'?'Label '+quoted(a.label)+' → '+quoted(b.label):
    'Renamed to '+quoted(b.label),'label')
  if(b.kind==='group'&&JSON.stringify(a.members)!==JSON.stringify(b.members))
    show('Members '+members(old,a)+' → '+members(now,b),'members')
  for(const [key,title] of Object.entries(properties)){
    const from=value(key,a[key]),to=value(key,b[key])
    if(from!==to)show(title+' '+from+' → '+to,key)
  }
  if(a.x!==b.x||a.y!==b.y)show('Moved '+position(a)+' → '+position(b),...changed('x','y'))
  if(!fields.length)return
  const title=b.kind==='edge'?'Arrow '+endpoints(old,a):b.kind==='group'?'Group '+quoted(a.label):quoted(a.label)
  return {id:b.id,fields,line:[title,...details].join(' · ')}
}
function added(items,o){
  const fields=['added'],details=['Added '+subject(items,o)],style=[]
  const show=(key,text)=>{fields.push(key);style.push(text)}
  if(o.label)fields.push('label')
  if(o.kind==='edge')fields.push('start','end')
  if(o.kind==='group')show('members',members(items,o))
  if(o.size&&o.size!=='medium')show('size',o.size)
  const fill=o.background&&o.background!=='auto'
  if(!fill&&o.colour&&o.colour!=='grey')show('colour',o.colour)
  if(o.kind==='node'&&o.shape)show('shape',o.shape==='rounded'?'rounded box':o.shape)
  if(o.style&&o.style!=='solid')show('style',o.style)
  if(style.length)details.push(style.join(' '))
  if(fill){
    if(o.colour){fields.push('colour');details.push('Colour '+o.colour)}
    fields.push('background')
    details.push('Fill '+o.background)
  }
  return {id:o.id,fields,line:details.join(' · ')}
}
const layout=board=>board.layout?.axis??board.layout
const items=board=>new Map(board.objects.map(o=>[o.id,o]))

export function drawingOutcome(before,after){
  const a=before?.scene??before,b=after?.scene??after
  if(!a?.objects||!b?.objects)return null
  const old=items(a),now=items(b),bars=new Map(a.bars),nextBars=new Map(b.bars)
  const lost=[],created=[],edited=[]
  if(layout(a)!==layout(b))edited.push({id:null,fields:['layout'],line:'Layout '+(layout(a)||'none')+' → '+(layout(b)||'none')})
  for(const [id,o] of old)if(!now.has(id))lost.push({id,fields:['removed'],line:'Removed '+subject(old,o)})
  for(const [id,o] of now){
    const previous=old.get(id)
    if(!previous)created.push(added(now,o))
    else if(previous!==o){
      const row=changes(old,now,previous,o)
      if(row)edited.push(row)
    }
  }
  for(const [id,n] of bars)if(!nextBars.has(id))lost.push({id,fields:['bar','removed'],line:'Removed bar '+quoted(id)+' · '+n})
  for(const [id,n] of nextBars){
    if(!bars.has(id))created.push({id,fields:['bar','added'],line:'Added bar '+quoted(id)+' · '+n})
    else if(bars.get(id)!==n)edited.push({id,fields:['bar','amount'],line:'Bar '+quoted(id)+' · '+bars.get(id)+' → '+n})
  }
  const rows=[...lost,...edited,...created]
  if(!rows.length&&(before.focus||after.focus)&&before.focus!==after.focus){
    const focus=(map,id)=>map.has(id)?subject(map,map.get(id)):'none'
    rows.push({id:after.focus||null,fields:['focus'],line:'Focus '+focus(old,before.focus)+' → '+focus(now,after.focus)})
  }
  if(!rows.length)return null
  const lines=rows.map(row=>row.line)
  const removed=lost.length,visible=Math.min(2,lines.length),extra=lines.length-visible
  const more=extra?'Show '+extra+' more change'+(extra===1?'':'s')+
    (removed>visible?' ('+(removed-visible)+' removed)':''):''
  // A pending question turns the Undo control into Cancel. Undo itself can
  // remove objects, but the corresponding recovery control is then Redo.
  const undo=removed&&!after.pending&&(after.canUndo??after.back?.length)&&
    !(after.canRedo??after.forward?.length)?'Try Undo in Diagram.':''
  return {lines,items:rows.map(({id,fields})=>({id,fields})),removed,visible,more,undo}
}
