// Independent postconditions. The model runner never receives the reference
// scene, the target IDs or a choice among alternate programs.
import assert from 'node:assert/strict'
import {isDeepStrictEqual as same} from 'node:util'
import {edit,initial} from '../../../../../../wireVM-webmeet/wireVMTools/diagram/scene.mjs'

export const board=labels=>initial(labels.map(name=>[name,'grey']))
const nodes=s=>s.objects.filter(o=>o.kind==='node')
const edges=s=>s.objects.filter(o=>o.kind==='edge')
const byName=(scene,name)=>nodes(scene).find(o=>o.label===name)
const object=(s,id)=>s.objects.find(o=>o.id===id)
const arrow=o=>o.start+'>'+o.end
export function reference(c,scene,effects){
  let target=structuredClone(scene)
  const wanted=[]
  for(const [kind,name,value] of effects){
    const from=byName(target,name)
    const old=target
    let id=from?.id,to
    if(kind==='node'){
      assert(!from)
      ;[target,id]=edit(c,target,'node',{name})
    }else{
      assert(from,name)
      if(kind==='arrow'){
        to=byName(target,value).id
        ;[target]=edit(c,target,'arrow',{from:id,to})
      }else if(kind==='rename'){
        ;[target]=edit(c,target,'rename',{target:id,name:value})
      }else{
        assert(['colour','size'].includes(kind))
        ;[target]=edit(c,target,'set',{target:id,property:kind,value})
      }
    }
    assert.notDeepEqual(old,target)
    wanted.push({kind,id,to,name,value})
  }
  assert.equal(target.revision,scene.revision+effects.length)
  return {target,wanted}
}
function align(scene,target,actual){
  const mapping=new Map(nodes(scene).map(n=>[n.id,n.id]))
  for(const n of nodes(target))if(!mapping.has(n.id)){
    const match=nodes(actual).find(o=>!object(scene,o.id)&&o.label===n.label)
    if(match)mapping.set(n.id,match.id)
  }
  return mapping
}
export function grade(scene,actual,{target,wanted}){
  const matched=align(scene,target,actual)
  const hits=wanted.map(({kind,id,to,name,value})=>{
    const item=object(actual,matched.get(id))
    if(!item||item.kind!=='node')return false
    if(kind==='arrow')return edges(actual).some(o=>o.start===item.id&&o.end===matched.get(to))
    if(kind==='node')return item.label===name
    if(kind==='rename')return item.label===value
    if(kind==='size')return item.size===value&&!item.width&&!item.height
    return item[kind]===value
  })
  const unexpected=[],wrongValues=[]
  for(const o of nodes(scene)){
    const after=object(actual,o.id),expected=object(target,o.id)
    if(!after||after.kind!=='node'){unexpected.push(o.id+' missing');continue}
    for(const k of Object.keys(after)){
      if(same(after[k],o[k])||same(after[k],expected[k]))continue
      const list=same(o[k],expected[k])?unexpected:wrongValues
      list.push(o.id+'.'+k)
    }
  }
  const newlyMatched=new Set([...matched.values()])
  for(const o of nodes(actual))if(!newlyMatched.has(o.id))unexpected.push(o.id+' added')
  const planned=edges(target).map(o=>matched.get(o.start)+'>'+matched.get(o.end))
  for(const e of edges(actual)){
    const j=planned.indexOf(arrow(e))
    if(j<0)unexpected.push(arrow(e))
    else planned.splice(j,1)
  }
  if(!same(actual.bars,scene.bars))unexpected.push('bars')
  if(actual.objects.some(o=>!['node','edge'].includes(o.kind)))unexpected.push('other objects')
  if(actual.layout?.axis!==target.layout?.axis||actual.layout?.manual!==target.layout?.manual)unexpected.push('layout')
  if(actual.revision>target.revision)unexpected.push('extra mutations')
  return {hits,exact:same(actual,target),unexpected,wrongValues,changed:!same(scene,actual)}
}
