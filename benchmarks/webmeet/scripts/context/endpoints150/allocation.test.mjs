// Exhaustive oracle on small synthetic graphs. No production helper classifies an answer here.
import test from 'node:test'
import assert from 'node:assert/strict'
import {allocate} from './match.mjs'

const names=['A','B','C']
const pairs=names.flatMap(a=>names.map(b=>[a,b]))
const categories=['correct','reversed','oneWrong','self','wrongRole','bothWrong']
function oracle(goals,offers){
  // Enumerate partial injections goal by goal, the converse of the main DP.
  function rank(i,j){
    if(j<0)return -1
    const [a,b]=goals[i],[s,t]=offers[j]
    if(a===s&&b===t)return 0
    if(goals.some(([c,d])=>s===c&&d===t))return null
    if(a===t&&b===s)return 1
    if(s===t)return goals.length===1||s===a||s===b?3:null
    if(a===s||b===t)return 2
    if(a===t||b===s)return 4
    return goals.length===1?5:null
  }
  const base=goals.length+1
  let best=-1,witnesses=[]
  function visit(chosen,score){
    const i=chosen.length
    if(i===goals.length){
      if(score>best){best=score;witnesses=[]}
      if(score===best)witnesses.push(chosen)
      return
    }
    for(let j=-1;j<offers.length;j++){
      if(j!==-1&&chosen.includes(j))continue
      const r=rank(i,j)
      if(r===null)continue
      visit([...chosen,j],score+(r<0?0:base**(5-r)))
    }
  }
  visit([],0)
  return {score:categories.map((_,i)=>Math.floor(best/base**(5-i))%base),
    choices:goals.map((_,i)=>[...new Set(witnesses.map(w=>w[i]))].sort((a,b)=>a-b))}
}

test('all optimal allocations match an independent exhaustive search',()=>{
  const edges=pairs.filter(([x,y])=>x!==y)
  let checked=0
  for(const a of edges)for(const b of edges){
    const goals=a===b?[a]:[a,b]
    for(const x of pairs)for(const y of pairs){
      const offers=[x,y]
      const truth=oracle(goals,offers)
      const got=allocate(goals,offers.map(labels=>({labels,self:labels[0]===labels[1],identified:true})))
      assert.deepEqual(categories.map(c=>got.counts[c]),truth.score)
      assert.deepEqual(got.items.map(t=>t.options),truth.choices)
      checked++
    }
  }
  assert.equal(checked,2916)
})
