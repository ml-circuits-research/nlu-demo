// Pure offline comparisons. Only object addresses move in the positive controls.
import assert from 'node:assert/strict'
import {isDeepStrictEqual as same} from 'node:util'

export const irrelevant=['rename','colour','order','extra']
export const positive=['boardSwap','requestSwap']
const stages=['original',...irrelevant,...positive]
export const key=(id,arm)=>id+'/'+arm

export function permute(calls,pair){
  assert.equal(pair.length,2)
  const [a,b]=pair
  const swap=v=>v===a?b:v===b?a:v
  return calls.map(({type,args})=>({type,args:Object.fromEntries(Object.entries(args).map(([k,v])=>[k,swap(v)]))}))
}

function signature(row){
  return {calls:row.calls,votes:row.votes}
}
function divergence(reference,variant){
  for(let i=0;i<Math.max(reference.votes.length,variant.votes.length);i++){
    const a=reference.votes[i],b=variant.votes[i]
    if(!a||!b)return 'decision count'
    if(a.type!==b.type)return a.type===null||b.type===null?'stop':'operation'
    if(!same(a.missing,b.missing))return 'missing argument'
    if(!same(reference.calls[i],variant.calls[i])){
      if(!reference.calls[i]||!variant.calls[i])return 'incomplete'
      const k=Object.keys(reference.calls[i].args).find(k=>reference.calls[i].args[k]!==variant.calls[i].args[k])
      return 'argument '+k
    }
  }
  return 'same'
}

function effects(delta){
  const sorted=items=>items.slice().sort((a,b)=>a.id.localeCompare(b.id))
  return {...delta,updated:sorted(delta.updated),added:sorted(delta.added),removed:sorted(delta.removed)}
}

export function contrast(base,change){
  const sameProgram=same(signature(base),signature(change))
  const reason=divergence(base,change)
  assert.equal(reason==='same',sameProgram)
  const row={id:base.id,group:base.group,arm:change.arm,original:base.pass,variant:change.pass,
    both:base.pass&&change.pass,lost:base.pass&&!change.pass,gained:!base.pass&&change.pass,
    neither:!base.pass&&!change.pass,sameProgram,reason,sameCalls:same(base.calls,change.calls),
    equalEncoding:base.initial===change.initial,
    rejected:!!change.error,bothAccepted:!base.error&&!change.error,
    changedFromCorrect:base.pass&&!sameProgram,
    changedAndAccepted:!base.error&&!change.error&&!sameProgram,
    stableButWrong:!base.pass&&!change.pass&&sameProgram}
  if(irrelevant.includes(change.arm)){
    row.sameResult=same(effects(base.delta),effects(change.delta))&&
      !!base.error===!!change.error&&base.profileChanged===change.profileChanged&&
      base.memoryChanged===change.memoryChanged&&base.pending===change.pending
  }else{
    assert(positive.includes(change.arm))
    const mapped=permute(base.calls,change.swap)
    row.addressed=!same(mapped,base.calls)
    row.followedSwap=row.addressed&&row.bothAccepted&&same({...signature(base),calls:mapped},signature(change))
    row.followedFromCorrect=base.pass&&row.followedSwap
    row.unchangedFromCorrect=base.pass&&sameProgram
  }
  return row
}

function histogram(values){
  const grouped=Map.groupBy(values,v=>v)
  return Object.fromEntries([...grouped].map(([k,items])=>[k,items.length]))
}
function totals(rows){
  const item={n:rows.length}
  for(const k of Object.keys(rows[0]))if(typeof rows[0][k]==='boolean')item[k]=rows.filter(r=>r[k]).length
  item.changed=item.n-item.sameProgram
  item.divergence=histogram(rows.map(r=>r.reason))
  return item
}
function byGroup(rows){
  return Object.fromEntries([...Map.groupBy(rows,r=>r.group)].map(([k,items])=>[k,totals(items)]))
}
export function compute(trials){
  const groups=Map.groupBy(trials,r=>r.id)
  const pairs=[],overall=[]
  for(const [id,items] of groups){
    const [ref,...others]=items
    assert.equal(items.length,['connect','pair'].includes(ref.group)?7:5)
    assert.deepEqual(items.map(t=>t.arm),stages.slice(0,items.length))
    const local=others.map(r=>contrast(ref,r))
    pairs.push(...local)
    const controls=local.slice(0,4)
    const row={id,original:ref.pass,
      allStable:controls.every(r=>r.sameProgram),allExact:controls.every(r=>r.both),
      stableWrong:controls.every(r=>r.stableButWrong)}
    if(local.length===6){
      const [a,b]=items.slice(-2)
      row.swapVariantsAgree=same(signature(a),signature(b))
      row.bothSwapVariantsExact=a.pass&&b.pass
    }
    overall.push(row)
  }
  const panels=Object.fromEntries([...irrelevant,...positive].map(arm=>{
    const all=pairs.filter(t=>t.arm===arm)
    const part={...totals(all),groups:byGroup(all)}
    if(arm==='requestSwap')part.sensitivity=totals(all.filter(r=>!['clutter-104','clutter-282'].includes(r.id)))
    return [arm,part]
  }))
  const shared={n:overall.length}
  for(const k of ['original','allStable','allExact','stableWrong','swapVariantsAgree','bothSwapVariantsExact'])
    shared[k]=overall.filter(r=>r[k]).length
  shared.paired=overall.filter(r=>r.swapVariantsAgree!==undefined).length
  return {panels,pairs,overall,shared}
}
