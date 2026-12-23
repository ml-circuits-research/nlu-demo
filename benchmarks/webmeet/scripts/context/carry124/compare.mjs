// Read-only comparison of three verified reports. Send stdout to Markdown.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {join} from 'node:path'
import {sha,hash,read,checked,lines,names,modes} from './inputs.mjs'
import {verify} from './verify.mjs'
import {paired,summarise} from './paired.mjs'

const [directory]=process.argv.slice(2)
const order=['blend86-pages99','paths100-joint105','repair112-joint105']
const label={own:'Own',certified:'Certified',loadWorld:'Document'}
const count=(rows,f)=>rows.filter(f).length
assert.deepEqual([...order].sort(),[...names].sort())

function open(name){
  const get=file=>readFileSync(join(directory,name,file))
  const {source,evidence,info}=verify(name,directory)
  const bytes=get('summary.json')
  const report=JSON.parse(bytes)
  assert.equal(report.name,name)
  for(const [k,value] of Object.entries(source))assert.deepEqual(report.source[k],value)
  assert.equal(report.source.effects,info.effects)
  assert.equal(report.source.proof,info.proof)
  assert.equal(report.source.score,sha(read('score.mjs')))
  assert.equal(report.source.paired,sha(read('paired.mjs')))
  // A reused reader archive has no second fetch and no JSON readerAssets key.
  assert.deepEqual(report.source.evidence,JSON.parse(JSON.stringify(evidence)))
  assert.equal(report.protocol.identicalBlankResults,14)
  assert.equal(report.protocol.identicalBlankPolicyProjections,14)
  const logs=Object.fromEntries(Object.entries(report.detail).map(([file,digest])=>[
    file,lines(gunzipSync(checked(get(file+'.jsonl.gz'),digest,file)))]))
  assert.deepEqual(summarise(logs.turns),report.summary)
  assert.equal(logs.history.length,210)
  assert.equal(logs.replies.length,70)
  const rows=logs.turns.filter(r=>r.at>0)
  assert.equal(rows.length,70)
  return {name,rows,summary:report.summary,protocol:report.protocol,source,weights:source.weights,
    inputs:hash(modes.map(m=>evidence[m].inputs)),sha:sha(bytes)}
}
const sites=order.map(open)
for(const item of sites.slice(1)){
  assert.equal(item.inputs,sites[0].inputs,'Different live SOP or coordinates')
  assert.equal(item.source.inputs,sites[0].source.inputs,'Different certified world or transcript')
  assert.deepEqual(item.rows.map(r=>[r.story,r.id,r.effects]),sites[0].rows.map(r=>[r.story,r.id,r.effects]))
}
const print=console.log
function table(headers,rows){
  const line=row=>print('| '+row.join(' | ')+' |')
  line(headers)
  line(headers.map(()=> '---'))
  rows.forEach(line)
  print()
}
const gains=p=>p.rightOnly+' / '+p.leftOnly
const effects=c=>c.achieved+'/'+c.required
const outcomes=c=>c.cleanCorrect+'/'+c.n

print('# Drawing carryover on visible development stories\n')
print('Each release saw the same 14 stories, 84 visitor messages and source coordinates. Own reproduced every archived delivery99 outcome except timing. All three ways of starting a story gave the same result on its opening within each release.\n')
print('**Own** keeps the actual prior results. **Certified** supplies the intended earlier document and the original request and answer syntax. **Document** loads that same intended SOP document through loadWorld with no exchange arrays. Both restored conditions preserve focus, the clock, undo history and the last drawing result. Only Own measures a continuous conversation.\n')
print('## Exact clean edits\n')
table(['Release','Own openings','Own follow-ups','Certified follow-ups','Document follow-ups','Own all six','Own final board'],
  sites.map(({name,summary:s})=>{
    const c=s.groups.followups.conditions
    return [name,outcomes(s.groups.openings.conditions.own),outcomes(c.own),outcomes(c.certified),
      outcomes(c.loadWorld),s.actuallyComplete+'/14',s.finalBoard+'/14']
  }))
