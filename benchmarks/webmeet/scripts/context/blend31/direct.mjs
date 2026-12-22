// Recorded calls only. Keep the final board grades in the shared grader unchanged.
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {cases,board} from '../clutter.mjs'
import {fixtures,digest} from '../clutter-meta.mjs'

const root = new URL('../../../results/context/',import.meta.url)
const out = new URL('blend31/direct.json',root)
const archived = JSON.parse(readFileSync(new URL('fit31/direct.json',root)))
const report = {}
const types = {grow:'tool.draw-scale',shrink:'tool.draw-scale',colour:'tool.draw-set',
  shape:'tool.draw-set',rename:'tool.draw-rename',connect:'tool.draw-arrow'}

function inspect(c,row) {
  assert.equal(c.id,row.id)
  assert.equal(c.group,row.group)
  for(const [k,v] of Object.entries(fixtures))assert.equal(row[k],v)
  const scene = board(c)
  assert.equal(digest(scene),row.before)
  const ids = new Map(scene.objects.map(o=>[o.label,o.id]))
  assert.equal(c.expected.length,1)
  const {op,target,value} = c.expected[0]
  const [call] = row.calls
  const tools = row.calls.length===1 && call.type===types[op]
  let fields=tools
  if(fields && call.type==='tool.draw-set')fields=call.args.property==='p.'+op
  if(fields && call.type==='tool.draw-scale')fields=call.args.direction==='p.'+op
  let targets=fields && call.args.target===ids.get(target)
  const endpoints={}
  if(op==='connect'){
    endpoints.from=tools && call.args.from===ids.get(target)
    endpoints.to=tools && call.args.to===ids.get(value)
    targets=endpoints.from && endpoints.to
    endpoints.both=targets
    endpoints.reversed=tools && call.args.from===ids.get(value) && call.args.to===ids.get(target)
  }
  return {id:c.id,tools,fields,targets,exact:row.pass,...endpoints}
}

for(const mode of ['toolVSS','wireVSS']){
  for(const seed of [731,732,733]){
    const group = [['fit31',mode+'-input1-contrast-'+seed]]
    for(const study of ['web31','blend31'])
      for(const arm of ['replay','backward'])group.push([study,[mode,study,'input1',arm,seed].join('-')])
    for(const [study,key] of group){
      const bytes=readFileSync(new URL(study+'/'+key+'/diagram.jsonl',root))
      const raw=bytes.toString().trimEnd().split('\n').map(JSON.parse)
      assert.equal(raw.length,300)
      const rows=cases.flatMap((c,j)=>c.group==='pair'?[]:[inspect(c,raw[j])])
      assert.equal(rows.length,250)
      assert.equal(rows.filter(r=>'both' in r).length,50)
      if(study==='fit31')assert.deepEqual(rows.map(({from,to,both,reversed,...d})=>d),archived[key])
      report[key]=rows
    }
  }
}
assert.equal(Object.keys(report).length,30)
const text = JSON.stringify(report)+'\n'
if(process.argv.includes('--check'))assert.equal(readFileSync(out,'utf8'),text)
else writeFileSync(out,text,{flag:'wx'})
