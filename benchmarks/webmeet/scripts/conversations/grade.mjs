// Grade the returned evidence and graph, independently of the model producing them.
import {root,siteDir} from '../paths.mjs'
import {readFile,writeFile,readdir} from 'node:fs/promises'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const read=async path=>readFile(join(root,path),'utf8')
const hash=raw=>createHash('sha256').update(raw).digest('hex')
const rows=raw=>raw.trim().split('\n').map(JSON.parse)
const modes=['toolVSS','wireVSS']
const names=['discovery','challenge','adaptive','mixed','diagram','knowledge','paired','implicit','identity']
const baseline='6dcddadb60b9d57e'
const build=process.argv[2]??'f3b4cc9aacd3b470'
assert.match(build,/^[a-f0-9]{16}$/)
if(![baseline,'56532ffc285a545f'].includes(build)){
  names.splice(2,0,'unseen')
  names.splice(names.indexOf('knowledge'),0,'transfer')
}
if(![baseline,'56532ffc285a545f','8bc3ac69643d330c','283eedec22a62e4d'].includes(build))names.splice(2,0,'reserve')
const active=build!==baseline
const followUp=process.argv.includes('--retest')
const selected=followUp?['diagram','transfer','mixed']:names.filter(n=>active||n!=='adaptive')
const ratio=(n,d)=>n+'/'+d+(d?' ('+(100*n/d).toFixed(1)+'%)':'')
const clean=text=>text.replaceAll('|','\\|').replace(/\s+/g,' ').replaceAll('<','&lt;')
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
function gradeBoard(t,r,turns,errors){
  const objects=r.objects??[]
  const nodes=objects.filter(o=>o.kind==='node')
  const name=id=>nodes.find(o=>o.id===id)?.label
  const node=label=>nodes.find(o=>o.label===label)
  const edges=objects.filter(o=>o.kind==='edge').map(o=>name(o.start)+'>'+name(o.end)).sort()
  if(t.unchanged!==undefined){
    if(r.status!=='refused'||!equal(objects,turns[t.unchanged].objects))errors.push('failed to reject without changing the scene')
  }else if(r.status!=='changed')errors.push('no successful edit')
  if(t.graph){
    const graph=t.graph.split(',').sort()
    if(!equal(graph,edges))errors.push('edges '+(edges.join(', ')||'missing'))
    if(!equal([...new Set(graph.flatMap(v=>v.split('>')))].sort(),nodes.map(o=>o.label).sort()))errors.push('wrong nodes')
    if(new Set(nodes.map(n=>[n.x,n.y].join())).size!==nodes.length)errors.push('overlap')
  }
  if(t.board?.includes('>')&&!edges.includes(t.board))errors.push('missing '+t.board)
  if(t.board?.includes(':')){
    const [label,color]=t.board.split(':')
    if(node(label)?.colour!==color)errors.push('wrong colour')
  }
  if(t.board?.includes(' below ')){
    const [a,b]=t.board.split(' below ').map(node)
    if(!a||!b||a.y<=b.y||a.x!==b.x)errors.push('wrong position')
  }
  if(t.restore!==undefined&&(!objects.length||!equal(objects,turns[t.restore].objects)))errors.push('did not restore prior scene')
}
function assess(c,r,stats){
  const questions=new Set(),seen=new Map(),used=new Set()
  let count=0
  assert.equal(r.turns.length,c.limit??c.turns.length)
  const review=[]
  for(const [i,t] of r.turns.entries()){
    const index=t.branch?.index??i
    if(c.limit){
      const axis=r.turns[i-1]?.profile?.axis
      const match=c.turns.findIndex((v,j)=>!used.has(j)&&v.when?.includes(axis))
      assert.equal(index,match>=0?match:c.turns.findIndex((_,j)=>!used.has(j)))
      assert.equal(t.branch.matched,match>=0)
      used.add(index)
      stats.branches+=Number(match>=0)
    }
    const expected=c.turns[index]
    const errors=[]
    const {signals,skip,stop,quiet,source,answer}=expected
    const p=t.profile,records=p?.records??[]
    if(!t.text||t.status==='error')errors.push('empty reply or error')
    if(answer!==undefined){
      if(answer!==t.text||t.status==='refused')errors.push('answer mismatch')
      if((source||answer.includes('['))&&!t.sources?.length)errors.push('missing source')
    }
    if(expected.board||expected.graph)gradeBoard(expected,t,r.turns,errors)
    if(quiet&&(records.length||t.status==='changed'))errors.push('unwarranted change')
    if(skip&&(p?.policy?.[0]!=='tool.profile-skip'||records.length||!p?.question))errors.push('missed skip')
    if(stop&&(p?.active!==false||records.length))errors.push('missed stop')
    if(signals){
      if(!p||!p.active||!records.length)errors.push('no evidence')
      const actual=records.map(([id,sign])=>(sign<0?'-':'')+id)
      for(const target of signals){
        stats.targets++
        if(actual.includes(target))stats.recovered++
        else errors.push('missed '+target)
      }
      stats.extra+=actual.filter(x=>!signals.includes(x)).length
      if(!p?.question||!t.text.includes('?'))errors.push('missing follow-up')
      if(p?.question&&questions.has(p.question))errors.push('repeated question')
      if(p?.question)questions.add(p.question)
    }
    if(records.length)count++
    if(p){
      if(p.turn!==count)errors.push('turn discontinuity')
      for(const [id,sign,quote] of records){
        if(!quote||!expected.say.includes(quote))errors.push('quote mismatch')
        if(seen.has(id)&&seen.get(id)!==sign&&!p.mixed.includes(id))errors.push('unmarked conflict')
        if(!p.mixed.includes(id)&&Math.sign(p.scores[id]-50)!==sign)errors.push('wrong score direction')
        seen.set(id,sign)
      }
      if(!equal([...seen.keys()].sort(),Object.keys(p.scores).sort()))errors.push('unsupported or lost axis')
      for(const hint of Object.values(p.hints)){
        if(!hint.sources?.length||hint.sources.some(id=>!seen.has(id)))errors.push('unsupported link')
      }
      if(records.length&&[5,10].includes(count)){
        stats.milestones++
        if(p.kind==='review')stats.reviews++
        else errors.push('missing review')
      }
    }
    const {say,when,...goal}=expected
    review.push({errors,say,goal,t})
  }
  return review
}
const examples={}
const totals={},folder='results/conversations/'+build
for(const mode of modes){
  const dir=folder+'/'+mode
  const review=['# '+mode+' · '+build,'','Each section reproduces a whole conversation. The goal column is separate from the actual reply. Extra interpretations are unlabelled.','']
  totals[mode]={}
  for(const name of selected){
    const raw=await read('cases/conversations/'+name+'.jsonl')
    const cases=rows(raw)
    const [meta,...results]=rows(await read(dir+'/'+name+'.jsonl'))
    assert.equal(hash(raw),meta.sha256)
    assert.equal(meta.mode,mode)
    assert.equal(meta.suite,name)
    assert.equal(meta.build,build)
    assert.equal(meta.reader,'vsa2k2hmm-d22seg-e1')
    assert.deepEqual(results.map(c=>c.id),cases.map(c=>c.id))
    const s=totals[mode][name]={turns:0,right:0,dialogs:cases.length,complete:0,final:0,targets:0,recovered:0,extra:0,branches:0,reviews:0,milestones:0,passes:[]}
    for(const [i,c] of cases.entries()){
      const turns=assess(c,results[i],s)
      const item=(examples[name]??=[])[i]??={id:c.id}
      item[mode]=turns.map(({errors,say,goal,t})=>({say,goal,reply:t.text,errors,records:t.profile?.records.map(([id,v])=>(v<0?'-':'')+id)}))
      const exact=turns.every(t=>!t.errors.length)
      s.passes.push(+exact)
      s.turns+=turns.length
      s.right+=turns.filter(t=>!t.errors.length).length
      s.complete+=Number(exact)
      s.final+=Number(!turns.at(-1).errors.length)
      if(!['discovery','mixed','diagram','adaptive','challenge','unseen','reserve','transfer'].includes(name)&&exact)continue
      review.push('## '+name+' / '+c.id+' · '+(exact?'pass':'fail'),'','| User | Goal | Assistant | Observations | Result |','|---|---|---|---|---|')
      for(const {errors,say,goal,t} of turns){
        const marks=t.profile?.records.map(([id,v])=>(v<0?'-':'')+id).join(', ')??''
        review.push('| '+[say,JSON.stringify(goal),t.text,marks,errors.join(', ')||'pass'].map(clean).join(' | ')+' |')
      }
      review.push('')
    }
  }
  await writeFile(join(root,dir,'review.md'),review.join('\n'))
}
const result=['# WebMeet · '+build,'','The table separates correct turns, passing last turns and complete discussions. A single failed turn fails the discussion. The last two columns count discussions passed by just one model.','','| Suite | toolVSS turns | Last | Complete | wireVSS turns | Last | Complete | Tool only | Wire only |','|---|---:|---:|---:|---:|---:|---:|---:|---:|']
for(const name of selected){
  const [t,w]=modes.map(mode=>totals[mode][name])
  const cells=modes.flatMap(mode=>{
    const s=totals[mode][name]
    return [ratio(s.right,s.turns),ratio(s.final,s.dialogs),ratio(s.complete,s.dialogs)]
  })
  const exclusive=(a,b)=>a.passes.filter((x,i)=>x&&!b.passes[i]).length
  result.push('| '+['['+name+'](../../../cases/conversations/'+name+'.jsonl)',...cells,exclusive(t,w),exclusive(w,t)].join(' | ')+' |')
}
result.push('','## Whole sessions','','| Mode | Sessions | Turns | Single-turn sessions | Complete multi-turn sessions |','|---|---:|---:|---:|---:|')
for(const mode of modes){
  const sessions=Object.values(examples).flat().map(c=>c[mode])
  const long=sessions.filter(t=>t.length>1)
  const complete=long.filter(t=>t.every(v=>!v.errors.length))
  result.push('| '+[mode,sessions.length,sessions.reduce((n,t)=>n+t.length,0),sessions.length-long.length,ratio(complete.length,long.length)].join(' | ')+' |')
}
result.push('','## Profile evidence','','Each labelled axis must appear on the correct turn with the expected direction. Additional observations do not count as hits. They can include false positives. Review counts only include reached milestones.','','| Suite | Mode | Recovered | Extra | Reviews | Branch matches |','|---|---|---:|---:|---:|---:|')
for(const mode of modes)for(const [name,s] of Object.entries(totals[mode])){
  if(s.targets)result.push('| '+[name,mode,ratio(s.recovered,s.targets),s.extra,ratio(s.reviews,s.milestones),s.branches].join(' | ')+' |')
}
result.push('','Read complete profile and diagram discussions and every failed session in the [toolVSS review](toolVSS/review.md) or [wireVSS review](wireVSS/review.md). The two folders also contain raw JSONL replies and tool calls.','')
await writeFile(join(root,folder,'REPORT.md'),result.join('\n'))
if(process.argv.includes('--site')){
  const judge=followUp?[]:JSON.parse(await read('results/conversations/'+build+'/scores.json'))
  await writeFile(join(siteDir,'benchmark',followUp?'drawing.json':'report.json'),JSON.stringify({build,totals,examples,judge})+'\n')
}
console.log(result.join('\n'))
