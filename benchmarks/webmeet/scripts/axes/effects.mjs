// Paired differences. Resample whole stories so the five replies stay together.
import {resultDir,siteDir} from '../paths.mjs'
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {readFile,writeFile} from 'node:fs/promises'
const release={build:process.argv.find(v=>/^[0-9a-f]{16}$/.test(v))??'f3b4cc9aacd3b470'}
const base=join(resultDir,'axes',release.build)
const site=join(siteDir,'benchmark')
const read=async path=>readFile(join(base,path),'utf8')
const report=['# Effect of 437 additional messages · '+release.build,'',
  'The same messages, readers, initialization, thresholds and session logic are used on both sides. The training set grew from 2,365 to 2,802 messages. Both the fitted policy and its literal counts changed. The two MiniLM-trained controls use vectors without the literal counts. The deployed MiniLM path is fixed and has no before/after estimate.','',
  'Gains and losses count turns that switched result. Exact also rejects extra axes. A complete story requires five successful turns. The interval is a descriptive 95% percentile interval on the change in success rate, in percentage points, from 10,000 paired draws of whole stories with replacement. It reflects variation across these stories only. The stories were written to cover specific axes. They are neither a random sample of users nor independent human annotations. The intervals exclude model seed variation.','']
const archive={}
const verdict=r=>{
  const keys=Object.keys(r.signals)
  const count=Object.keys(r.actual).length
  const pass=!r.missing&&(keys.length?keys.every(k=>r.actual[k]===r.signals[k]):!count)
  return {pass,exact:pass&&keys.length===count}
}
function interval(changes){
  let state=3487
  const random=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)
  const deltas=Array.from({length:10000},()=>{
    let sum=0
    for(let i=0;i<changes.length;i++)sum+=changes[Math.floor(random()*changes.length)]
    return 100*sum/(5*changes.length)
  }).sort((a,b)=>a-b)
  return [deltas[249],deltas[9749]].map(v=>v.toFixed(1))
}
for(const [set,suites,count] of [['blind',['blind'],12],['long',['unseen','challenge','reserve','fresh'],32]]){
  const folder='axes'+(set==='blind'?'-blind':'')
  const old=folder.replace('axes','axes-v1')
  const summaries=await Promise.all([old,folder].map(async d=>JSON.parse(await read(d+'/scores.json'))))
  assert.deepEqual(summaries.map(s=>s.train),[2365,2802])
  const dump=archive[set]={rows:[],models:{}}
  report.push('## '+(set==='blind'?'12 stories written after release':'32 stories used during development'),'',
    '| Strategy | Before | After | Gained | Lost | Change in pp [95%] | Exact before → after | Complete before → after |',
    '|---|---:|---:|---:|---:|---:|---:|---:|')
  for(const {name,matched} of summaries[1].all){
    const paired=summaries[0].all.some(r=>r.name===name)
    const inputs=paired?[old,folder]:[folder]
    const runs=await Promise.all(inputs.map(async (d,i)=>{
      const data=(await read(d+'/'+name+'.jsonl')).trim().split('\n').map(JSON.parse).filter(t=>suites.includes(t.suite))
      assert.equal(data.length,5*count)
      const turns=data.map(verdict)
      const sum=k=>turns.filter(t=>t[k]).length
      const success=sum('pass'),exact=sum('exact')
      const totals=summaries[paired?i:1].all.find(r=>r.name===name).metrics
      for(const [key,value] of Object.entries({success,exact}))assert.equal(suites.reduce((n,s)=>n+totals[s][key],0),value)
      const rows=data.map(({suite,id,j,text,signals})=>({key:suite+'/'+id,j,text,signals}))
      if(!dump.rows.length)dump.rows=rows
      else assert.deepEqual(rows,dump.rows)
      const story=Array.from({length:count},(_,i)=>{
        const offset=5*i
        assert.deepEqual(rows.slice(offset,offset+5).map(t=>[t.key,t.j]),[0,1,2,3,4].map(j=>[rows[offset].key,j]))
        return turns.slice(offset,offset+5).filter(v=>v.pass).length
      })
      return {success,exact,story,complete:story.filter(n=>n===5).length,turns,
        values:data.map(({actual,reply,missing},j)=>({actual,reply,...(missing?{missing}:{}),...turns[j]}))}
    }))
    if(!matched)dump.models[name]={before:paired?runs[0].values:undefined,after:runs.at(-1).values}
    const a=runs[0],b=runs.at(-1),n=a.turns.length
    if(!paired){
      report.push('| '+name+' | fixed | '+b.success+'/'+n+' | — | — | — | '+b.exact+' | '+b.complete+'/'+count+' |')
      continue
    }
    const difference=b.story.map((v,i)=>v-a.story[i])
    const wins=b.turns.filter((v,i)=>v.pass&&!a.turns[i].pass).length
    const losses=a.turns.filter((v,i)=>v.pass&&!b.turns[i].pass).length
    const ci=interval(difference)
    assert.equal(wins-losses,b.success-a.success)
    if(!matched)dump.models[name].change={wins,losses,ci}
    report.push('| '+[name,a.success+'/'+n,b.success+'/'+n,wins,losses,
      (100*(wins-losses)/n).toFixed(1)+' ['+ci.join(', ')+']',a.exact+' → '+b.exact,
      a.complete+' → '+b.complete+' / '+count].join(' | ')+' |')
  }
  report.push('','[Before]('+old+'/REPORT.md) · [After]('+folder+'/REPORT.md)','')
}
report.push('## New stories by target type','',
  'The first three columns partition the 60 turns. The last two count individual target directions in the same turns. A negative label indicates the low pole of an axis. It need not be a grammatical negation.','',
  '| Strategy | Controls | One axis | Two axes | Low pole | High pole |',
  '|---|---:|---:|---:|---:|---:|')
const {rows,models}=archive.blind
const multi=[0,1,2].map(n=>rows.map(({signals},i)=>Object.keys(signals).length===n?i:null).filter(i=>i!==null))
const signed=[-1,1].map(d=>rows.flatMap(({signals},i)=>Object.entries(signals).filter(([,v])=>v===d).map(([k])=>[i,k,d])))
assert.deepEqual([...multi,...signed].map(v=>v.length),[12,36,12,11,49])
for(const [name,{before,after}] of Object.entries(models)){
  const scores=(items,test)=>[before,after].filter(Boolean).map(turns=>items.filter(item=>test(turns,item)).length).join(' → ')+' / '+items.length
  report.push('| '+[name,...multi.map(items=>scores(items,(t,i)=>t[i].pass)),...signed.map(items=>scores(items,(t,[i,k,d])=>t[i].actual[k]===d))].join(' | ')+' |')
}
report.push('')
await writeFile(join(base,'EFFECTS.md'),report.join('\n'))
if(process.argv.includes('--site'))await writeFile(join(site,'effects.json'),JSON.stringify({build:release.build,...archive})+'\n')
