// After scoring, describe whether the object names reached the policy as complete rVSS literals.
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {cases} from '../clutter.mjs'
import {sentences} from '../../../../../../wireVM-webmeet/models/common/training/translate.mjs'

const sha = bytes => createHash('sha256').update(bytes).digest('hex')
const directory = new URL('../../../results/context/', import.meta.url)
const reader = readFileSync(new URL('clutter/reader.jsonl',directory))
const cache = sha(reader)
const readings = new Map(reader.toString().trimEnd().split('\n').map(JSON.parse).map(r=>[r.id,r]))
assert.equal(readings.size,300)
const groups = {intact:[],other:[]}
for (const c of cases){
  if(c.group==='pair')continue
  const {op,target,value} = c.expected[0]
  const {syntax} = readings.get(c.id)
  const literals = syntax ? sentences(syntax).flat(1).flatMap(w=>
    w.slots.filter(x=>x[1]==='str').map(x=>x[2])) : []
  const visible = literals.includes(target) && (op!=='connect' || literals.includes(value))
  groups[visible?'intact':'other'].push(c.id)
}
assert.equal(groups.intact.length+groups.other.length,250)
console.log('Single edits by name visibility',groups.intact.length,groups.other.length)
if(!process.argv.includes('--partition')){
  const study = process.argv.includes('--web31') ? 'web31' : 'fit31'
  const file = path => new URL(study+'/'+path,directory)
  const direct = readFileSync(file('direct.json'))
  const results = {}
  for(const [key,rows] of Object.entries(JSON.parse(direct))){
    const calls = readFileSync(new URL((key.endsWith('-sum')||key.endsWith('-copied')?'exchanges/':study+'/')+
      key+'/diagram.jsonl',directory),'utf8').trimEnd().split('\n').map(JSON.parse)
    assert.equal(calls.length,300)
    assert(calls.every(r=>r.cache===cache && r.syntax===readings.get(r.id).syntaxSha256))
    const selected = new Map(rows.map(r=>[r.id,r]))
    assert.equal(selected.size,250)
    const by = results[key] = {}
    for (const [group,ids] of Object.entries(groups)){
      by[group] = {total:ids.length}
      for (const stage of ['tools','fields','targets','exact']){
        by[group][stage] = ids.filter(id=>selected.get(id)[stage]).length
      }
    }
  }
  assert.equal(Object.keys(results).length,42)
  const text = JSON.stringify({cache,direct:sha(direct),groups,results},null,2)+'\n'
  if(process.argv.includes('--check'))assert.equal(readFileSync(file('names.json'),'utf8'),text)
  else writeFileSync(file('names.json'),text,{flag:'wx'})
}
