// Keep every networks115 grade. Add paired comparisons over all assignments
// and separate reverse evidence from an explicitly requested reciprocal edge.
import assert from 'node:assert/strict'
import {grade} from '../networks115/measure.mjs'
import {keys,count,pair} from '../networks115/aggregate.mjs'

export async function measure(input,goal,board,result){
  const x=await grade(input,goal,board,result)
  if(!x.observed)return x
  const missingNodes=goal.nodes.length-x.nodeHits
  const missingArrows=goal.arrows.length-x.arrowHits
  const missingStyles=goal.styles.length-x.styleHits
  const unrequestedReverse=x.detail.absent.filter(m=>{
    const [from,to]=goal.arrows[m.index]
    return m.reverse&&!goal.arrows.some(([a,b])=>a===to&&b===from)
  }).length
  assert.equal(missingArrows,x.missingEndpoint+x.missedWithBothPresent)
  assert(unrequestedReverse<=x.reverse)
  return {...x,missingNodes,missingArrows,missingStyles,unrequestedReverse,
    unsafeAfterRefusal:x.unasked&&!x.blocked}
}

export function groups(goal,writer){
  const {phase,first,shared,spec,family}=goal
  const cfg=['voice','aside','suffix','receiver','lower'].map(k=>k+'/'+spec[k])
  return [...keys(goal,writer),'phase/'+phase,'first/'+first,'names/'+goal.teacher.names,
    'sharedName/'+(!shared.total?'none':!goal.text||first==='absent'?'unavailable':
      shared.single?'single':'repeatedOrUncertain'),'family/'+family,...cfg]
}

function record(rows,key,p,x){
  count(rows,key,p,x)
  const row=rows[key]
  for(const k of ['missingNodes','missingArrows','missingStyles','unrequestedReverse','unsafeAfterRefusal'])
    row[k]=(row[k]??0)+Number(x[k]??0)
}

export function comparePair(report,key,p,old,current){
  const {before,after,paired}=report
  record(before,key,p,old)
  record(after,key,p,current)
  pair(paired,key,old,current)
  // The inherited pair() is observed-only. On the assignment denominator
  // a missing run cannot earn a success on either side.
  const row=paired[key]
  for(const metric of ['completeStrict','exactBoard','strict','semantic','completeSemantic']){
    const balance=(row.allAssigned??={})[metric]??={both:0,beforeOnly:0,afterOnly:0,neither:0}
    const outcome=old[metric]?(current[metric]?'both':'beforeOnly'):(current[metric]?'afterOnly':'neither')
    balance[outcome]++
    assert.equal(balance.both+balance.beforeOnly,before[key][metric])
    assert.equal(balance.both+balance.afterOnly,after[key][metric])
  }
}
