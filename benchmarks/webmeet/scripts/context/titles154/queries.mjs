// Supplement requested after observing the first draw-find tally. The first
// explicit query per requested title is checked against its own signed rows.
// A missing lookup is never treated as an instruction to create a node.
import assert from 'node:assert/strict'
import {join,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {mkdirSync,existsSync,readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync,gzipSync} from 'node:zlib'
import {get,all,handle} from '../../../../../../wireVM-webmeet/wireVMTools/common/wires.mjs'
import {hash,json,sha} from '../order108/io.mjs'
import {readArchive} from '../endpoints150/archive.mjs'

const add=(o,k,n=1)=>{o[k]=(o[k]??0)+Number(n)}
const cell=(o,k)=>o[k]??={}
const count=(o,k,item)=>add(cell(o,k),String(item))
const atName=(c,i)=>c.type==='tool.draw-find'&&c.requested?.some(([k,j])=>k==='query'&&i===j)
const one=a=>a.length===1?a[0]:null

export function proof(event,step,name){
  const call=step.calls[event.pos-1],raw=call.args.query
  assert.equal(call.type,event.type)
  const receipt=step.receipts.find(t=>t.position===event.pos)
  if(!receipt)return {raw,linked:false}
  assert.equal(event.status,receipt.status)
  const rows=step.observations.filter(r=>receipt.rows.includes(r.id))
  const head=one(rows.filter(r=>r.type===call.type)),result=one(rows.filter(r=>r.type==='draw.outcome'))
  const matches=receipt.matches??[]
  const linked=!!(rows.length===receipt.rows.length&&head&&result&&get(head,'query')===raw&&
    get(result,'by')===head.id&&get(result,'status')===event.status&&
    matches.length===all(result,'object').length&&matches.every(id=>all(result,'object').includes(id)))
  const r=receipt.resolution
  return {raw,linked,matches,exactLiteral:raw==='literal.'+handle(name),status:event.status,
    basis:receipt.basis,decision:r?.decision,overrode:r?.overrode,
    hintSame:r?.hint?.query==null?null:r.hint.query===name,
    resolvedSame:r?.resolved?.query==null?null:r.resolved.query===name,
    hintStatus:r?.hint?.status,resolvedStatus:r?.resolved?.status}
}

function mapAt(x,target){
  const nodes=new Map()
  for(const e of x.events.slice(0,target.at)){
    if(e.rolledBack&&e.part!==target.part)continue
    for(const v of e.created??[])if(v.verified)nodes.set(v.id,v.label)
    for(const v of e.renamed??[])if(v.verified)nodes.set(v.id,v.label)
    for(const v of e.removed??[])if(v.verified)nodes.delete(v.id)
  }
  return nodes
}

export function trace(x,a,run){
  if(!x.observed)return []
  const list=[]
  for(const [i,t] of x.titles.entries()){
    const first=t.usedElsewhere.map(at=>x.events[at]).find(e=>atName(e,i))
    if(!first)continue
    const label=a.goals[i].name
    assert(!first.retry)
    const q=proof(first,run.steps[first.part],label)
    const prior=mapAt(x,first)
    const labels=q.matches?.map(id=>prior.get(id)??null)??[]
    const held=prior.size?[...prior.values()].includes(label):false
    const later=x.events.filter(e=>e.at>first.at&&!e.retry&&e.choice?.pointer===q.raw)
    list.push({...q,i,at:first.at,part:first.part,pos:first.pos,
      linkedToNode:labels.some(s=>s!==null),labels,hit:t.hit,outcome:t.outcome,
      traceComplete:!x.facts.uncertain,alreadyPresent:held,rolledBack:first.rolledBack,
      samePartCurrent:t.current?.includes(first.part)??null,
      samePartOffered:t.exposed?.includes(first.part)??null,
      createdEarlier:t.published.some(at=>at<first.at),
      laterSameAddress:later.map(e=>e.at),laterLocalSameAddress:later.some(e=>e.part===first.part),
      laterPublication:t.published.some(at=>at>first.at)})
  }
  return list
}

function tally(table,q){
  const g=cell(cell(table,q.hit?'hit':'missing'),q.status??'unknown')
  add(g,'titles')
  for(const k of ['linked','exactLiteral','samePartCurrent','samePartOffered','traceComplete',
    'alreadyPresent','linkedToNode','overrode','createdEarlier','laterLocalSameAddress','laterPublication']){
    if(q[k]==null)add(cell(g,'unobserved'),k)
    else add(g,k,q[k])
  }
  add(g,'laterSameAddress',q.laterSameAddress.length>0)
  add(g,'unalteredUnresolved',q.linked&&q.exactLiteral&&q.traceComplete&&q.samePartCurrent&&
    q.hintSame&&q.resolvedSame&&q.overrode===false&&q.status==='missing'&&
    q.hintStatus==='missing'&&q.resolvedStatus==='missing'&&!q.alreadyPresent&&q.matches.length===0)
  for(const k of ['decision','hintSame','resolvedSame','hintStatus','resolvedStatus','outcome'])count(g,k,q[k]??'unknown')
}

function main(){
  const args=process.argv.slice(2),verify=args.at(-1)==='--verify'
  if(verify)args.pop()
  const [root,title,out,...specs]=args
  assert(root&&title&&out&&specs.length,'Usage: node queries.mjs ROOT TITLES OUTPUT RUN ... [--verify]')
  assert(verify||!existsSync(out))
  const meta=join(title,'summary.json'),doc=json(meta)
  assert.equal(doc.study,'titles154')
  assert.equal(doc.visibility,'development')
  const bytes=gunzipSync(readFileSync(join(title,'rows.jsonl.gz')))
  assert.equal(sha(bytes),doc.raw.sha256)
  const lines=bytes.toString().trimEnd().split('\n')
  const tables={},seen=[],paired=[]
  const population=readArchive('sketch139',root,specs,(q,p,i,j,arms)=>{
    const {assignment:a,outcomes}=JSON.parse(lines[seen.length])
    assert.equal(a.id,q.id)
    assert.equal(a.packet,i)
    assert.equal(a.index,j)
    assert.deepEqual(a.goals.map(g=>g.name),p.nodes)
    const observations={}
    for(const {name,run} of arms){
      const rows=trace(outcomes[name],a,run)
      observations[name]=rows
      const group=cell(tables,name)
      for(const r of rows)tally(group,r)
    }
    for(const [first,from] of Object.entries(observations))for(const next of Object.keys(observations)){
      if(next===first)continue
      let table=paired.find(x=>x.before===first&&x.after===next)
      if(!table){table={before:first,after:next,status:{}};paired.push(table)}
      for(const r of from){
        if(r.hit)continue
        const other=outcomes[next].titles[r.i],status=cell(table.status,r.status??'unknown')
        add(status,'assigned')
        if(!other){add(status,'unobserved');continue}
        add(status,'observed')
        add(status,'hit',other.hit)
        add(status,'picked',!!other.picked.length)
        count(status,'after',other.outcome)
      }
    }
    seen.push(JSON.stringify({id:a.id,observations})+'\n')
  })
  assert.deepEqual(population,doc.population)
  assert.equal(seen.length,lines.length)
  for(const [name,groups] of Object.entries(tables)){
    const actual=Object.fromEntries(Object.entries(groups.missing??{}).map(([k,v])=>[k,v.titles]))
    assert.deepEqual(actual,doc.results[name].follow.missing?.firstFindStatus??{})
  }
  const raw=seen.join(''),evidence=join(out,'rows.jsonl.gz'),summary=join(out,'summary.json')
  const code=Object.fromEntries(['queries.mjs','../endpoints150/archive.mjs','../order108/io.mjs',
    '../../../../../../wireVM-webmeet/wireVMTools/common/wires.mjs'].map(k=>[k,hash(new URL(k,import.meta.url))]))
  const result={study:'titles154-queries',visibility:'development',titles:hash(meta),code,
    raw:{sha256:sha(raw),rows:seen.length},tables,paired}
  const body=JSON.stringify(result,null,2)+'\n'
  if(verify){
    assert.equal(hash(summary),sha(body))
    assert.equal(sha(gunzipSync(readFileSync(evidence))),result.raw.sha256)
  }else{
    mkdirSync(out)
    writeFileSync(summary,body,{flag:'wx'})
    writeFileSync(evidence,gzipSync(raw,{level:9}),{flag:'wx'})
  }
  console.log(JSON.stringify({out,verify,summary:sha(body),raw:result.raw,
    missing:Object.fromEntries(Object.entries(tables).map(([name,row])=>[name,row.missing?.missing]))}))
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))main()
