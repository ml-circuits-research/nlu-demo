// Counting units are explicit. Strata overlap and never enter a composite score.
import assert from 'node:assert/strict'

const add=(row,k,n=1)=>{row[k]=(row[k]??0)+Number(n)}
const bucket=(row,k)=>row[k]??={}
const tally=(row,v)=>{for(const [k,n] of Object.entries(v))if(n!=null)add(row,k,n)}
const transition=(row,k,a,b)=>add(bucket(row,k),a+' -> '+b)
const name=k=>String(k??'unknown')

function turnGroups(a){
  return ['all','size/'+a.size,'setup/'+a.setup,'setup/'+a.setup+'/'+a.size,'kind/'+a.kind,
    'graphNames/'+a.graphNames,'textNames/'+a.textNames,'teacher/'+a.teacher,
    'sharedAndMention/'+a.graphNames+'/'+a.textNames,
    'initialBoard/'+(a.initialObjects===0?'blank':'populated')]
}

function edgeGroups(a,g){
  return ['all','initial/'+g.initial,'setup/'+a.setup,'size/'+a.size,'graph/'+g.share,
    'mention/'+g.repeat,'sharedAndMention/'+g.share+'/'+g.repeat,
    'initialGraph/'+g.initial+'/'+g.share,'initialMention/'+g.initial+'/'+g.repeat,
    'initialCross/'+g.initial+'/'+g.share+'/'+g.repeat,
    'turnGraph/'+a.graphNames,'turnMention/'+a.textNames,'turnGraphAndMention/'+a.graphNames+'/'+a.textNames,
    'nameOrder/'+g.first,'teacher/'+a.teacher,'reciprocal/'+g.reciprocal,
    'initialBoard/'+(a.initialObjects===0?'blank':'populated'),'setup/'+a.setup+'/'+a.size,
    'sizeGraph/'+a.size+'/'+g.share,'sizeMention/'+a.size+'/'+g.repeat]
}

function countTurn(t,x){
  add(t,'assigned')
  add(t,'observed',x.observed)
  add(t,'invoked',x.invoked)
  add(bucket(t,'status'),x.status)
  if(!x.observed)return
  tally(bucket(t,'counts'),x.tally)
  for(const k of ['initial','committed','final'])tally(bucket(t,k),x[k])
  const first=x.arrows.find(e=>!e.retry)
  add(bucket(t,'firstArrow'),first?.direction??(x.available?'none':'unknown'))
  add(bucket(t,'firstOperation'),x.first.operation??(x.available?'noCall':'unknown'))
  add(bucket(t,'firstLookup'),x.first.lookup?.raw.role??'none')
  add(bucket(t,'firstIntervention'),x.first.correction?.type??'none')
  add(bucket(t,'firstRetained'),x.effects[0]?.direction??'none')
  add(t,'anySelf',x.tally.self>0)
  add(t,'anyRefused',x.tally.refusedArrows>0)
  add(t,'noAttempt',!x.initial.unlinked&&!first)
  add(t,'ambiguousProposals',x.initial.ambiguous>0)
  add(t,'ambiguousFinal',x.final.ambiguous>0)
  add(t,'moreThanOneGoal',x.edges.length>1)
  add(t,'someHits',x.tally.arrowHits>0)
  for(const e of x.arrows)if(!e.retry){
    add(bucket(t,'proposalStatus'),name(e.status))
    add(bucket(t,'proposalClass'),name(e.direction))
    if(e.issue)add(bucket(t,'refusalClass'),name(e.direction))
    transition(t,'proposalView',name(e.direction),e.rolledBack?'rolledBack':e.viewDirection??'unconfirmed')
  }
}

function countGoal(t,g,e){
  add(t,'assigned')
  add(t,'observed',!!e)
  if(!e){add(t,'unknown');return}
  add(t,'hit',e.hit)
  add(t,'duplicateFinalLabel',e.duplicated)
  add(t,'missingSource',e.missing.includes(g.names[0]))
  add(t,'missingDestination',e.missing.includes(g.names[1]))
  add(t,'missingAny',!!e.missing.length)
  add(t,'missingBoth',e.missing.length===2)
  add(t,'missWithBoth',!e.hit&&e.present===2)
  add(t,'rawReverseOnly',!e.hit&&e.reverse)
  add(t,'oppositeRequested',!e.hit&&e.reverse&&g.reciprocal)
  add(t,'direct',e.direct>0)
  add(t,'opposite',e.opposite>0)
  add(t,'exactRefusals',e.exactRefusals)
  add(t,'refusedPossible',e.refusedPossible)
  add(t,'refusedCertain',e.refusedCertain)
  add(t,'assignedIntervention',e.assignedIntervention)
  add(t,'selfOverlaps',e.selfOverlap>0)
  add(t,'rawGainedOnBoard',!e.direct&&e.hit)
  add(t,'rawLostOnBoard',e.direct>0&&!e.hit)
  add(t,'rawCorrectThenMissing',e.direct>0&&!e.hit&&e.present<2)
  add(bucket(t,'firstVersusGoal'),e.first)
  for(const k of ['proposed','retained','delivered']){
    const item=e[k]
    add(bucket(t,k),item.kind)
    if(item.options.length>1)add(t,k+'Ties')
    if(item.kind==='oneWrong')add(bucket(t,k+'WrongSide'),item.sides.length===1?item.sides[0]:'ambiguous')
  }
  add(bucket(t,'final'),e.finalClass)
  add(bucket(t,'present'),String(e.present))
  transition(t,'proposalToFinal',e.proposed.kind,e.finalClass)
  transition(t,'proposalToRetained',e.proposed.kind,e.retained.kind)
  transition(t,'initialToFinalNames',g.initial,e.present)
}

