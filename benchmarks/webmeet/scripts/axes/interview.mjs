// Grade only exported chart states. This offline module must never enter the chat.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'

const world=new URL('../../../../../sop-llm-dataset/worlds/profiling/discovery/axes.json',import.meta.url)
const groups=JSON.parse(await readFile(world))
export const axes=Object.freeze(groups.flatMap(g=>g.axes.map(a=>a.id)))
assert.equal(new Set(axes).size,54)
const checkpoints=[1,2,3,5]
const scale=n=>Number.isFinite(n)&&n>=1&&n<=5

function compare(keys,reference,scores){
  const result={dimensions:keys.length,scored:0,sameDirection:0,opposite:0,neutralMismatch:0,
                absoluteErrorSum:0,meanAbsoluteError:null}
  for(const axis of keys){
    const score=scores[axis]
    if(score===undefined)continue
    const target=reference[axis]
    result.scored++
    result.absoluteErrorSum+=Math.abs(target-score)
    const a=Math.sign(target-3),b=Math.sign(score-3)
    if(a===b)result.sameDirection++
    else if(a*b<0)result.opposite++
    else result.neutralMismatch++
  }
  if(result.scored)result.meanAbsoluteError=result.absoluteErrorSum/result.scored
  return result
}

// One frozen path per panel. Adaptive paths with different questions are separate panels.
export function interview({reference,turns,strategies}){
  assert.deepEqual(Object.keys(reference).sort(),[...axes].sort())
  assert(axes.every(a=>scale(reference[a])))
  assert(Array.isArray(turns)&&turns.length)
  assert(turns.every(t=>Number.isInteger(t.questions)&&t.questions>=0&&/^[0-9a-f]{64}$/.test(t.prefixSHA256)))
  assert(!Object.hasOwn(strategies,'empty'))
  assert(Object.keys(strategies).length)
  const rows=[]
  const empty=turns.map(({prefixSHA256})=>({prefixSHA256,scores:{}}))
  for(const [strategy,snapshots] of Object.entries({empty,...strategies})){
    assert.equal(snapshots.length,turns.length)
    let asked=0
    for(const [i,{prefixSHA256,scores}] of snapshots.entries()){
      assert.equal(prefixSHA256,turns[i].prefixSHA256,'Different interview prefix')
      asked+=turns[i].questions
      assert(scores&&typeof scores==='object'&&!Array.isArray(scores))
      for(const [key,value] of Object.entries(scores)){
        assert(axes.includes(key),'Unknown dimension')
        assert(scale(value),'Scores must be within the chart scale')
      }
      if(!checkpoints.includes(i+1))continue
      rows.push({strategy,replies:i+1,questions:asked,...compare(axes,reference,scores),
        groups:Object.fromEntries(groups.map(g=>[g.id,compare(g.axes.map(a=>a.id),reference,scores)]))})
    }
  }
  return {unreached:checkpoints.filter(k=>k>turns.length),apiLLM:Object.hasOwn(strategies,'apiLLM')?'present':'unavailable',rows}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const input=JSON.parse(await readFile(process.argv[2]))
  console.log(JSON.stringify(interview(input),null,2))
}
