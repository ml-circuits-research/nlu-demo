// Post-hoc diagnostic only. The locked grader supplies every final effect.
import {readFileSync, writeFileSync, existsSync} from 'node:fs'
import assert from 'node:assert/strict'
import {cases, board} from '../clutter.mjs'
import {digest, fixtures} from '../clutter-meta.mjs'

const root = new URL('../../../results/context/', import.meta.url)
const web31 = process.argv.includes('--web31')
const study = web31 ? 'web31' : 'fit31'
const arms = web31 ? ['replay','backward'] : ['random','contrast']
const out = new URL(study+'/direct.json',root)
const partial = process.argv.includes('--partial')
const expected = JSON.parse(readFileSync(new URL('exchanges/drawing-arguments.json', root)))
const types = {
  colour:'tool.draw-set', shape:'tool.draw-set', connect:'tool.draw-arrow',
  grow:'tool.draw-scale', shrink:'tool.draw-scale', rename:'tool.draw-rename'
}

function trace(c,row){
  assert.equal(c.id,row.id)
  assert.equal(c.group,row.group)
  assert.equal(c.expected.length,1)
  const scene = board(c)
  assert.equal(digest(scene),row.before)
  for(const [k,v] of Object.entries(fixtures)) assert.equal(row[k],v)
  const ids = new Map(scene.objects.map(o=>[o.label,o.id]))
  const {op,target,value} = c.expected[0]
  const [call] = row.calls
  const tools = row.calls.length===1 && call.type===types[op]
  let fields = tools
  if(fields && (op==='colour'||op==='shape')) fields=call.args.property==='p.'+op
  if(fields && (op==='grow'||op==='shrink')) fields=call.args.direction==='p.'+op
  const targets = fields && (op==='connect' ?
     call.args.from===ids.get(target) && call.args.to===ids.get(value) :
     call.args.target===ids.get(target))
  return {id:c.id,tools,fields,targets,exact:row.pass}
}

const report = {}
for(const [mode,suffix] of [['toolVSS','sum'],['wireVSS','copied']]){
  for(const i of [1,5,4]){
    const parent = mode+'-input'+i+'-'+suffix
    const names = [parent]
    const prefix = web31 ? mode+'-web31' : mode
    for(const arm of arms)for(const seed of [731,732,733])
      names.push([prefix,'input'+i,arm,seed].join('-'))
    for(const name of names){
      const file = new URL((name===parent?'exchanges/':study+'/')+name+'/diagram.jsonl',root)
      if(partial && !existsSync(file)) continue
      const lines = readFileSync(file,'utf8').trimEnd().split('\n')
      if(partial && lines.length!==300) continue
      assert.equal(lines.length,cases.length)
      const records = lines.map(JSON.parse)
      const selected = cases.flatMap((c,j) => c.group==='pair'?[]:[trace(c,records[j])])
      assert.equal(selected.length,250)
      if(name===parent) assert.deepEqual(selected,expected[parent].single)
      report[name]=selected
      if(partial) console.log(name,...['tools','fields','targets','exact'].map(k=>selected.filter(r=>r[k]).length))
    }
  }
}
if(!partial){
  const text = JSON.stringify(report)+'\n'
  if(process.argv.includes('--check')) assert.equal(readFileSync(out,'utf8'),text)
  else writeFileSync(out,text,{flag:'wx'})
}
