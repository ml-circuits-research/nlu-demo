// Recompute from published anonymous grades and fictional transcripts. No
// provider, human source text or API key is required to audit this report.
import {caseDir,resultDir,siteDir} from '../paths.mjs'
import assert from 'node:assert/strict'
import {readFile,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import {score} from './score.mjs'

const base=join(resultDir,'credibility')
const files=process.argv[2]?join(process.argv[2],'results'):join(base,'dialogue')
const sha=s=>createHash('sha256').update(s).digest('hex')
const read=async path=>readFile(path,'utf8')
const json=async path=>JSON.parse(await read(path))
const lines=s=>s.trim().split('\n').map(JSON.parse)
const raw=await read(join(caseDir,'credibility','holdout.jsonl'))
assert.equal(sha(raw),'61dd85f84d362b1e5544928e4e71c285e24ea02b50e1e05503c106b3e2a102d5')
const cases=lines(raw)
const names=['rvss-toolVSS','rvss-wireVSS','brainvss-toolVSS','brainvss-wireVSS','mini-toolVSS','mini-wireVSS','apiLLM']
const mean=values=>values.reduce((s,v)=>s+v,0)/values.length
const judge=(rows,name,dimension)=>mean(rows.map(r=>mean([r.first,r.second].map(order=>{
  const grades=order[name]
  assert.ok(grades.length===4&&grades.every(n=>Number.isInteger(n)&&n>=0&&n<=4))
  return dimension===undefined?mean(grades):grades[dimension]
}))))
const divide=(candidate,reference)=>Math.min(1,candidate/Math.max(reference,1e-9))
const result={cases,runs:[]}
const parts=(stories,sets,draw)=>{
  const profile=mean(stories.map(s=>s.f1))
  const dialogue=mean(sets.map(rows=>divide(mean(rows.map(r=>r.bot)),mean(rows.map(r=>r.human)))))
  const control=mean(stories.map(r=>r.kept/r.controls))
  const partial=40*profile+40*dialogue+10*control
  return {profile,dialogue,control,partial,total:draw?partial+10*mean(draw):null}
}
const bootstrap=new Map()
function intervals(stories,sets,draw,previous,name){
  let seed=3487
  const sample=values=>values.map(()=>values[Math.floor(((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)*values.length)])
  const distribution=Array.from({length:2000},()=>{
    const chosen=sample(stories)
    const p=parts(chosen,sets.map(sample),draw&&sample(draw))
    return {score:p.total??p.partial,profile:p.profile,change:previous?p.profile-mean(chosen.map(r=>previous.get(r.id))):null}
  })
  if(draw)bootstrap.set(name,distribution.map(d=>d.score))
  const bounds=key=>{
    const sorted=distribution.map(v=>v[key]).sort((a,b)=>a-b)
    return [sorted[49],sorted[1949]]
  }
  return {score:bounds('score'),profile:bounds('profile'),change:previous?bounds('change'):null}
}
async function storyGrades(version){
const storiesGrade=await json(join(files,version,'stories.json'))
assert.equal(storiesGrade.scores.length,2*cases.length)
assert.deepEqual(storiesGrade.scores.map(r=>r.id+'/'+r.round).sort(),cases.flatMap(r=>[r.id+'/0',r.id+'/1']).sort())
return Object.fromEntries(names.map(name=>{
  const ratings=storiesGrade.scores.map(r=>r.ratings[name==='apiLLM'?'api':name])
  assert.ok(ratings.every(r=>r.length===4&&r.every(n=>Number.isInteger(n)&&n>=0&&n<=4)))
  return [name,[0,1,2,3].map(j=>mean(ratings.map(r=>r[j])))]
}))
}
const initial=new Map()
for(const version of ['before','after','follow']){
  const folder=join(files,version)
  const readHere=file=>json(join(folder,file))
  const {model,protocol,rows,ledger}=await readHere('ratings.json')
  assert.equal(rows.length,120)
  assert.equal(ledger.length,240)
  assert.equal(new Set(rows.map(r=>r.id)).size,120)
  const groups=['persona-','empathetic-'].map(prefix=>rows.filter(r=>r.id.startsWith(prefix)))
  for(const g of groups)assert.equal(g.length,60)
  const apiPath=version==='follow'?'../after/api':'api'
  const api=await readHere(apiPath+'-test.jsonl.meta.json')
  const build=(await readHere('rvss-toolVSS-test.jsonl.meta.json')).build
  const run={version,build,model,protocol,api:api.job,review:[...new Set(ledger.map(t=>t.source))],human:judge(rows,'human'),humanGroups:groups.map(g=>judge(g,'human')),models:[]}
  result.runs.push(run)
  for(const name of names){
    const [reader,mode]=name.split('-')
    const prefix=name==='apiLLM'?apiPath:name
    const file=prefix+'-test.jsonl'
    const meta=await readHere(file+'.meta.json')
    assert.equal(meta.build,mode?build:api.build)
    assert.equal(meta.sourceSHA,sha(raw))
    const h=await readHere(prefix+'-human.jsonl.meta.json')
    assert.equal(h.build,mode?build:api.build)
    assert.equal(h.sourceSHA,'5010eee1a77dc95cd0f64b695ba7c81a5747e6219c392b1791cb0034423b7374')
    const replies=await read(join(folder,file))
    assert.equal(sha(replies),meta.outputSHA)
    const predictions=lines(replies)
    const {stories,summary}=score(cases,predictions)
    assert.ok(stories.length===24&&stories.every(s=>s.controls===1))
    assert.equal(summary.targets,144)
    const strategy=reader==='mini'?'mini':(reader==='brainvss'?'brainvss-':'')+mode
    let draw=null,passed=null
    if(mode&&(version!=='before'||reader==='rvss')){
      const {meta,review,stats}=await json(join(base,'drawing',build,strategy,mode+'-grade.json'))
      assert.equal(meta.build,build)
      assert.equal(meta.preview,null)
      assert.equal(meta.mode,mode)
      assert.equal(meta.strategy,reader==='mini'?'mini':mode)
      assert.equal(meta.hash,sha(await read(join(caseDir,'credibility','drawing.jsonl'))))
      assert.equal(review.length,32)
      draw=review.map(r=>Number(r.turns.every(t=>!t.errors.length)))
      passed=draw.reduce((a,b)=>a+b,0)
      assert.equal(stats.passedStories,passed)
    }
    const sets=groups.map(g=>g.map(row=>({bot:judge([row],name),human:judge([row],'human')})))
    const metrics=parts(stories,sets,draw)
    const ci=intervals(stories,sets,draw,initial.get(name),name)
    if(version==='before')initial.set(name,new Map(stories.map(t=>[t.id,t.f1])))
    const quality=judge(rows,name),naturalness=judge(rows,name,2)
    run.models.push({name,summary,quality,naturalness,groupScores:groups.map(g=>judge(g,name)),passed,metrics,ci,predictions})
    console.log(version,name,Math.round(100*metrics.profile)+'%',quality.toFixed(2),metrics.partial.toFixed(2)+'/90',metrics.total?.toFixed(2)??'—',ci.score.map(n=>n.toFixed(1)))
  }
  if(version!=='before'){
    run.stories=await storyGrades(version)
    run.comparison=compare(run)
  }
}
assert.equal(new Set(result.runs.map(r=>r.protocol)).size,1)
// All six current rows use the same 24 stories, 60+60 openings and 32
// drawings, so matching the seeded resamples yields paired differences.
function compare(run){return ['rvss','brainvss','mini'].map(reader=>{
  const values=mode=>bootstrap.get(reader+'-'+mode)
  const total=mode=>run.models.find(m=>m.name===reader+'-'+mode).metrics.total
  const delta=values('wireVSS').map((v,i)=>v-values('toolVSS')[i]).sort((a,b)=>a-b)
  return {reader,change:total('wireVSS')-total('toolVSS'),interval:[delta[49],delta[1949]]}
})}
console.log(result.runs.at(-1).comparison)
await writeFile(join(siteDir,'benchmark/credibility.json'),JSON.stringify(result)+'\n')
