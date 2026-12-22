// Direct-call diagnostics on stored predictions. Final outcomes use the unchanged board grader.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {cases,board} from '../clutter.mjs'
import {inspect} from '../order32/inspect.mjs'

const root=new URL('../../../results/context/',import.meta.url)
const original=JSON.parse(readFileSync(new URL('exchanges/drawing-arguments.json',root)))
const partial=process.argv.includes('--partial')
const report={}
for(const [mode,ctx] of [['toolVSS','sum'],['wireVSS','copied']]){
  const parent=mode+'-input1-'+ctx
  const files=[['exchanges',parent]]
  for(const seed of [731,732,733]){
    files.push(['blend31',mode+'-blend31-input1-backward-'+seed])
    for(const tranche of ['base','expanded'])for(const arm of ['all','order','linked'])
      files.push(['roles32',[mode,'roles32',tranche,arm,seed].join('-')])
  }
  for(const [study,name] of files){
    const path=new URL(study+'/'+name+'/diagram.jsonl',root)
    if(partial&&!existsSync(path))continue
    const rows=readFileSync(path,'utf8').trimEnd().split('\n')
    if(partial&&rows.length!==300)continue
    assert.equal(rows.length,cases.length)
    const raw=rows.map(JSON.parse)
    const result={single:[],pair:[]}
    const connections=[]
    raw.forEach((q,i)=>{
      assert.equal(q.mode,mode)
      assert.equal(q.condition,'input1')
      const c=cases[i],d=inspect(c,q)
      result[q.group==='pair'?'pair':'single'].push(d)
      if(q.group!=='connect')return
      const byName=new Map(board(c).objects.map(o=>[o.label,o.id]))
      const {target,value}=c.expected[0]
      const source=byName.get(target),destination=byName.get(value)
      assert(source&&destination&&source!==destination)
      const from=d.tools&&q.calls[0].args.from
      const to=d.tools&&q.calls[0].args.to
      assert.equal(d.targets,from===source&&to===destination)
      connections.push({...d,from:from===source,to:to===destination,
        same:d.tools&&from===to,reversed:from===destination&&to===source})
    })
    if(study==='exchanges')assert.deepEqual(result,original[parent])
    assert.equal(connections.length,50)
    result.connections=connections
    const twoCalls=raw.filter(x=>x.group==='pair'&&x.calls.length===2).length
    const scores={}
    for(const [k,v] of Object.entries(result)){
      scores[k]=Object.fromEntries(Object.keys(v[0]).filter(q=>q!=='id').map(key=>[key,v.filter(r=>r[key]).length]))
    }
    report[name]={...result,twoCalls,scores}
    if(partial)console.log(name,'final',scores.single.exact+scores.pair.exact,'connections',scores.connections.exact,
      'same',scores.connections.same,'two edits',scores.pair.exact,'two calls',twoCalls)
  }
}
if(!partial){
  assert.equal(Object.keys(report).length,44)
  const path=new URL('roles32/direct.json',root)
  if(process.argv.includes('--check'))assert.deepEqual(JSON.parse(readFileSync(path)),report)
  else writeFileSync(path,JSON.stringify(report)+'\n',{flag:'wx'})
}
