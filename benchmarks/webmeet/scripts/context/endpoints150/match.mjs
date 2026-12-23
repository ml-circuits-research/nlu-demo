// Retrospective allocation only. Each supplied edge can explain one target at most.
import assert from 'node:assert/strict'

const priorities=['correct','reversed','oneWrong','self','wrongRole','bothWrong']
const live=e=>e?.origin==='initial'||e?.origin==='new'||e?.origin==='renamed'

export function evidence(edge){
  const [a,b]=edge.ends
  const self=edge.ids[0]!=null&&edge.ids[0]===edge.ids[1]
  const identified=live(a)&&live(b)&&(self||a.label!==b.label)
  return {ids:edge.ids,labels:[a.label??null,b.label??null],self,identified}
}

export function relation([from,to],entry,single=false){
  const [a,b]=entry.labels
  if(entry.self){
    if(single||entry.identified&&(a===from||a===to))return 'self'
    return null
  }
  if(!entry.identified)return null
  if(a===from&&b===to)return 'correct'
  if(a===to&&b===from)return 'reversed'
  if(a===from||b===to)return 'oneWrong'
  if(a===to||b===from)return 'wrongRole'
  return single?'bothWrong':null
}

function compare(a,b){
  for(let i=0;i<a.length;i++)if(a[i]!==b[i])return a[i]-b[i]
  return 0
}

// The entries merged on equal optima are marginal possibilities per goal.
// An arbitrary combination of marginals need not be jointly feasible.
function better(old,next){
  if(!old)return next
  const cmp=compare(old.score,next.score)
  if(cmp)return cmp>0?old:next
  return {score:old.score,choices:old.choices.map((xs,i)=>new Set([...xs,...next.choices[i]]))}
}

export function allocate(goals,offers,{unlinked=0,proposal=false}={}){
  assert(new Set(goals.map(g=>JSON.stringify(g))).size===goals.length)
  assert(goals.every(g=>g.length===2&&g[0]!==g[1]))
  const columns=offers.map(e=>{
    const kinds=goals.map(g=>relation(g,e,goals.length===1))
    // Reserve all exact hits, including an extra copy, for their own pair.
    if(kinds.includes('correct'))return kinds.map(k=>k==='correct'?k:null)
    return kinds
  })
  const bits=goals.map((_,i)=>1n<<BigInt(i))
  const initial={score:priorities.map(()=>0),choices:goals.map(()=>new Set([-1]))}
  let states=new Map([[0n,initial]])
  for(const [j,column] of columns.entries()){
    const next=new Map(states)
    for(const [mask,old] of states)for(const [i,kind] of column.entries()){
      if(!kind||mask&bits[i])continue
      const score=old.score.slice(),choices=old.choices.slice()
      score[priorities.indexOf(kind)]++
      choices[i]=new Set([j])
      const id=mask|bits[i]
      next.set(id,better(next.get(id),{score,choices}))
    }
    states=next
  }
  const best=[...states.values()].reduce(better)
  const counts=Object.fromEntries(priorities.map((name,i)=>[name,best.score[i]]))
  const assigned=best.score.reduce((a,b)=>a+b,0)
  const uncertain=offers.filter(o=>!o.identified&&!o.self).length+unlinked
  const stray=columns.filter((column,i)=>!column.some(Boolean)&&
    (offers[i].identified||offers[i].self)).length
  const miss=uncertain?'unresolved':proposal&&!offers.length?'noAttempt':
    stray?'unattributed':proposal?'noAssigned':'absent'
  const items=best.choices.map((choices,i)=>{
    const options=[...choices].sort((a,b)=>a-b)
    const classes=[...new Set(options.map(j=>j===-1?miss:columns[j][i]))]
    const kind=classes.length===1?classes[0]:'ambiguous'
    const sides=kind==='oneWrong'?[...new Set(options.map(j=>
      offers[j].labels[0]===goals[i][0]?'destination':'source'))]:[]
    return {kind,options,classes,sides}
  })
  const used=new Set(items.flatMap(x=>x.options).filter(j=>j>=0))
  const unused=offers.flatMap((_,j)=>used.has(j)?[]:[j])
  assert.equal(items.filter(x=>x.kind==='correct').length,counts.correct)
  return {items,counts:{...counts,assigned,unassigned:goals.length-assigned,
    surplus:offers.length-assigned,stray,unidentified:uncertain-unlinked,unlinked,
    ties:items.filter(x=>x.options.length>1).length,ambiguous:items.filter(x=>x.kind==='ambiguous').length},
    unused}
}
