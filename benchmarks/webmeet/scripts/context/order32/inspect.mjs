// Shared post-hoc diagnostic on archived single and pair edits.
import assert from 'node:assert/strict'
import {board} from '../clutter.mjs'
import {digest,fixtures} from '../clutter-meta.mjs'

const types={colour:'tool.draw-set',shape:'tool.draw-set',grow:'tool.draw-scale',shrink:'tool.draw-scale',rename:'tool.draw-rename',connect:'tool.draw-arrow'}
export function inspect(c,row){
  assert.equal(c.id,row.id)
  assert.equal(c.group,row.group)
  for(const [key,value] of Object.entries(fixtures))assert.equal(row[key],value)
  const scene=board(c)
  assert.equal(row.before,digest(scene))
  const objects=new Map(scene.objects.map(q=>[q.label,q.id]))
  const want=c.expected
  const orders=want.length===row.calls.length?[row.calls]:[]
  if(orders.length&&want.length===2)orders.push(row.calls.slice().reverse())
  const type=(e,q)=>q.type===types[e.op]
  const field=(e,q)=>type(e,q)&&(
    q.type==='tool.draw-set'?q.args.property==='p.'+e.op:
    q.type==='tool.draw-scale'?q.args.direction==='p.'+e.op:true)
  const target=(e,q)=>field(e,q)&&(e.op==='connect'?
    q.args.from===objects.get(e.target)&&q.args.to===objects.get(e.value):q.args.target===objects.get(e.target))
  const all=test=>orders.some(order=>want.every((e,j)=>test(e,order[j])))
  return {id:c.id,tools:all(type),fields:all(field),targets:all(target),exact:row.pass}
}
