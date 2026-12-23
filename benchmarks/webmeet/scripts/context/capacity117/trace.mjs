// Read typed evidence, in order. A failed circuit does not publish any of
// its changes to the next circuit. Intermediate IDs never come from the gold.
import {isDeepStrictEqual as same} from 'node:util'
import {get,all} from '../../../../../../wireVM-webmeet/wireVMTools/common/wires.mjs'

const roles=['from','to']
const node='tool.draw-node',arrow='tool.draw-arrow'
const creation=new Set([node,'tool.draw-shape','tool.draw-copy'])
const connection=new Set([arrow,'tool.draw-complete-link'])
const history=new Set(['tool.draw-undo','tool.draw-reset','tool.draw-redo'])
const prefix=(p,s)=>typeof p==='string'&&p.startsWith(s)
const board=scene=>new Map(scene.objects.filter(o=>o.kind==='node').map(o=>[o.id,o.label]))
const names=state=>[...state.values()]
const attrs=event=>({by:get(event,'object'),name:get(event,'label')})

// Repeated rejection in common/inference.mjs. Matching arguments alone are
// insufficient. The repeated prediction must end the interrupted circuit.
export function retry(step,i,rc,prior){
  const a=step.calls[i],b=step.calls[i-1]
  return !!(i>0&&i===step.calls.length-1&&step.interrupted&&rc?.status==='skipped'&&
    prior?.issue&&a.type===b.type&&same(a.args,b.args))
}

function decision(step){
  if(step.interrupted)return 'interrupted'
  if(step.error)return 'failed'
  if(step.receipts?.some(r=>r.status==='incomplete'))return 'incomplete'
  return step.decisions===step.calls.length+1?'stop':'unknown'
}

function introduced(part,key){
  if(prefix(key,'new.'))return {role:'new',label:part?.fresh.get(key)}
  if(prefix(key,'literal.'))return {role:'literal',label:part?.values.get(key)}
  if(prefix(key,'num.'))return {role:'count',quantity:part?.numbers.get(key)}
  return {role:'other',label:part?.values.get(key)}
}

export function trace(q,r,projection){
  let live=board(q.scene)
  const rows=[],steps=[],incomplete=[],uncertain=new Set()
  if(projection.reason)uncertain.add(projection.reason)
  for(const [j,step] of r.steps.entries()){
    const circuit=j+1,part=projection.parts?.[j]
    const current=new Map(live),before=names(current)
    const receipts=new Map((step.receipts??[]).map(rc=>[rc.position,rc]))
    const events=new Map((step.observations??[]).map(w=>[w.id,w]))
    for(const [i,c] of step.calls.entries()){
      const {type,args}=c,position=i+1
      const rc=receipts.get(position)
      const resolution=rc?.resolution
      const repeated=retry(step,i,rc,receipts.get(i))
      const status=rc?.status??'unrecorded'
      const active=!!rc&&!rc.issue&&!step.error&&!r.error
      if(!rc||rc.type!==type)uncertain.add('receipt')
      const emitted=(rc?.rows??[]).map(id=>events.get(id)).filter(Boolean)
      const item={at:rows.length+1,circuit,position,type,status,retry:repeated,active,
        overrode:!!resolution?.overrode}
      const prior=names(current)
      if(type===node){
        const value=introduced(part,args.name)
        if(value.role==='count'){
          item.quantity=value.quantity??resolution?.proof?.quantity
          if(!Number.isSafeInteger(item.quantity)||item.quantity<=0){
            delete item.quantity
            uncertain.add('count')
          }
        }else{
          item.slots=[{form:'name',key:args.name,label:value.label}]
          if(value.label===undefined)uncertain.add('name')
        }
      }
      if(creation.has(type)){
        item.nodeUnits=type===node&&prefix(args.name,'num.')?item.quantity??null:1
      }
      if(connection.has(type)){
        item.arrow=true
        item.available=prior
        if(type===arrow){
          item.ends=roles.map(role=>{
            const key=args[role],value=introduced(part,key)
            const e=resolution?.endpoints?.[role]
            const form=value.role==='new'?'new':value.role==='literal'?'lookup':'handle'
            const label=form==='handle'?current.get(key):value.label
            const bound=e?.label??current.get(resolution?.resolved?.[role])
            return {role,key,form,label,bound}
          })
          const adds=item.ends.filter(x=>x.form==='new')
          item.slots=adds
          item.nodeUnits=adds.length
          if(adds.some(x=>x.label===undefined))uncertain.add('new endpoint')
          item.identical=args.from===args.to
          item.raw=item.ends.map(t=>t.label)
          item.lookup=item.ends.some(t=>t.form==='lookup')
        }
      }
      if(type==='tool.draw-find'){
        item.query=part?.values.get(args.query)
        item.queryPresent=prior.includes(item.query)
        item.matches=(rc?.matches??[]).map(id=>({id,label:current.get(id)}))
      }

      // Keep stale handles out of the live label map even on later failures.
      const created=[]
      for(const w of emitted)if(w.type==='draw.node'&&!current.has(w.id)){
        const label=get(w,'label')
        created.push({id:w.id,label})
        current.set(w.id,label)
      }
      for(const w of emitted)if(w.type==='draw.view'){
        const {by,name}=attrs(w)
        if(current.has(by))current.set(by,name)
      }
      for(const w of emitted)if(w.type==='draw.result'||w.type==='draw.changes')
        for(const id of all(w,'removed'))current.delete(id)
      if(created.length&&!history.has(type))item.created=created
      if(created.length&&!creation.has(type)&&!connection.has(type)&&!history.has(type))
        uncertain.add('unclassified node producer '+type)
      if(item.arrow){
        const edge=emitted.find(w=>w.type==='draw.edge')
        const view=edge&&emitted.find(w=>w.type==='draw.view'&&get(w,'object')===edge.id)
        if(view)item.effect=roles.map(role=>current.get(get(view,role)))
        if(active&&status==='changed'&&!view)uncertain.add('missing edge view')
      }
      rows.push(item)
    }
    for(const rc of receipts.values())if(rc.position>step.calls.length)
      incomplete.push({circuit,position:rc.position,type:rc.type,status:rc.status})
    if(!step.error)live=current
    steps.push({circuit,before,after:names(live),end:decision(step),calls:step.calls.length,decisions:step.decisions})
  }
  if(!same(live,board(r.scene)))uncertain.add('node state differs from final scene')
  return {rows,steps,incomplete,uncertain:[...uncertain]}
}
