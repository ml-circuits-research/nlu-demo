// Post-hoc error analysis only. Never run during prediction or substitute an action.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {cases,board} from './clutter.mjs'
import {sha} from './clutter-meta.mjs'
import {sentences} from '../../../../../wireVM-webmeet/models/common/training/translate.mjs'

const [family,panel,option]=process.argv.slice(2)
assert(['baseline','fit'].includes(family)&&['half','full'].includes(panel))
assert(!option||option==='--check')
const root='nlu-demo/benchmarks/webmeet/results/context/clutter/'
const prefix=root+'board-'+family+'-v1/'+panel
const report=JSON.parse(readFileSync(prefix+'.json'))
const casesById=new Map(cases.map(c=>[c.id,c]))
const readLines=raw=>raw.toString().trimEnd().split('\n').map(JSON.parse)
const readings=readFileSync(root+'reader.jsonl')
assert.equal(sha(readings),report.experiment.cacheSha256)
const syntax=new Map(readLines(readings).map(r=>[r.id,r]))
const file=fileURLToPath(new URL('../../../../docs/model-comparison/build/runtime.zip',import.meta.url))
assert.equal(sha(readFileSync(file)),report.experiment.runtimeSha256)
const {host}=JSON.parse(execFileSync('unzip',['-p',file,'menu'],{maxBuffer:16*1024**2}),
  (_,v)=>v?.__map?new Map(v.__map):v?.__set?new Set(v.__set):v)

function compare(c,r){
  const {op,target,value}=c.expected[0]
  // The six relevant IDs are stable across all placements and sizes.
  const nodes=board(c).objects
  const src=nodes.find(o=>o.label===target)
  const dst=op==='connect'?nodes.find(o=>o.label===value):null
  const input=syntax.get(c.id)
  assert.equal(input.syntaxSha256,r.syntaxSha256)
  const literals=input.syntax?sentences(input.syntax).flat(1).flatMap(w=>
    w.slots.filter(x=>x[1]==='str').map(x=>x[2])):[]
  const whole=literals.includes(target)&&(!dst||literals.includes(value))
  const effect=r.delta
  if(r.pass)return {category:'exact',whole}
  if(!r.accepted||!effect||effect.removed.length)return {category:'other',whole}
  if(op==='connect'){
    if(effect.added.length!==1||effect.updated.length||effect.added[0].kind!=='edge')
      return {category:'other',whole}
    const {start,end}=effect.added[0]
    if(start===src.id&&end===dst.id)return {category:'other',whole}
    return {category:'wrongObject',whole,reversed:start===dst.id&&end===src.id}
  }
  if(effect.updated.length!==1||effect.added.length)return {category:'other',whole}
  const {id,fields}=effect.updated[0]
  const [field]=Object.keys(fields)
  const expected=({colour:'colour',rename:'label',grow:'size',shrink:'size',shape:'shape'})[op]
  if(Object.keys(fields).length!==1||field!==expected)return {category:'other',whole}
  const sizes=Object.keys(host.book.scale)
  const wanted=field==='shape'?host.book.shape[value]:field==='size'?
    sizes[sizes.indexOf(src.size)+(op==='grow'?1:-1)]:value
  assert(wanted)
  if(fields[field][1]===wanted&&id!==src.id)return {category:'wrongObject',whole}
  if(fields[field][1]!==wanted&&id===src.id)return {category:'wrongValue',whole}
  return {category:'other',whole}
}

const grouped=new Map()
for(const item of report.files){
  const raw=readFileSync(item.file)
  assert.equal(sha(raw),item.sha256)
  const name=item.file.split('/').at(-2)
  for(const r of readLines(raw)){
    const c=casesById.get(r.id)
    if(c.expected.length!==1||r.capacity)continue
    const out=compare(c,r)
    for(const kind of r.condition==='short'?['all',c.group,out.whole?'whole':'other syntax']:['all']){
      const group=[name,r.condition,kind].join(' | ')
      if(!grouped.has(group))grouped.set(group,{exact:[],wrongObject:[],wrongValue:[],other:[],reversed:[]})
      const record=grouped.get(group)
      record[out.category].push(r.id)
      if(out.reversed)record.reversed.push(r.id)
    }
  }
}
const text=['# Drawing error analysis · '+family+' · '+panel,'',
  'Post-hoc analysis after inspecting development errors. [Original grades]('+panel+'.md) · [Case IDs]('+panel+'.targets.json).',
  'Only single edits with sufficient capacity are included. Wrong object means a single change with the requested '
  +'field and value on a different object, or a new directed edge with at least one wrong endpoint. Reversals are '
  +'included in wrong object. Wrong value requires a single change of the intended field on the intended node. '
  +'Other includes different operations, extra effects, unchanged boards and failures. No partial credit. '
  +'Whole means every target name occurs unchanged as a single string literal in the SOP reading. '
  +'Multiple literals can still represent a full name. The syntax and operation breakdowns overlap.','',
  '| Model | Board | Subset | Cases | Exact | Wrong object | Reversals | Wrong value | Other |',
  '|---|---|---|---:|---:|---:|---:|---:|---:|']
for(const [key,g] of [...grouped].sort(([a],[b])=>a<b?-1:a>b?1:0)){
  const ids=[...g.exact,...g.wrongObject,...g.wrongValue,...g.other]
  assert.equal(ids.length,new Set(ids).size)
  text.push('| '+key+' | '+[ids.length,g.exact.length,g.wrongObject.length,g.reversed.length,
    g.wrongValue.length,g.other.length].join(' | ')+' |')
}
for(const [suffix,content] of [['md',text.join('\n')],['json',JSON.stringify(Object.fromEntries(grouped),null,2)]]){
  const path=prefix+'.targets.'+suffix
  if(option)assert.equal(readFileSync(path,'utf8'),content+'\n')
  else writeFileSync(path,content+'\n',{flag:'wx'})
}
