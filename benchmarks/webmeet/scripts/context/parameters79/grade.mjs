// Development-only board grader. No inference code imports this module.
import assert from 'node:assert/strict'
import {isDeepStrictEqual as same} from 'node:util'
import {initial,edit} from '../../../../../../../wireVM-webmeet/wireVMTools/diagram/scene.mjs'
export function board(objects){
  const scene=initial(objects.map(o=>[o.label,o.colour]))
  scene.layout.manual=true
  for(const [i,o] of objects.entries())Object.assign(scene.objects[i],o)
  return scene
}
function target(scene,goal){
  const {target,to,value,action,width,height}=goal
  const id=scene.objects[target].id
  if(action==='arrow')return ['arrow',{from:id,to:scene.objects[to].id}]
  if(action==='rename')return ['rename',{target:id,name:value}]
  if(action==='dimensions')return [action,{target:id,width:String(width),height:String(height)}]
  if(action==='scale')return [action,{target:id,direction:value}]
  assert(['size','shape','background','colour'].includes(action))
  return ['set',{target:id,property:action,value}]
}
function fields(action){
  if(action==='rename')return ['label']
  if(['size','scale','dimensions'].includes(action))return ['size','width','height']
  return [action]
}
const endpoints=scene=>scene.objects.filter(o=>o.kind==='edge').map(o=>[o.start,o.end].join('>')).sort()
export function rubric(config,scene,goals){
  let expected=structuredClone(scene)
  const edits=[]
  for(const g of goals){
    const [op,a]=target(scene,g)
    const [next]=edit(config,expected,op,a)
    const id=scene.objects[g.target].id
    if(op==='arrow')edits.push({action:g.action,id,to:a.to})
    else edits.push({action:g.action,id,values:Object.fromEntries(fields(g.action).map(k=>[k,next.objects[g.target][k]]))})
    expected=next
  }
  assert.equal(expected.revision,goals.length)
  return {expected,edits}
}
export function grade(scene,answer,criteria,ambiguous){
  const {expected,edits}=criteria
  const {session,calls,receipts,decisions,interrupted,error}=answer
  const after=session.scene
  const requested=endpoints(expected)
  const actual=endpoints(after)
  const hits=edits.map(({id,to,values})=>{
    if(to)return actual.includes(id+'>'+to)
    const o=after.objects.find(node=>node.id===id)
    return !!o&&Object.entries(values).every(([k,v])=>same(o[k],v))
  })
  const changed=!same(scene,after)
  const nodes=s=>s.objects.filter(o=>o.kind!=='edge')
  const exactBoard=same(nodes(after),nodes(expected))&&same(actual,requested)&&
    same(after.bars,expected.bars)&&same(after.layout,expected.layout)&&after.revision===expected.revision
  const extra=[],wrong=[]
  const ids=new Set([...scene.objects,...nodes(after)].map(o=>o.id))
  for(const id of ids){
    const prev=scene.objects.find(o=>o.id===id)
    const obj=after.objects.find(o=>o.id===id)
    if(!prev||!obj){extra.push(id);continue}
    const expectedNode=expected.objects.find(o=>o.id===id)
    for(const k of Object.keys(obj)){
      if(same(prev[k],obj[k])||same(obj[k],expectedNode[k]))continue
      const list=edits.some(g=>g.id===id&&Object.hasOwn(g.values??{},k))?wrong:extra
      list.push(id+'.'+k)
    }
  }
  const left=requested.slice()
  for(const edge of actual){
    const index=left.indexOf(edge)
    if(index<0)extra.push(edge)
    else left.splice(index,1)
  }
  if(!same(after.bars,expected.bars))extra.push('bars')
  if(!same(after.layout,expected.layout))extra.push('layout')
  if(after.revision>expected.revision)extra.push('extraRevision')
  const asked=!!session.pending||!!receipts?.some(x=>x.status==='question'||x.resolution?.decision==='ask')
  const refused=!!error||!!interrupted||!decisions
  const completed=!refused&&!asked
  return {hits,exactBoard,changed,extra,wrong,asked,refused,
    exact:edits.length>0&&completed&&exactBoard&&hits.every(Boolean),
    clarified:!!ambiguous&&!!decisions&&!changed&&asked,
    preservation:edits.length===0&&!changed,partial:!!answer.partial,
    firstTool:calls[0]?.type??null}
}
