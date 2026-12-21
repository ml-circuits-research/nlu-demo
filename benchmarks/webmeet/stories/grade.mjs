// Independent assertions over the public board. Never run a model or an
// editor command to derive the expected state.
const label=(scene,id)=>scene.objects.find(o=>o.id===id)?.label
const key=(s,o)=>o.kind==='edge'?label(s,o.start)+'>'+label(s,o.end):o.label
const attributes=({extent,primitive,x,y,...obj})=>obj
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
export function graph(s){
  const nodes=s.objects.filter(o=>o.kind==='node')
  const edges=s.objects.filter(o=>o.kind==='edge')
  const by=(rows,value)=>Object.fromEntries(rows.filter(o=>o[value]).map(o=>[key(s,o),o[value]]))
  return {count:nodes.length,labels:nodes.map(o=>o.label),edges:edges.map(o=>key(s,o)),edgeLabels:by(edges,'label'),
    colours:by(nodes,'colour'),nodeShapes:by(nodes,'shape'),layout:s.layout}
}
export function checkGraph(s,expected){
  const actual=graph(s),errors=[]
  const check=(ok,k)=>{if(!ok)errors.push(k)}
  const same=(a,b)=>equal([...a].sort(),[...b].sort())
  check(actual.count===expected.count&&same(actual.labels,expected.labels),'nodes')
  check(same(actual.edges,expected.edges),'connections')
  check(!s.bars.length&&s.objects.length===actual.count+actual.edges.length,'unexpected objects')
  check(new Set(s.objects.map(o=>o.id)).size===s.objects.length,'duplicate IDs')
  for(const field of ['edgeLabels','nodeShapes','colours']){
    for(const [name,value] of Object.entries(expected[field]))check(actual[field][name]===value,field+' '+name)
  }
  for(const name of Object.keys(actual.edgeLabels))check(actual.edgeLabels[name]===expected.edgeLabels[name],'unexpected label '+name)
  if(expected.layout)check(expected.layout===s.layout,'layout')
  return errors
}
// Count each requested object at most once, within its own scene.
export function graphScore(cases,rows){
  const score={drawn:0,structure:0}
  for(const key of ['labels','edges'])score[key]={matched:0,extra:0,total:0}
  for(const [i,{expected}] of cases.entries()){
    const {actual}=rows[i]
    if(actual.labels.length)score.drawn++
    let complete=true
    for(const key of ['labels','edges']){
      const rest=[...expected[key]]
      score[key].total+=rest.length
      for(const item of actual[key]){
        const idx=rest.indexOf(item)
        if(idx===-1){score[key].extra++;complete=false}
        else{score[key].matched++;rest.splice(idx,1)}
      }
      if(rest.length)complete=false
    }
    if(complete)score.structure++
  }
  return score
}
export function checkEdit(before,after,goal){
  const [field,target,value,colour]=goal
  const fresh=after.objects.filter(o=>!before.objects.some(p=>p.id===o.id))
  const errors=[]
  const add=['node','edge'].includes(field)
  if(!equal(after.bars,before.bars))errors.push('Unexpected bar chart change')
  if(fresh.length!==Number(add))errors.push('Unexpected addition count')
  if(add){
    const o=fresh[0]
    if(!o||o.kind!==field||key(after,o)!==target)errors.push('Wrong addition')
    if(o&&field==='node'&&(o.shape!==value||colour&&o.colour!==colour))errors.push('Incorrect added shape or colour')
  }else if(field==='layout'){
    if(after.layout!==target||!before.objects.some(o=>o.kind==='node'&&after.objects.some(p=>p.id===o.id&&(o.x!==p.x||o.y!==p.y))))errors.push('Layout did not move nodes to '+target)
  }else if(!before.objects.some(o=>key(before,o)===target))errors.push('Target missing')
  for(const old of before.objects){
    const now=after.objects.find(o=>o.id===old.id)
    if(!now){errors.push('Removed '+key(before,old));continue}
    const wanted=attributes(old)
    if(!add&&field!=='layout'&&key(before,old)===target){
      if(old[field]===value)errors.push('No change to '+target)
      wanted[field]=value
      if(field==='size'&&!(now.extent[0]>old.extent[0]&&now.extent[1]>old.extent[1]))errors.push('Did not enlarge '+target)
    }
    if(!equal(wanted,attributes(now)))errors.push('Incorrect change to '+key(before,old))
  }
  return errors
}
export function profile(expected,seen){
  const missed=expected.filter(s=>!seen.includes(s)),extra=seen.filter(s=>!expected.includes(s))
  const hits=expected.length-missed.length
  return {actual:seen,missed,extra,hits,targets:expected.length,f1:2*hits/(expected.length+seen.length),ok:!extra.length&&!missed.length}
}
export function knowledge(expected,answer){
  const missing=expected.filter(f=>!answer.text.toLowerCase().includes(f.toLowerCase()))
  return {missing,ok:!!answer.knowledge&&answer.citations?.length>0&&!missing.length||false}
}
