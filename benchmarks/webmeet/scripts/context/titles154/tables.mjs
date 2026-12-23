import assert from 'node:assert/strict'

const bin=(o,k)=>o[k]??={}
const add=(o,k,n=1)=>{o[k]=(o[k]??0)+Number(n)}
const count=(o,fields)=>{for(const [k,n] of Object.entries(fields))if(n!=null)add(o,k,n)}
const sum=arr=>arr.reduce((n,x)=>n+x,0)
const move=(o,k,l,r)=>add(bin(o,k),l+' -> '+r)
const groups=a=>['all','nodes/'+a.goals.length,'teacher/'+a.teacher,'graph/'+a.graph,'phase/'+a.phase]
const slices=(a,g)=>[...groups(a),'ordinal/'+(g.i+1),'degree/'+g.degree,'mention/'+g.mention,
  'width/'+g.width,'sizeAndPosition/'+a.goals.length+'/'+(g.i+1),'sizeAndMention/'+a.goals.length+'/'+g.mention]
const byDisposition=x=>x.observed?x.titles.map(g=>g.hit):[]

function inspectCalls(o,x){
  const already=new Set()
  for(const c of x.events){
    if(!c.choice){
      if(c.created)add(bin(o,'otherPublisher'),c.type,c.created.length)
      continue
    }
    if(c.retry){
      add(o,'retries')
      continue
    }
    const {raw,proposed,overlaps}=c.choice
    const exact=proposed!==-1
    const title=c.created?.find(t=>t.verified)
    const goal=title?x.titles.findIndex(t=>t.published.includes(c.at)):-1
    const retained=!!title&&!c.rolledBack
    const repeated=raw!=null&&already.has(raw)
    if(raw!=null)already.add(raw)
    const which=raw==null?'unknown':exact?'requested':'other'
    const result=c.issue?'refused':!title?'unconfirmed':c.rolledBack?'rollback':goal<0?'foreign':
      goal===proposed?'asSelected':'differentRequested'
    move(o,'destination',which,result)
    const geometry=new Set(overlaps.flatMap(([,keys])=>keys))
    const useful=[...new Set(overlaps.flatMap(([i,keys])=>x.titles[i].hit?[]:keys))]
    count(o,{attempts:1,requested:exact,unknown:raw==null,other:raw!=null&&!exact,
      chosenAgain:repeated,requestedAgain:repeated&&exact,alreadyOnBoard:c.choice.repeated,
      changedByTool:retained&&raw!=null&&raw!==title.label,
      gainedByTool:retained&&raw!=null&&!exact&&goal>=0,lostByTool:retained&&exact&&goal!==proposed,
      retained,refused:c.issue,rolledBack:!!title&&c.rolledBack,
      foreignShorter:geometry.has('shorter'),foreignLonger:geometry.has('longer'),
      foreignCrossing:geometry.has('crossing'),
      foreignDisjoint:!exact&&raw!=null&&!!c.choice.coords?.length&&!geometry.size,
      shorterThanMissing:useful.includes('shorter'),longerThanMissing:useful.includes('longer'),
      crossingMissing:useful.includes('crossing')})
    add(bin(o,'status'),c.status)
    add(bin(o,'decision'),c.choice.disclosure??'unrecorded')
  }
  for(const c of x.missing)add(bin(o,'incomplete'),c.type)
}

function turn(o,x){
  add(o,'assigned')
  add(o,'observed',x.observed)
  add(o,'invoked',x.invoked)
  add(bin(o,'status'),x.disposition)
  if(!x.observed)return
  count(bin(o,'facts'),x.facts)
  if(x.capacity){
    count(bin(o,'capacity'),x.capacity)
    add(o,'bounded')
  }else add(o,'boundUnknown')
  inspectCalls(bin(o,'calls'),x)
  add(bin(o,'attempts'),String(x.facts.attempts))
  add(bin(o,'firstOperation'),x.events[0]?.type??'noCall')
  add(bin(o,'lastEnd'),x.parts.at(-1).end)
  for(const s of x.parts){
    const local=bin(o,'parts')
    add(local,'count')
    add(bin(local,'end'),s.end)
    count(local,{stoppedAfterOne:s.stoppedAfterOne,stoppedAfterOneCreated:s.stoppedAfterOneCreated,
      stoppedWithKnownGap:s.end==='stop'&&!!s.remainingAtStop?.length,
      oneCreatedWithGap:s.stoppedAfterOneCreated&&!!s.remainingAtStop?.length})
  }
  const bounds=x.capacity
  const first=x.events.find(t=>t.choice&&!t.retry)
  if(first){
    const selected=first.choice.proposed
    const position=selected<0?'other':String(selected+1)
    add(bin(o,'firstChosenOrdinal'),position)
    if(x.facts.oneCreatedImmediateStop)add(bin(o,'oneCreatedStopOrdinal'),position)
  }
  if(bounds&&bounds.matched===bounds.requested){
    add(o,'enoughLocalCalls')
    add(o,'enoughButNotAllPicked',bounds.selected<bounds.requested)
  }
  for(const [,reason] of x.uncertain)add(bin(o,'uncertainties'),reason)
  if(x.projection)add(bin(o,'unresolvedProjection'),x.projection)
}