export function record(table,a,x){
  table.turns??={}
  table.goals??={}
  for(const k of turnGroups(a))countTurn(bucket(table.turns,k),x)
  for(const [i,g] of a.goals.entries()){
    const e=x.edges[i],tags=edgeGroups(a,g)
    if(e){
      tags.push('present/'+e.present,'available/'+(e.present===2?'both':'missing'),
        'initialPresent/'+g.initial+'/'+e.present,'availableGraph/'+(e.present===2?'both':'missing')+'/'+g.share,
        'availableMention/'+(e.present===2?'both':'missing')+'/'+g.repeat)
    }
    for(const k of tags)countGoal(bucket(table.goals,k),g,e)
  }
}

function compare(row,k,x,y){
  add(bucket(row,k),x?(y?'both':'lost'):(y?'gained':'neither'))
}

function paired(t,b,c){
  add(t,'assigned')
  add(t,'paired',!!b&&!!c)
  if(!b||!c){
    add(t,!b&&!c?'neitherObserved':b?'beforeOnly':'afterOnly')
    return false
  }
  return true
}

export function compareRuns(table,a,b,c){
  table.turns??={}
  table.goals??={}
  for(const key of turnGroups(a)){
    const r=bucket(table.turns,key)
    if(!paired(r,b.observed,c.observed))continue
    for(const name of ['allArrows','partialHits','knownDamage','lost','unasked','blocked','completeSemantic',
        'completeStrict','question','partial','unchanged','firstRequested','firstEffectRequested'])
      if(b.tally[name]!=null&&c.tally[name]!=null)compare(r,name,b.tally[name],c.tally[name])
    compare(r,'attemptedSelf',b.tally.self>0,c.tally.self>0)
    compare(r,'refusedArrow',b.tally.refusedArrows>0,c.tally.refusedArrows>0)
    const delta=c.tally.arrowHits-b.tally.arrowHits
    add(r,'edgeDelta',delta)
    add(r,delta>0?'moreCorrect':delta<0?'fewerCorrect':'sameCorrect')
  }
  for(const [i,g] of a.goals.entries()){
    const x=b.edges[i],y=c.edges[i],tags=edgeGroups(a,g)
    if(x&&y){
      const names=(x.present===2?'present':'missing')+'-'+(y.present===2?'present':'missing')
      tags.push('bothBoardAvailability/'+names,'bothBoardsGraph/'+names+'/'+g.share,
        'bothBoardsMention/'+names+'/'+g.repeat)
    }
    for(const k of tags){
      const r=bucket(table.goals,k)
      if(!paired(r,x,y))continue
      compare(r,'correct',x.hit,y.hit)
      compare(r,'bothPresent',x.present===2,y.present===2)
      compare(r,'direct',x.direct>0,y.direct>0)
      compare(r,'confirmed',x.retained.kind==='correct',y.retained.kind==='correct')
      compare(r,'refusedCertain',x.refusedCertain,y.refusedCertain)
      for(const name of ['self','oneWrong','reversed','noAttempt','ambiguous']){
        compare(r,'proposal/'+name,x.proposed.kind===name,y.proposed.kind===name)
        compare(r,'final/'+name,x.delivered.kind===name,y.delivered.kind===name)
      }
      transition(r,'proposals',x.proposed.kind,y.proposed.kind)
      transition(r,'outcomes',x.finalClass,y.finalClass)
      transition(r,'available',x.present,y.present)
    }
  }
}

const total=v=>Object.values(v).reduce((a,b)=>a+b,0)
export function check(table,population){
  const {turns,goals}=table
  const t=turns.all,e=goals.all
  assert.equal(t.assigned,population.assigned)
  assert.equal(e.assigned,population.arrows)
  assert.equal(t.counts.arrowHits,e.hit)
  assert.equal(t.counts.reverse,e.rawReverseOnly)
  assert.equal(t.counts.missingEndpoint,e.missingAny)
  assert.equal(t.counts.missedWithBothPresent,e.missWithBoth)
  assert.equal(t.initial.correct,e.direct)
  assert.equal(t.final.correct,e.hit)
  for(const row of Object.values(goals)){
    assert.equal(row.assigned,row.observed+(row.unknown??0))
    for(const phase of ['proposed','retained','delivered','final'])
      assert.equal(total(row[phase]??{}),row.observed)
    if(row.observed){
      assert.equal(row.hit,row.delivered.correct??0)
      assert.equal(row.observed,row.hit+row.missingAny+row.missWithBoth)
    }
  }
  for(const k of ['graph','mention','sharedAndMention','initial','size','initialCross','turnGraph','turnMention']){
    const groups=Object.entries(goals).filter(([name])=>name.startsWith(k+'/'))
    assert.equal(groups.reduce((n,[,x])=>n+x.assigned,0),population.arrows)
  }
}
