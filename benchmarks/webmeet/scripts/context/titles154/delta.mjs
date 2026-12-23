// A supplemental matched accounting identity. It does not reassign any miss.
import assert from 'node:assert/strict'
import {resolve,join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {existsSync,readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {hash,sha,json} from '../order108/io.mjs'

const add=(o,k,n=1)=>{o[k]=(o[k]??0)+Number(n)}
const bin=(o,k)=>o[k]??={}
const sum=o=>Object.values(o).reduce((a,b)=>a+b,0)
const attribution=['tooFew','notAvailable','misaligned','notChosen']

export function change(b,c){
  if(!b.observed||!c.observed||!b.capacity||!c.capacity)return null
  assert.equal(b.capacity.requested,c.capacity.requested)
  const count={}
  const metrics=(k)=>c.facts[k]-b.facts[k]
  for(const k of attribution)count[k]=b.capacity[k]-c.capacity[k]
  assert.equal(sum(count),metrics('selected'))
  count.nameLostAfterChoice=-metrics('selectedLost')
  count.nameHitWithoutChoice=metrics('notSelectedHit')
  assert.equal(sum(count),metrics('hits'))
  return count
}

function corner(o,key,left,right){
  add(bin(o,key),left?(right?'both':'lost'):(right?'gained':'neither'))
}

function accumulate(t,b,c,d){
  const n=b.capacity.requested
  add(t,'turns')
  add(t,'titles',n)
  add(t,'beforeHits',b.facts.hits)
  add(t,'afterHits',c.facts.hits)
  add(t,'beforeExtra',b.facts.extra)
  add(t,'afterExtra',c.facts.extra)
  const flow=bin(t,'contributions')
  for(const [key,num] of Object.entries(d)){
    const details=bin(bin(t,'turnShifts'),key)
    add(flow,key,num)
    add(details,num>0?'helped':num<0?'hurt':'zero')
  }
  for(const key of ['hits','attempts','extra','selected','missingEdges']){
    const diff=c.facts[key]-b.facts[key]
    add(bin(t,'changes'),key,diff)
  }
  corner(t,'enoughAttempts',!b.facts.tooFew,!c.facts.tooFew)
  corner(t,'enoughLocal',b.capacity.matched===n,c.capacity.matched===n)
  corner(t,'allRaw',b.capacity.selected===n,c.capacity.selected===n)
  for(const k of ['noAttempt','allNames','exactNames','oneCreatedImmediateStop','complete','unasked'])
    if(b.facts[k]!=null&&c.facts[k]!=null)corner(t,k,b.facts[k],c.facts[k])
  const first=x=>x.events.find(t=>t.choice&&!t.retry)
  const shared=first(b)&&first(c)
  if(shared)corner(t,'firstRawRequested',first(b).choice.proposed>=0,first(c).choice.proposed>=0)
  for(let i=0;i<n;i++){
    const a=b.titles[i],z=c.titles[i]
    corner(t,'hit',a.hit,z.hit)
    corner(t,'exactChoice',!!a.picked.length,!!z.picked.length)
    if(a.hit&&!z.hit)add(bin(t,'lossByNewPath'),z.outcome)
    if(!a.hit&&z.hit)add(bin(t,'gainByOldPath'),a.outcome)
  }
}

export function aggregate(doc,rows){
  const results=doc.pairs.map(({before,after,difference})=>({before,after,difference,
    unobserved:{},noBound:0,paired:{}}))
  assert(results.length)
  for(const {assignment:a,outcomes:o} of rows)for(const t of results){
    const b=o[t.before],c=o[t.after]
    const d=change(b,c)
    if(!d){
      if(!b.observed||!c.observed)add(t.unobserved,b.disposition+' -> '+c.disposition)
      else t.noBound++
      continue
    }
    const match=b.signature&&c.signature&&b.signature===c.signature
    const sameOffers=b.titles.every((g,i)=>JSON.stringify(g.exposed)===JSON.stringify(c.titles[i].exposed))
    const view=match?(b.facts.split?'sameProjected':'sameIntact'):'unverifiedOrDifferent'
    const tags=['all','nodes/'+a.goals.length,'view/'+view,'teacher/'+a.teacher,
      'offers/'+(sameOffers?'unchanged':'changed'),'attempts/'+(b.facts.attempts===c.facts.attempts?
        'unchanged':b.facts.attempts<c.facts.attempts?'more':'fewer')]
    for(const key of tags)accumulate(bin(t.paired,key),b,c,d)
  }
  for(const t of results){
    const all=t.paired.all
    assert.equal(sum(t.unobserved)+t.noBound+(all?.turns??0),doc.population.assigned)
    for(const g of Object.values(t.paired)){
      assert.equal(sum(g.contributions),g.afterHits-g.beforeHits)
      assert.equal(g.changes.hits,(g.hit.gained??0)-(g.hit.lost??0))
      assert.equal(sum(g.gainByOldPath??{}),g.hit.gained??0)
      assert.equal(sum(g.lossByNewPath??{}),g.hit.lost??0)
      assert.equal(g.titles,sum(g.hit))
    }
    if(!t.noBound){
      const pair=doc.pairs.find(p=>p.before===t.before&&p.after===t.after)
      assert.deepEqual(all?.hit,pair.titles.all.hit)
      assert.deepEqual(all?.changes,pair.turns.all.delta)
    }
  }
  return results
}

function main(){
  const args=process.argv.slice(2),verify=args.at(-1)==='--verify'
  if(verify)args.pop()
  const [dir,out,...more]=args
  assert(dir&&out&&!more.length,'Usage: node delta.mjs TITLES OUTPUT.json [--verify]')
  assert(verify||!existsSync(out))
  const file=join(dir,'summary.json'),doc=json(file)
  assert.equal(doc.study,'titles154')
  assert.equal(doc.visibility,'development')
  const bytes=gunzipSync(readFileSync(join(dir,'rows.jsonl.gz')))
  assert.equal(sha(bytes),doc.raw.sha256)
  const rows=bytes.toString().trimEnd().split('\n').map(JSON.parse)
  assert.equal(rows.length,doc.population.assigned)
  const pairs=aggregate(doc,rows)
  const result={study:'titles154-delta',visibility:doc.visibility,code:hash(new URL(import.meta.url)),source:hash(file),pairs}
  const text=JSON.stringify(result,null,2)+'\n'
  if(verify)assert.equal(hash(out),sha(text))
  else writeFileSync(out,text,{flag:'wx'})
  console.log(JSON.stringify({out,verify,sha256:sha(text),summary:pairs.map(p=>({before:p.before,after:p.after,
    unobserved:p.unobserved,noBound:p.noBound,all:p.paired.all}))}))
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))main()