function observeGoal(row,g,e,t){
  add(row,'assigned')
  if(!e){add(row,'unobserved');return}
  const result=e.hit?'hitPath':'missPath'
  add(bin(row,result),e.outcome)
  count(row,{observed:1,hits:e.hit,missing:!e.hit,spellings:g.times?.length??0,
    whole:e.whole,wholeLiteral:e.wholeLiteral,projectionKnown:e.exposed!==null,
    offered:!!e.exposed?.length,currentLiteral:!!e.current?.length,slotAccessible:!!e.active?.length,
    offeredOnlyPublic:e.exposed?.length>0&&!e.current.length,
    wholeOnly:e.wholeLiteral===true&&e.current?.length===0,
    projectedOnly:e.wholeLiteral===false&&!!e.current?.length,
    exactHint:e.picked.length>0,repeatedHint:e.picked.length>1,
    directApproval:e.direct.length>0,changedAway:e.changedAway.length>0,
    correctedToTitle:e.corrected.length>0,rawRejection:e.rejected.length>0,
    exactButLost:e.picked.length>0&&!e.hit,hitWithoutExact:!e.picked.length&&e.hit,
    onEarlyStop:e.onEarlyStop,missingAfterEarlyStop:e.onEarlyStop&&!e.hit,
    namedInOtherRole:e.usedElsewhere.length>0,neverSelectedUsedElsewhere:!e.picked.length&&!!e.usedElsewhere.length,
    incidentToMissing:!e.hit?g.degree:0})
  if(!e.hit){
    const uses=bin(row,'otherUsesWhenMissing')
    const roles=new Set(e.usedElsewhere.flatMap(at=>
      t.events[at].requested.filter(([,i])=>i===g.i).map(([key])=>t.events[at].type+'.'+key)))
    for(const k of roles)add(uses,k)
    const failed=t.parts.filter(s=>e.exposed?.includes(s.part))
    const terminal=failed.length?failed.every(s=>s.end==='stop')?'allStop':
      failed.some(s=>s.end==='interrupted')?'someInterrupted':'other':'none'
    move(row,'terminalByLoss',e.outcome,terminal)
  }
}

export function record(table,a,x){
  const turnTags=groups(a)
  if(x.observed)turnTags.push(x.parts.length===1?'view/intact':'view/projected')
  for(const k of turnTags)turn(bin(bin(table,'turns'),k),x)
  for(const [i,g] of a.goals.entries()){
    const tags=slices(a,g)
    if(x.observed)tags.push(x.parts.length===1?'view/intact':'view/projected')
    for(const k of tags)observeGoal(bin(bin(table,'titles'),k),g,x.titles[i],x)
  }
}

function pair(o,k,x,y){
  add(bin(o,k),x?(y?'both':'lost'):(y?'gained':'neither'))
}

export function paired(table,a,b,c){
  const previous=byDisposition(b),current=byDisposition(c)
  for(const k of groups(a)){
    const o=bin(bin(table,'turns'),k)
    add(o,'assigned')
    if(!b.observed||!c.observed){add(o,'unpaired');continue}
    add(o,'observed')
    for(const field of ['allNames','exactNames','oneAttempt','tooFew','noAttempt','complete','unasked'])
      if(b.facts[field]!=null&&c.facts[field]!=null)pair(o,field,b.facts[field],c.facts[field])
    for(const field of ['hits','extra','missingEdges','attempts','selected'])add(bin(o,'delta'),field,c.facts[field]-b.facts[field])
  }
  for(const [i,g] of a.goals.entries())for(const k of slices(a,g)){
    const o=bin(bin(table,'titles'),k)
    add(o,'assigned')
    if(!b.observed||!c.observed){add(o,'unpaired');continue}
    add(o,'observed')
    const u=b.titles[i],v=c.titles[i]
    pair(o,'hit',previous[i],current[i])
    pair(o,'exactHint',u.picked.length>0,v.picked.length>0)
    if(u.exposed&&v.exposed){
      pair(o,'offered',u.exposed.length>0,v.exposed.length>0)
      pair(o,'whenAttempted',u.active.length>0,v.active.length>0)
    }
    move(o,'trajectory',u.outcome,v.outcome)
  }
}

export function check(table,population){
  const g=table.titles.all,t=table.turns.all
  assert.equal(t.assigned,population.assigned)
  assert.equal(g.assigned,9007)
  assert.equal(t.facts.requested,g.observed)
  assert.equal(t.facts.hits,g.hits)
  assert.equal(t.facts.selected,g.exactHint)
  assert.equal(t.facts.missing,g.missing)
  assert.equal(t.calls.attempts,t.facts.attempts)
  assert.equal(t.calls.chosenAgain,t.facts.repeatedHint)
  assert.equal(t.facts.missingEdges+t.facts.bothEndsAbsent,g.incidentToMissing)
  for(const row of Object.values(table.titles)){
    assert.equal(row.assigned,(row.observed??0)+(row.unobserved??0))
    assert.equal(row.observed??0,(row.hits??0)+(row.missing??0))
    assert.equal(sum(Object.values(row.hitPath??{})),row.hits??0)
    assert.equal(sum(Object.values(row.missPath??{})),row.missing??0)
  }
  for(const row of Object.values(table.turns)){
    const b=row.capacity
    if(b)assert.equal(b.requested,b.tooFew+b.notAvailable+b.misaligned+b.notChosen+b.selected)
  }
}
