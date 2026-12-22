// After-the-fact descriptive breakdown. No calls, weights, choices or grades change.
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {cases} from './clutter.mjs'
import {sha} from './clutter-meta.mjs'
import {sentences} from '../../../../../wireVM-webmeet/models/common/training/translate.mjs'

const path=new URL('../../results/context/clutter/',import.meta.url)
const files=new URL('role-probe-v1/',path)
const read=url=>readFileSync(url,'utf8')
const lines=t=>t.trimEnd().split('\n').map(JSON.parse)
const audit=JSON.parse(read(new URL('audit.json',files)))
const readings=read(new URL('reader.jsonl',path)),raw=read(new URL('raw.jsonl',files))
assert.equal(sha(raw),audit.raw)
assert.equal(sha(readings),audit.reader)
const material=new Map(lines(readings).map(r=>{
  const values=new Set(sentences(r.syntax).flat(1).flatMap(w=>w.slots.filter(x=>x[1]==='str').map(x=>x[2])))
  const {expected:[a]}=cases.find(c=>c.id===r.id)
  const whole=values.has(a.target)&&(a.op!=='connect'||values.has(a.value))
  return [r.id,whole]
}))
const table=['# Follow-up on literal representation','',
  'Retrospective breakdown of the supplied-operation diagnostic. Whole requires each requested label to appear '
  +'as a single unchanged string value in the formalizer output. Other includes labels distributed over multiple '
  +'slots. An arrow in Same address has both slots pointing to the same object. No example or decision is changed.','',
  '| Channel | Board | Requested labels | Group | Count | All targets right | Same address |',
  '|---|---|---|---|---:|---:|---:|']
const rows=lines(raw)
for(const channel of ['pooled','roles'])for(const condition of new Set(rows.map(r=>r.condition))){
  for(const b of [true,false])for(const connect of [true,false]){
    const group=rows.filter(r=>r.condition===condition&&material.get(r.id)===b&&(r.group==='connect')===connect)
    const right=group.filter(r=>r.arguments.length&&r.arguments.every(a=>a.expected===a[channel].selected)).length
    const same=group.filter(({arguments:[a,z]})=>a&&z&&a[channel].selected&&a[channel].selected===z[channel].selected).length
    table.push('| '+[channel,condition,b?'whole':'other',connect?'arrows':'other edits',group.length,right,connect?same:'—'].join(' | ')+' |')
  }
}
const file=new URL('breakdown.md',files)
if(process.argv[2]==='--check')assert.equal(read(file),table.join('\n')+'\n')
else writeFileSync(file,table.join('\n')+'\n',{flag:'wx'})
