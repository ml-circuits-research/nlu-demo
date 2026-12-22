// Audit the typed query candidates on the original short drawing boards.
// Expected labels are used after building each input. No tool is called.
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {board,cases} from '../clutter.mjs'
import {loadCandidate} from '../../../../../../wireVM-webmeet/tools/simulation/load.mjs'
import {sentences} from '../../../../../../wireVM-webmeet/models/common/training/translate.mjs'
import {start} from '../../../../../../wireVM-webmeet/wireVMTools/diagram/scene.mjs'
import {get} from '../../../../../../wireVM-webmeet/wireVMTools/common/wires.mjs'
import {request} from '../../../../../../wireVM-webmeet/wireVMTools/common/inference.mjs'
import {wireTarget} from '../../../../../../wireVM-webmeet/wireVMTools/common/policy-contract.mjs'

const [mode]=process.argv.slice(2)
const id=mode+'-mass38-relabel54-731'
const root=new URL('../../../results/context/',import.meta.url)
const input=readFileSync(new URL('clutter/reader.jsonl',root))
const decisions=readFileSync(new URL('stories35/controls/'+id+'/diagram.jsonl',root))
const sha=x=>createHash('sha256').update(x).digest('hex')
const rows=b=>b.toString().trimEnd().split('\n').map(JSON.parse)
const logs=rows(decisions),readings=rows(input)
const file='wireVM-webmeet/runs/mass38/'+id+'.zip'
const weights=sha(readFileSync(file))
const {runtime}=await loadCandidate(mode,file,undefined,undefined,{reusePrefix:false})
const summary={},records=[]
try{
  assert.equal(cases.length,logs.length)
  for(const [i,c] of cases.entries()){
    const log=logs[i],r=readings[i]
    const scene=board({id:c.id,labels:c.labels})
    assert.equal(log.weights,weights)
    assert.equal(log.id,c.id)
    assert.equal(r.id,c.id)
    assert.equal(sha(input),log.cache)
    assert.equal(sha(JSON.stringify(scene)),log.before)
    assert.equal(sha(r.syntax),log.syntax)
    const tx=request(runtime,start(scene),sentences(r.syntax))
    const values=tx.inputWires.filter(w=>w.type==='vm.value')
    const available=new Map()
    for(const w of values){
      wireTarget(runtime.lib.config,tx.enc,{type:'tool.draw-find',args:{query:w.id}})
      available.set(get(w,'text').toLowerCase(),w.id)
    }
    const labels=new Set(c.expected.flatMap(g=>g.op==='connect'?[g.target,g.value]:[g.target]))
    const keys=[...labels].map(label=>available.get(label.toLowerCase())??null)
    const all=keys.every(Boolean)
    const full=all&&keys.every(key=>log.calls.some(c=>c.type==='tool.draw-find'&&c.args.query===key))
    const kind=(labels.size===1?'one':'several')+([...labels].some(v=>v.includes(' '))?'-multiword':'-singleWord')
    const group=summary[kind]??={n:0,available:0,full:0,fullExact:0}
    group.n++
    group.available+=Number(all)
    group.full+=Number(full)
    group.fullExact+=Number(full&&log.pass)
    records.push({id:c.id,keys,kind,full,exact:log.pass})
  }
}finally{await runtime.lib.close()}
const result={mode,weights,cache:sha(input),decisions:sha(decisions),summary,records}
writeFileSync(new URL('mass38/strict54/'+mode+'-values.json',root),JSON.stringify(result,null,2)+'\n',{flag:'wx'})
console.log(mode,summary)
