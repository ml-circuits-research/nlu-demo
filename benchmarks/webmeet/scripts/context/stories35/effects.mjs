// This module is only used to certify reference boards and to grade saved results.
import assert from 'node:assert/strict'
import {isDeepStrictEqual as same} from 'node:util'

const item=(scene,id)=>scene.objects.find(o=>o.id===id)
function unique(rows){
  assert.equal(rows.length,1)
  return rows[0]
}

// Names and ordered endpoint labels are unique in the reference boards.
function identify(scene,o){
  if(!o)return null
  if(o.kind==='edge')return {kind:o.kind,from:item(scene,o.start).label,to:item(scene,o.end).label}
  return {kind:o.kind,label:o.label}
}

function find(scene,key){
  if(!key)return []
  return scene.objects.filter(o=>same(identify(scene,o),key))
}

function direction(node,anchor){
  if(!node||!anchor)return null
  return [Math.sign(node.x-anchor.x),Math.sign(node.y-anchor.y)]
}

export function describe(calls,before,after,book){
  const literal=v=>{
    assert(v.startsWith('literal.'))
    return v.slice('literal.'.length)
  }
  const constant=v=>{
    assert(v.startsWith('p.'))
    return v.slice(2)
  }
  return calls.map(({type,args})=>{
    let id=args.target
    if(type==='tool.draw-node')id=unique(after.objects.filter(o=>o.kind==='node'&&o.label===literal(args.name))).id
    if(type==='tool.draw-arrow')id=unique(after.objects.filter(o=>o.kind==='edge'&&o.start===args.from&&o.end===args.to)).id
    const old=item(before,id),next=item(after,id)
    const effect={type,id,prior:identify(before,old),goal:identify(after,next)}
    switch(type){
      case 'tool.draw-node':
      case 'tool.draw-arrow':
        assert(next&&!old)
        break
      case 'tool.draw-delete':
        assert(old&&!next)
        break
      case 'tool.draw-rename':
        assert(old&&next&&old.label!==next.label)
        assert.equal(literal(args.name),next.label)
        break
      case 'tool.draw-place':
        effect.anchor=args.anchor
        effect.origin=identify(after,item(after,args.anchor))
        effect.direction=book.direction[constant(args.relation)].split(' ').map(Number)
        break
      case 'tool.draw-scale':{
        const sizes=Object.keys(book.scale)
        effect.field='size'
        effect.value=sizes[sizes.indexOf(old.size)+Number(book.delta[constant(args.direction)])]
        break
      }
      case 'tool.draw-set':{
        effect.field=constant(args.property)
        const value=literal(args.value)
        effect.value=effect.field==='shape'?book.shape[value]:value
        break
      }
      default: throw Error('Unspecified goal '+type)
    }
    assert(changed(effect,before,after),'Requested effect missing '+JSON.stringify(effect))
    return effect
  })
}

// This is a diagnostic of individual effects, independent of action ordering.
// A no-op, duplicate directed link or missing original object earns no partial credit.
export function changed(e,before,after){
  const old=find(before,e.prior)
  const next=find(after,e.goal)
  if(e.type==='tool.draw-delete')return old.length===1&&find(after,e.prior).length===0
  if(next.length!==1)return false
  const now=next[0]
  if(e.type==='tool.draw-node'||e.type==='tool.draw-arrow')
    return !find(before,e.goal).length
  if(e.prior&&(old.length!==1||old[0].id!==now.id))return false
  if(e.type==='tool.draw-rename')return !find(after,e.prior).length
  const orig=item(before,now.id)
  if(e.type==='tool.draw-place'){
    const anchors=find(after,e.origin)
    if(anchors.length!==1)return false
    return same(direction(now,anchors[0]),e.direction)&&
      !same(direction(orig,item(before,anchors[0].id)),e.direction)
  }
  return now[e.field]===e.value&&orig?.[e.field]!==e.value
}

function canonical(scene,geometry){
  const label=id=>id?item(scene,id).label:''
  const rows=scene.objects.map(({id,x,y,start,end,members,...rest})=>{
    const attrs={...rest,start:label(start),end:label(end),members:members.map(label).sort()}
    if(geometry)Object.assign(attrs,{x,y})
    return JSON.stringify(attrs,Object.keys(attrs).sort())
  })
  return {rows:rows.sort(),bars:scene.bars,axis:scene.layout?.axis,
    ...(geometry?{manual:scene.layout?.manual,order:scene.layout?.order.map(label)}:{})}
}

// Relations carry forward through renames. Ignore automatic insertion positions
// in the primary comparison. Also report exact coordinates and layout order.
export function compare(actual,goal,placements){
  const content=same(canonical(actual,false),canonical(goal,false))
  const positions=placements.every(e=>{
    const node=item(goal,e.id),anchor=item(goal,e.anchor)
    const actualNode=find(actual,identify(goal,node))
    const actualAnchor=find(actual,identify(goal,anchor))
    return actualNode.length===1&&actualAnchor.length===1&&
      same(direction(actualNode[0],actualAnchor[0]),e.direction)
  })
  return {content,positions,semantic:content&&positions,
    coordinates:content&&positions&&same(canonical(actual,true),canonical(goal,true))}
}