print('## Where an earlier error could carry forward\n')
print('The 70 follow-ups are paired by message. Replacing Own with Certified changes the document and the conversation together. Gains and losses measure that combined change. The wrong-board columns restrict it to turns where the previous visible drawing already disagreed with the reference. The last column counts gains in that subset where Own nevertheless achieved every new individual effect and the resulting board still differed. An extra unwanted edit can also produce that pattern.\n')
table(['Release','Certified gains / losses vs Own','Prior board wrong','Gains / losses there','Prior board right','Gains / losses there','All new effects present but board wrong'],
  sites.map(({name,summary:s})=>{
    const g=s.groups,wrong=g.priorBoardWrong.ownToCertified,right=g.priorBoardRight.ownToCertified
    return [name,gains(g.followups.ownToCertified),wrong.n,gains(wrong),right.n,gains(right),wrong.allLeftEffectsButLostBoard]
  }))
print('A pure board effect would require varying the drawing while holding the actual live dialogue fixed. This study has no such arm. Even a semantically correct prior drawing can differ in object IDs, focus, positioning or the last recorded result.\n')
print('## Exchange history with the document held fixed\n')
print('Gains are messages passed only with the archived exchange history. Losses are passed only without it. Failures in both columns persist even after restoring the intended earlier work.\n')
table(['Release','Both pass','Gains / losses with history','Both fail','Different programs','Effect gains / losses with history'],
  sites.map(({name,rows,summary:s})=>{
    const p=s.groups.followups.loadWorldToCertified
    return [name,p.both,gains(p),p.neither,count(rows,r=>!r.programSame.loadWorldToCertified),gains(p.effects)]
  }))
print('## Individual requested effects on follow-ups\n')
print('An individual effect can succeed on a board with other errors. The frozen predicates check a real change against the observed starting drawing.\n')
table(['Release','Own','Certified','Document'],sites.map(({name,summary:s})=>
  [name,...modes.map(m=>effects(s.groups.followups.conditions[m]))]))
print('## Same messages across releases\n')
print('Each row compares the second release to the first on 70 follow-ups. Gains and losses count paired changes. Story counts compare how many of its five follow-ups each release passed. Own inputs can diverge after any earlier decision. The two restored comparisons use identical starting documents across releases and, for Certified, identical syntax histories. The releases can differ in runtime code as well as weights.\n')
const changes=[]
for(const [i,j] of [[0,1],[0,2],[1,2]]){
  const a=sites[i],b=sites[j]
  for(const mode of modes){
    const rows=a.rows.map((r,k)=>({story:r.story,a:r[mode],b:b.rows[k][mode]}))
    const p=paired(rows,'a','b')
    const byStory=[...new Set(rows.map(r=>r.story))].map(story=>{
      const selected=rows.filter(r=>r.story===story)
      return count(selected,r=>r.b.pass)-count(selected,r=>r.a.pass)
    })
    changes.push([a.name+' → '+b.name,label[mode],gains(p),p.both,p.neither,
      count(byStory,x=>x>0)+' / '+count(byStory,x=>x<0)+' / '+count(byStory,x=>x===0),gains(p.effects)])
  }
}
table(['Comparison','Arm','Gains / losses','Both pass','Both fail','Stories up / down / tied','Effect gains / losses'],changes)
print('## How representative were the earlier answers?\n')
print('Each original story has five messages that can become history. These 70 messages appear in 210 prefix positions. All prior request and assistant wires were checked against the frozen readings and proof. A live message can produce multiple committed exchanges or no exchange. Equal clocks and transcripts compare Own with the historical prefix before each follow-up. The final column restricts the answer comparison to earlier messages passed from the certified prefix.\n')
table(['Release','Old / own reply syntax wires','Own messages with several commits','Own without a commit','Equal clock','Equal transcript','Same answer on a certified pass'],
  sites.map(({name,protocol:p})=>{
    const r=p.replies.own,c=p.replies.certifiedPass
    return [name,r.originalSyntaxWires+' / '+r.currentSyntaxWires,r.multipleCommittedPairs,r.noCommit,
      p.followupsWithSameClockIndex,p.followupsWithSamePriorTranscript,c.sameVisibleText+'/'+c.earlierTurns]
  }))
print('## Limits and evidence\n')
print('These repeatedly inspected stories share turns, contain only drawing requests and supply correct earlier work in two conditions. Restored results can flatter a model that struggles to create the opening graph. No result estimates general performance on unseen visitors.\n')
print('Each summary binds the original cases, raw captures, proof, grades and per-turn logs. The following SHA-256 digests identify the releases and reports.\n')
table(['Release','Candidate ZIP','Summary'],sites.map(s=>[s.name,s.weights,s.sha]))
print('Comparison script SHA-256 '+sha(read('compare.mjs'))+'.')
