// Post-hoc comparison with the same labelled single and pair edits.
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import assert from 'node:assert/strict'
import {cases} from '../clutter.mjs'
import {inspect} from '../order32/inspect.mjs'

const root=new URL('../../../results/context/transfer32/',import.meta.url)
const partial=process.argv.includes('--partial')
const reports={}
for(const mode of ['toolVSS','wireVSS']){
  for(const tranche of ['base','expanded'])for(const arm of ['all','linked']){
    for(const suffix of ['','-731','-732','-733']){
      const name=[mode,'transfer32',tranche,arm].join('-')+suffix
      const path=new URL(name+'/diagram.jsonl',root)
      if(partial&&!existsSync(path))continue
      const rows=readFileSync(path,'utf8').trimEnd().split('\n')
      if(partial&&rows.length!==300)continue
      assert.equal(rows.length,cases.length)
      const raw=rows.map(JSON.parse)
      const result={single:[],pair:[],connections:[]}
      raw.forEach((row,index)=>{
        assert.equal(row.mode,mode)
        assert.equal(row.condition,'input1')
        const item=inspect(cases[index],row)
        result[row.group==='pair'?'pair':'single'].push(item)
        if(row.group==='connect'){
          const same=item.tools&&row.calls[0].args.from===row.calls[0].args.to
          result.connections.push({...item,same})
        }
      })
      const scores={}
      for(const [key,group] of Object.entries(result))
        scores[key]=Object.fromEntries(Object.keys(group[0]).filter(z=>z!=='id').map(z=>[z,group.filter(r=>r[z]).length]))
      assert.equal(result.connections.length,50)
      const twoCalls=raw.filter(r=>r.group==='pair'&&r.calls.length===2).length
      reports[name]={...result,twoCalls,scores}
      if(partial)console.log(name,'exact',scores.single.exact+scores.pair.exact,
        'arrows',scores.connections.exact,'same',scores.connections.same,'two',scores.pair.exact)
    }
  }
}
if(!partial){
  assert.equal(Object.keys(reports).length,32)
  const path=new URL('direct.json',root)
  if(process.argv.includes('--check'))assert.deepEqual(JSON.parse(readFileSync(path)),reports)
  else writeFileSync(path,JSON.stringify(reports)+'\n',{flag:'wx'})
}
