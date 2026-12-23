// Supplemental post-hoc counts on the frozen observations. These do not
// affect the first loss assignment, eligibility masks, scores or bound.
const add=(o,k,n=1)=>{o[k]=(o[k]??0)+Number(n)}
const get=(o,k)=>o[k]??={}
const put=(o,k,v)=>add(get(o,k),String(v))

export function follow(group,a,x){
  if(!x.observed)return
  const first=x.events.find(e=>e.choice&&!e.retry)
  if(first){
    const h=get(group,'first')
    const available=x.parts[first.part].offered
    const selection=first.choice.proposed>=0?'requested':first.choice.raw==null?'unknown':'other'
    const condition=!available?'unverified':available.length?'offered':'noOffer'
    put(h,'selection',selection)
    put(h,'byOpportunity',condition+'/'+selection)
    put(h,'afterEarlierCall',(first.at===0?'firstCall':'laterCall')+'/'+selection)
    if(selection==='other'){
      const ways=new Set(first.choice.overlaps.flatMap(([,keys])=>keys))
      for(const key of ['shorter','longer','crossing'])add(h,key,ways.has(key))
      add(h,'disjoint',ways.size===0&&!!first.choice.coords?.length)
      add(h,'correctedToRequested',x.titles.some(t=>t.corrected.includes(first.at)))
    }
  }
  const attempts=x.events.filter(e=>e.choice&&!e.retry)
  const scope=get(group,'samePart')
  for(const part of x.parts){
    if(!part.offered)continue
    const n=part.attempts.length
    put(scope,'slots',(part.offered.length?'hasOffer':'noOffer')+'/'+(n?'hasCall':'noCall'))
    if(n&&part.offered.length===0)add(scope,'attemptsWithoutAnyRequestedName',n)
    if(!n&&part.offered.length){
      const local=x.events.filter(e=>e.part===part.part&&!e.retry)
      put(scope,'firstOperationWithoutSlot',local[0]?.type??'noCall')
      put(scope,'endWithoutSlot',part.end)
    }
  }
  if(attempts.length===1){
    const single=get(group,'oneAttempt')
    const step=x.parts[first.part]
    put(single,'next',x.events.find(e=>e.part===first.part&&e.at>first.at)?.type??step.end)
    put(single,'lastEnd',x.parts.at(-1).end)
  }
  for(const [i,t] of x.titles.entries()){
    if(t.hit)continue
    const h=get(group,'missing')
    const firstFind=t.usedElsewhere.map(index=>x.events[index]).find(e=>e.type==='tool.draw-find'&&
      e.requested?.some(([k,q])=>k==='query'&&q===i))
    if(!firstFind)continue
    add(h,'find',1)
    put(h,'when',t.outcome)
    put(h,'firstFindStatus',firstFind.status)
    const before=t.published.filter(d=>d<firstFind.at)
    const seenHere=before.some(d=>!x.events[d].rolledBack||x.events[d].part===firstFind.part)
    add(h,'findBeforeAnyConfirmedName',!seenHere)
    add(h,'findBeforeAnyExactHint',!t.picked.some(d=>d<firstFind.at))
    add(h,'findBeforeAnyCreate',!attempts.some(d=>d.at<firstFind.at))
    add(h,'findAsOpening',firstFind.at===0)
    add(h,'findInPartWithCreate',x.parts[firstFind.part].attempts.length>0)
  }
}
