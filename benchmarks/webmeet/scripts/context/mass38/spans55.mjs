// Offline availability study. No policy prediction and no changes to any input or test.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {sentences} from '../../../../../../wireVM-webmeet/models/common/training/translate.mjs'
import {get,all,perception} from '../../../../../../wireVM-webmeet/wireVMTools/common/wires.mjs'
import {loadCandidate} from '../../../../../../wireVM-webmeet/tools/simulation/load.mjs'

const panel='nlu-demo/benchmarks/webmeet/'
const web=panel+'results/context/'
const repo='wireVM-webmeet/'
const transfer=repo+'tests/lineage/simulation/lookup41/'
const digests={}
function read(path){
  const bytes=readFileSync(path)
  digests[path]=createHash('sha256').update(bytes).digest('hex')
  return path.endsWith('.gz')?gunzipSync(bytes):bytes
}
const lines=path=>read(path).toString().trimEnd().split('\n').map(JSON.parse)
const doc=path=>JSON.parse(read(path))
const checkpoint=repo+'runs/mass38/wireVSS-mass38-relabel54-731.zip'
const {runtime}=await loadCandidate('wireVSS',checkpoint,undefined,undefined,{reusePrefix:false})
read(checkpoint)
const {type,parts,head}=runtime.host.copyGroup
const norm=v=>v.toLowerCase()

// A candidate is contiguous in the existing reader slots. The function sees
// no case, target, label list, board, language-specific vocabulary or raw message.
function candidates(syntax){
  const reading=sentences(syntax)
  const input=perception(runtime.host,reading,0)
  const base=new Set(input.filter(w=>w.type==='vm.value').map(w=>norm(get(w,'text'))))
  const extra=new Set()
  for(const sentence of reading)for(const w of sentence){
    if(w.type!==type)continue
    const words=[...all(w,parts),get(w,head)]
    for(let first=0;first<words.length;first++)for(let end=first+2;end<=words.length;end++){
      const text=norm(words.slice(first,end).join(' '))
      if(!base.has(text))extra.add(text)
    }
  }
  return {base,extra}
}
const groups={},records=[]
function inspect(panel,id,syntax,labels=[],previous){
  const {base,extra}=candidates(syntax)
  const names=[...new Set(labels.map(norm))]
  const missing=names.filter(v=>!base.has(v))
  const remains=missing.filter(v=>!extra.has(v))
  if(previous)assert.equal(!missing.length,previous.keys.every(Boolean))
  const g=groups[panel]??={n:0,existingValues:0,addedValues:0,requestsWithAdditions:0,maxAdded:0,
    withNames:0,fullBefore:0,fullAfter:0}
  g.n++
  g.existingValues+=base.size
  g.addedValues+=extra.size
  g.requestsWithAdditions+=Number(extra.size>0)
  g.maxAdded=Math.max(g.maxAdded,extra.size)
  if(names.length){
    g.withNames++
    g.fullBefore+=Number(!missing.length)
    g.fullAfter+=Number(!remains.length)
  }
  records.push({panel,id,existing:base.size,added:[...extra],missing,remains})
}
try{
  const requests=lines(panel+'cases/context/clutter/requests.jsonl')
  const reader=lines(web+'clutter/reader.jsonl')
  const values=doc(web+'mass38/strict54/wireVSS-values.json')
  assert.equal(values.cache,digests[web+'clutter/reader.jsonl'])
  for(const [i,c] of requests.entries()){
    const r=reader[i],audit=values.records[i]
    assert.equal(r.id,c.id)
    assert.equal(audit.id,c.id)
    const names=c.expected.flatMap(g=>g.op==='connect'?[g.target,g.value]:[g.target])
    inspect('short',c.id,r.syntax,names,audit)
  }
  const other=lines(transfer+'transfer.jsonl')
  const logs=lines(transfer+'wireVSS-relabel54-transfer.jsonl.gz')
  for(const [i,c] of other.entries()){
    const r=logs[i]
    assert.equal(r.id,c.id)
    const indexes=c.goals.flatMap(g=>g.action==='arrow'?[g.target,g.to]:[g.target]).filter(Number.isInteger)
    // A property or spatial description can identify a target without naming it.
    inspect('transfer',c.id,r.syntax,indexes.map(index=>c.objects[index].label))
  }
  for(const c of doc(web+'exchanges/knowledge-reader.json').readings){
    if(c.turns.length===1)inspect('knowledge',c.id,c.turns[0].syntax)
  }
}finally{await runtime.lib.close()}
console.log(groups)
writeFileSync(web+'mass38/strict54/spans55.json',JSON.stringify({digests,groups,records},null,2)+'\n',{flag:'wx'})
