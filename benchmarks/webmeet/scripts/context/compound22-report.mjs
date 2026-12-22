// Count independent requested operations, not just whether the transaction committed.
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {parseProgram} from '../../../../docs/model-comparison/wireVMTools/common/vm.mjs'
import {handle} from '../../../../docs/model-comparison/wireVMTools/common/wires.mjs'
import release from '../../../../docs/build/manifest.mjs'
import {caseDir,resultDir} from '../paths.mjs'
const root=join(resultDir,'context/release-joint100')
const input=readFileSync(join(caseDir,'context/compound22.json'))
const digest=x=>createHash('sha256').update(x).digest('hex')
const cases=JSON.parse(input)
const summary={}
const md=['# Multiple instructions in a browser request','',
  '[Visitor messages](../../../cases/context/compound22.json) · [Per-message counts](compound.json) · [Method and jobs](README.md)','',
  'Each requested node is a separate labelled node. The other messages specify a set of edits. Type counts a matching operation, Args requires every canonical argument as well, and Visible counts a requested result in the final scene. Each prediction can count only once per column. Issued includes unrelated operations and rejected calls. Partial credit here never changes the whole-scene benchmark. Grading was written after inspecting the traces.','',
  '| Model | Case | Requested | Issued | Type | Args | Visible | Time in ms |',
  '|---|---|---:|---:|---:|---:|---:|---:|']
function consume(pool,fn){
  const i=pool.findIndex(fn)
  if(i<0)return false
  pool.splice(i,1)
  return true
}
for(const mode of ['toolVSS','wireVSS']){
  const filename=mode+'-chromium.jsonl'
  const raw=readFileSync(join(root,filename))
  const rows=raw.toString().trimEnd().split('\n').map(JSON.parse)
  assert.equal(rows.length,cases.length+6)
  assert(rows.every(r=>r.cases===digest(input)&&r.model===release.active[mode].sha256))
  const times=rows.slice(0,6).map(r=>r.ms).sort((a,b)=>a-b)
  const results=[]
  for(const [i,c] of cases.entries()){
    const r=rows[i+6]
    assert.equal(c.id,r.id)
    assert.equal(c.say,r.say)
    const calls=r.program?parseProgram(r.program):[]
    const types=[...calls],exact=[...calls],after=[...r.after.objects]
    const address=label=>r.before.objects.find(o=>o.label===label).id
    const goals=(c.edits??c.names.map(n=>['node',n])).map(([k,a,b])=>{
      const type='tool.draw-'+k
      const target=k==='node'?null:address(a)
      const args=k==='node'?{name:'literal.'+handle(a)}:
        k==='arrow'?{from:target,to:address(b)}:
        k==='rename'?{target,name:'literal.'+handle(b)}:
        {target,property:'p.colour',value:'literal.'+handle(b)}
      return {type,args,matched:consume(types,x=>x.type===type),
        exact:consume(exact,x=>x.type===type&&Object.keys(x.args).length===Object.keys(args).length&&
          Object.entries(args).every(([key,value])=>x.args[key]===value)),
        visible:consume(after,o=>k==='arrow'?o.kind==='edge'&&o.start===target&&o.end===args.to:
          o.kind==='node'&&(k==='node'?o.label===a:o.id===target&&(k==='rename'?o.label===b:o.colour===b)))}
    })
    const counts=['matched','exact','visible'].map(k=>goals.filter(g=>g[k]).length)
    md.push('| ['+mode+']('+filename+') | '+[c.id,goals.length,calls.length,...counts,Math.round(r.ms)].join(' | ')+' |')
    results.push({id:c.id,goals,extraTypes:types.map(t=>t.type),status:r.status,ms:r.ms})
  }
  summary[mode]={sha256:digest(raw),sixControlMedianMs:(times[2]+times[3])/2,results}
}
for(const [file,value] of [['compound.json',JSON.stringify(summary,null,2)+'\n'],['compound.md',md.join('\n')+'\n']]){
  const path=join(root,file)
  if(process.argv.includes('--check'))assert.equal(value,readFileSync(path,'utf8'))
  else writeFileSync(path,value,{flag:'wx'})
}
