// The board is fixed by the case ID, supplied labels and size only.
import assert from 'node:assert/strict'
import {isDeepStrictEqual as equal} from 'node:util'
import {initial,dimensions,add} from '../../../../../wireVM-webmeet/wireVMTools/diagram/scene.mjs'

export const levels=[['short',0],['512',230],['1024',480],['4096',2000]]
const bases=new Map()
const pitch=400

export function board({id,labels},extra){
  assert.equal(labels.length,4)
  const phase=(Number(id.split('-').at(-1))-1)%3
  const placement=['start','middle','end'][phase]
  assert(placement)
  const offset=Math.floor(phase*extra/2)
  // Construct the unlabelled geometry once per size. Keep all grid coordinates
  // within the editor's range, with room for a larger or renamed node.
  if(!bases.has(extra)){
    const base=initial(Array.from({length:extra+4},(_,i)=>['Parcel '+(i+1),'grey']))
    base.layout={...base.layout,axis:'grid',manual:true}
    base.objects=base.objects.map((o,i)=>({...o,x:i%48*pitch,y:Math.floor(i/48)*pitch}))
    bases.set(extra,base)
  }
  const base=bases.get(extra)
  const objects=base.objects.map((o,i)=>{
    if(i>=offset&&i<offset+labels.length)return {...o,label:labels[i-offset]}
    // The same unrelated labels occur in the same order for all placements.
    return {...o,label:'Parcel '+(i<offset?i+1:i-labels.length+1)}
  })
  assert.equal(new Set(objects.map(o=>o.label.toLowerCase())).size,objects.length)
  return {placement,offset,scene:{...base,objects}}
}

export function checkGrid(config,scene){
  const occupied=new Set()
  for(const o of scene.objects){
    if(o.kind!=='node')continue
    const [w,h]=dimensions(config,o)
    assert(w<pitch&&h<pitch&&o.x%pitch===0&&o.y%pitch===0)
    const key=o.x+','+o.y
    assert(!occupied.has(key))
    occupied.add(key)
  }
}

// These functions are only used by the grader. Nothing here supplies arguments
// to the policy, steps the transaction, or modifies the session it returns.
function goal(config,scene,{op,target,value}){
  const byLabel=name=>scene.objects.find(o=>o.label===name)
  const src=byLabel(target)
  assert(src)
  if(op==='connect'){
    const dst=byLabel(value)
    assert(dst&&dst!==src)
    return add(scene,'edge','',{start:src.id,end:dst.id})[0]
  }
  let patch
  if(op==='grow'){
    const sizes=Object.keys(config.book.scale)
    const size=sizes[sizes.indexOf(src.size)+1]
    assert(size&&config.book.scale[size]>config.book.scale[src.size]&&value===null)
    patch={size}
  }else if(op==='rename'){
    assert(value&&!byLabel(value))
    patch={label:value}
  }else{
    assert(op==='colour'&&Object.hasOwn(config.ink,value)&&src.colour!==value)
    patch={colour:value}
  }
  return {...scene,objects:scene.objects.map(o=>o===src?{...o,...patch}:o)}
}

export function delta(before,after){
  const old=new Map(before.objects.map(o=>[o.id,o]))
  const live=new Set(after.objects.map(o=>o.id))
  const added=[],removed=[],updated=[]
  for(const o of after.objects){
    const previous=old.get(o.id)
    if(!previous){added.push(o);continue}
    const fields={}
    for(const key of new Set([...Object.keys(o),...Object.keys(previous)])){
      if(!equal(previous[key],o[key]))fields[key]=[previous[key],o[key]]
    }
    if(Object.keys(fields).length)updated.push({id:o.id,label:previous.label,fields})
  }
  for(const {id,label} of before.objects)if(!live.has(id))removed.push({id,label})
  const changes={added,removed,updated}
  for(const key of ['layout','bars'])if(!equal(before[key],after[key]))changes[key]=after[key]??null
  const oldOrder=before.objects.filter(o=>live.has(o.id)).map(o=>o.id)
  const newOrder=after.objects.filter(o=>old.has(o.id)).map(o=>o.id)
  if(!equal(oldOrder,newOrder))changes.order=newOrder
  return changes
}

export function grade(config,before,after,expected){
  const wanted=goal(config,before,expected)
  const matches=equal(wanted.objects,after.objects)&&equal(wanted.bars,after.bars)&&equal(wanted.layout,after.layout)
  return {delta:delta(before,after),matches}
}
