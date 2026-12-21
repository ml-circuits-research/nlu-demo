import {caseDir,resultDir} from '../paths.mjs'
import assert from 'node:assert/strict'
import {readFile,readdir,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
const build=process.argv[2]??'f3b4cc9aacd3b470'
assert.match(build,/^[a-f0-9]{16}$/)
const root=join(resultDir,'conversations',build)
const folder=join(root,'judge')
const modes=['toolVSS','wireVSS'],metrics=['natural','listens','grounded','inviting']
const suites=['discovery','mixed','challenge']
if(build!=='56532ffc285a545f')suites.push('unseen')
if(!['56532ffc285a545f','8bc3ac69643d330c'].includes(build))suites.splice(0,suites.length,'unseen','reserve','mixed')
const hash=s=>createHash('sha256').update(s).digest('hex')
const prompt=await readFile(join(import.meta.dirname,'judge.txt'),'utf8')
const lines=async path=>(await readFile(path,'utf8')).trim().split('\n').map(JSON.parse)
const examples=[],judgments=new Map()
for(const suite of suites){
  const cases=await lines(join(caseDir,'conversations',suite+'.jsonl'))
  const replies=await Promise.all(modes.map(m=>lines(join(root,m,suite+'.jsonl'))))
  for(const [i,{id,turns}] of cases.entries()){
    const transcript=turns.map(({say},j)=>({user:say,toolVSS:replies[0][i+1].turns[j].text,wireVSS:replies[1][i+1].turns[j].text}))
    examples.push({suite,id,turns:transcript})
    judgments.set(suite+'/'+id,[])
  }
}
const inputSHA=hash(JSON.stringify(examples))
for(const name of (await readdir(folder)).filter(n=>n.endsWith('.json')).sort()){
  const item=JSON.parse(await readFile(join(folder,name),'utf8'))
  assert.equal(item.promptSHA,hash(prompt))
  assert.equal(item.inputSHA,inputSHA)
  assert.ok([0,1].includes(item.round))
  const payload=item.scores.map(({suite,id,A,B},i)=>{
    const turns=examples.find(x=>x.suite===suite&&x.id===id).turns
    return {id:i+1,turns:turns.map((t,j)=>({turn:j+1,user:t.user,A:t[A],B:t[B]}))}
  })
  assert.equal(item.requestSHA,hash(prompt+'\n'+JSON.stringify(payload)))
  for(const row of item.scores){
    assert.deepEqual([row.A,row.B].sort(),modes)
    const list=judgments.get(row.suite+'/'+row.id)
    assert.ok(list&&!list[item.round])
    list[item.round]={...row,file:name}
  }
}
const mean=a=>a.reduce((s,v)=>s+v,0)/a.length
const scores=[]
for(const [key,pair] of judgments){
  assert.ok(pair[0]&&pair[1]&&pair[0].A===pair[1].B,key)
  const entry={key,files:pair.map(v=>v.file)}
  for(const mode of modes){
    const each=pair.map(r=>r.verdict[r.A===mode?'A':'B'])
    entry[mode]={reasons:each.map(x=>x.reason)}
    for(const k of metrics){
      assert.ok(each.every(v=>Number.isInteger(v[k])&&v[k]>=1&&v[k]<=5))
      entry[mode][k]=mean(each.map(v=>v[k]))
    }
  }
  scores.push(entry)
}
const report=['# Dialogue quality · '+build,'','Qwen4-35B-A3B Q4_K_M scored complete scripted conversations in two orders. Model names, internal state and expected labels were hidden. The scores below average both orders within each conversation, then give each conversation equal weight. See the [rubric](../../../scripts/conversations/judge.txt) and raw [verdicts](judge/).','','| Suite | Mode | Conversations | Naturalness | Listening | Grounding | Invitation |','|---|---|---:|---:|---:|---:|---:|']
for(const suite of ['all',...suites]){
  const subset=scores.filter(x=>suite==='all'||x.key.startsWith(suite+'/'))
  for(const mode of modes)report.push('| '+[suite,mode,subset.length,...metrics.map(k=>mean(subset.map(x=>x[mode][k])).toFixed(2))].join(' | ')+' |')
}
const diffs=scores.map(row=>row.wireVSS.natural-row.toolVSS.natural)
const disagree=[...judgments.values()].filter(([a,b])=>a.verdict.A.natural!==b.verdict.B.natural||a.verdict.B.natural!==b.verdict.A.natural).length
report.push('','Naturalness wins after averaging orders were '+diffs.filter(v=>v<0).length+' for toolVSS, '+diffs.filter(v=>v>0).length+' for wireVSS and '+diffs.filter(v=>!v).length+' ties. At least one naturalness rating changed after swapping positions in '+disagree+' of '+scores.length+' conversations. This is one automated judge. It can misquote the chat, overlook differences and share biases with the model that generated the two synthetic sets.','')
for(const row of scores){
  report.push('## '+row.key,'','[First order](judge/'+row.files[0]+') · [Reversed order](judge/'+row.files[1]+')','')
  for(const mode of modes)report.push('**'+mode+'** · '+row[mode].natural+'/5 for naturalness','',...row[mode].reasons.map(r=>'- '+r.replaceAll('<','&lt;')),'')
}
await writeFile(join(root,'NATURALNESS.md'),report.join('\n'))
await writeFile(join(root,'scores.json'),JSON.stringify(scores,null,2)+'\n')
console.log(report.slice(0,18).join('\n'))
