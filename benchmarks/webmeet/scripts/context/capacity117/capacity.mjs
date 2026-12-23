// Optimistic arithmetic on recorded choices. No planner or alternative call is
// built. Each candidate names one slot in one call, never a whole new request.
import {isDeepStrictEqual as same} from 'node:util'

export function matching(values,slots,accepts){
  const used=new Map()
  function take(i,seen){
    for(let j=0;j<slots.length;j++){
      if(seen.has(j)||!accepts(values[i],slots[j]))continue
      seen.add(j)
      if(!used.has(j)||take(used.get(j),seen)){used.set(j,i);return true}
    }
    return false
  }
  for(let i=0;i<values.length;i++)take(i,new Set())
  return used.size
}

export function physical(p,rows){
  const unknown=rows.some(a=>a.nodeUnits===null)
  const slots=rows.reduce((n,a)=>n+(a.nodeUnits??0),0)
  const arrows=rows.filter(a=>a.arrow).length
  const enoughNodes=slots>=p.nodes.length?true:unknown?null:false
  const enoughArrows=arrows>=p.arrows.length
  return {slots,arrows,unknown,enoughNodes,enoughArrows,enough:enoughArrows?enoughNodes:false}
}

const endpoints=['from','to']
// Direct name roles only. Each selected call may be unused. A new-end slot
// must introduce a required label in its own arrow and role. Other ends may
// use any earlier available node. Ignore all styles, limits, decoding and
// lookup failures. This is a consistency test on typed slots, not a score.
export function chronological(p,rows,parts){
  if(!parts)return null
  const bit=i=>1n<<BigInt(i)
  const nameBit=name=>{const i=p.nodes.indexOf(name);return i<0?0n:bit(i)}
  const edgeBit=i=>bit(i+p.nodes.length)
  const need=edgeBit(p.arrows.length)-1n
  const states=new Set([0n])
  for(const row of rows){
    if(!row.arrow&&!row.slots?.length)continue
    const part=parts[row.circuit-1]
    for(const state of [...states]){
      if(row.arrow){
        for(const [i,pair] of p.arrows.entries()){
          if(state&edgeBit(i))continue
          let extra=0n,ok=true
          for(const [k,name] of pair.entries()){
            const newEnd=row.slots?.some(s=>s.role===endpoints[k])
            const b=nameBit(name)
            if(newEnd){
              if(!b||((state|extra)&b)||!part.aliases.has(name)){ok=false;break}
              extra|=b
            }else if(b&&!(state&b)){ok=false;break}
          }
          if(ok)states.add(state|extra|edgeBit(i))
        }
      }else for(const name of p.nodes)if(part.direct.has(name))states.add(state|nameBit(name))
    }
    if(states.has(need))return true
  }
  return states.has(need)
}

export const atCall=(pair,a)=>pair.every((name,i)=>a.available.includes(name)||
  a.ends?.[i]?.form==='new'&&a.ends[i].label===name)

export function opportunities(p,rows,projection){
  const first=rows.filter(a=>!a.retry)
  const slots=first.flatMap(a=>(a.slots??[]).map(s=>({...s,circuit:a.circuit,at:a.at})))
  const arrows=first.filter(a=>a.arrow)
  const {parts,whole}=projection
  const named=slots.filter(s=>s.label!==undefined)
  const reach=(name,slot)=>{
    const t=parts[slot.circuit-1]
    return (slot.form==='new'?t.aliases:t.direct).has(name)
  }
  const info=p.nodes.map(name=>{
    const offered=part=>part.direct.has(name)
    return {name,whole:whole?.direct.has(name),literal:parts?.some(t=>t.names.has(name)),
      offered:parts?.some(offered),eligible:parts&&slots.some(s=>reach(name,s)),
      parts:parts?.flatMap((a,i)=>offered(a)?[i+1]:[]),
      picked:named.flatMap(s=>s.label===name?[s.at]:[])}
  })
  const direct=parts?matching(p.nodes,slots,reach):null
  const everyHint=info.every(x=>x.picked.length>0)
  const enough=physical(p,first)
  const timed=enough.enough===false?false:chronological(p,first,parts)
  const ready=matching(p.arrows,arrows,atCall)
  const selected=matching(p.arrows,arrows,(pair,a)=>same(pair,a.raw))
  return {raw:physical(p,rows),first:enough,slots,info,direct,timed,ready,selected,everyHint}
}
