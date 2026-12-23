// Neither runtime input nor an alternate policy. Use the immutable receipts
// to count possible harms and losses. No candidate is rescored.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {gzipSync} from 'node:zlib'
import {base,total,json,hash,sha,load,header} from '../order108/io.mjs'
import {compare,exposure,recover} from './inspect.mjs'
const [raw,dest]=process.argv.slice(2)
assert(raw&&dest&&!existsSync(dest))
const dict=resolve(base,'../sop-llm-dataset/worlds/diagram/editor')
const files=['lookup.json','catalog.sop','palette.csv']
const filesums=Object.fromEntries(files.map(n=>[n,hash(join(dict,n))]))
const lookup=json(join(dict,files[0]))
const labels=readFileSync(join(dict,files[1]),'utf8').split('\n')
  .flatMap(line=>line.match(/category="(?:shape|scale)" name="([^"]+)"/u)?.[1]??[])
const palette=readFileSync(join(dict,files[2]),'utf8').trim().split('\n').slice(1)
  .map(line=>line.split(',')[0].split('.').at(-1))
const {source,...terms}=json(new URL('terms.json',import.meta.url))
const lexicon={...terms,properties:[...new Set([...labels,...palette,
  ...['colour','size','shape'].flatMap(k=>[...Object.keys(lookup[k]),...Object.values(lookup[k])])])]}
const report={study:'recovery125',source,filesums,lexicon,raw:{},weights:{},scripts:{},results:{}}
for(const n of ['audit.mjs','inspect.mjs','terms.json','../order108/io.mjs'])
  report.scripts[n]=hash(new URL(n,import.meta.url))
const rows=[]
for(let i=0;i<total;i++){
  const retrieve=(dir,kind)=>{
    const folder=join(raw,dir)
    report.raw[dir+'/'+i+'.'+kind]=hash(header(folder,i,kind))
    const {meta,rows}=load(folder,i,kind)
    if(kind==='actual'){
      const {weights,variant,stage}=meta.policy
      const key=stage+'/'+variant
      report.weights[key]??=weights
      assert.equal(report.weights[key],weights)
    }
    return rows
  }
  const input=retrieve('cache','input'),key=retrieve('cache','grade')
  const arms=[['blend86','before','place'],['repair112','repair','repairPlace']].map(([stage,a,b])=>({
    stage,before:retrieve('report-'+a,'score'),after:retrieve('report-'+b,'score'),actual:retrieve(b,'actual')
  }))
  for(const [j,item] of input.entries()){
    const {id}=item,{kind,operation,goal,message}=key[j]
    assert.equal(id,key[j].id)
    const source=item.whole?.sourceOrder
    const labels=item.scene.objects.filter(o=>o.kind==='node').map(o=>o.label)
    const row={id,kind,operation,arms:{}}
    for(const {stage,before,after,actual} of arms){
      for(const group of [before,after,actual])assert.equal(group[j].id,id)
      const a=before[j].whole,b=after[j].whole
      const cut=a.markers.cut
      const body=Number.isInteger(cut)?source?.slice(cut)??[]:[]
      const trace=recover(actual[j].whole,body,terms)
      const paired=kind==='edit'&&!!a.observed&&!!before[j].bare?.observed
      const expected=goal.references.map(r=>r.object)
      for(const hit of trace.found)hit.requested=kind==='edit'&&expected.includes(hit.id)
      row.arms[stage]={trace,paired,scope:compare(a,b,trace,'scope'),
        authored:compare(a,b,trace,'authored'),
        pairedFull:paired&&a.complete,pairedBody:paired&&before[j].bare.complete}
      if(paired&&!row.exposure){
        assert(message.aside)
        row.exposure=exposure(source,cut,labels,lexicon)
      }
    }
    rows.push(row)
  }
}
assert.equal(new Set(rows.map(r=>r.id)).size,2767)
const n=(seq,fn)=>seq.filter(fn).length
function counter(seq,fn){
  const result={}
  for(const x of seq)result[fn(x)]=(result[fn(x)]??0)+1
  return result
}
for(const model of Object.keys(rows[0].arms)){
  const out=report.results[model]={}
  const paired=rows.filter(r=>r.arms[model].paired)
  const eligible=paired.filter(r=>r.exposure.available)
  const exposed=eligible.filter(r=>r.exposure.dropIntro)
  out.vocabulary={paired:paired.length,aligned:eligible.length,
    droppedIntro:exposed.length,droppedRequest:n(eligible,r=>r.exposure.dropRequest),
    keepAll:n(eligible,r=>r.exposure.keepAll),unmarked:n(eligible,r=>r.exposure.unmarked),
    sopOnlyIntro:n(eligible,r=>r.exposure.onlyIntro),sopRequestPart:n(eligible,r=>r.exposure.fragmentLoss),
    requestLostByOperation:counter(eligible.filter(r=>r.exposure.dropRequest),r=>r.operation),
    original:n(paired,r=>r.arms[model].pairedFull),body:n(paired,r=>r.arms[model].pairedBody),
    bodyOnlyWins:n(exposed,r=>!r.arms[model].pairedFull&&r.arms[model].pairedBody),
    bodyOnlyLosses:n(exposed,r=>r.arms[model].pairedFull&&!r.arms[model].pairedBody)}
  for(const kind of ['edit','remark']){
    const seq=rows.filter(r=>r.kind===kind).map(r=>r.arms[model])
    const hits=seq.flatMap(r=>r.trace.found)
    const observed=seq.filter(r=>r.scope.paired)
    const acc=out[kind]={assigned:seq.length,paired:observed.length,recoveries:hits.length,
      requested:n(hits,h=>h.requested),laterChanges:counter(seq.flatMap(x=>x.trace.checks),r=>r.type)}
    for(const view of ['scope','authored']){
      const groups=acc[view]={}
      for(const k of ['recovered','won','lost','newUnasked','removedUnasked','newDamage']){
        const subset=observed.map(r=>r[view]).filter(x=>x[k])
        groups[k]={n:subset.length,...Object.fromEntries(['flagged','onlyChange','missingCue','unsupported']
          .map(a=>[a,n(subset,v=>v[a])]))}
      }
    }
  }
}
const bytes=Buffer.from(rows.map(r=>JSON.stringify(r)+'\n').join(''))
report.rows=rows.length
report.receipts=sha(bytes)
mkdirSync(dest,{recursive:true})
writeFileSync(join(dest,'rows.jsonl.gz'),gzipSync(bytes),{flag:'wx'})
writeFileSync(join(dest,'summary.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'})
for(const [k,v] of Object.entries(report.results))
  console.log(k,v.vocabulary,v.edit.scope.won,v.edit.scope.newUnasked,v.remark.scope.newUnasked)
