// A separate process grades completed Page recordings. This script never
// loads a reader or a policy. No expected outcomes are sent to the recorder.
import assert from 'node:assert/strict'
import {gunzipSync} from 'node:zlib'
import {isDeepStrictEqual as same} from 'node:util'
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {compare,changed} from '../stories35/effects.mjs'
const [name,mode,suite]=process.argv.slice(2)
assert(/^[a-z0-9-]+$/.test(name)&&['wireVSS','toolVSS'].includes(mode)&&['owner','stories'].includes(suite))
const root=new URL('../../../',import.meta.url),path='results/context/delivery99/'+name+'/'+mode+'/'+suite
const hash=b=>createHash('sha256').update(b).digest('hex')
const read=f=>readFileSync(new URL(f,root))
const lines=b=>b.toString().trimEnd().split('\n').map(JSON.parse)
const source=read(path+'.json'),receipt=JSON.parse(source)
assert.equal(receipt.mode,mode)
assert.equal(receipt.suite,suite)
assert.equal(receipt.code,hash(readFileSync(new URL('record.mjs',import.meta.url))))
assert.equal(receipt.protocol,hash(readFileSync(new URL('conversations.md',import.meta.url))))
const raw=gunzipSync(read(path+'.jsonl.gz'))
assert.equal(hash(raw),receipt.raw)
const observed=lines(raw)
const count=(a,f)=>a.filter(f).length
function scoreStories(){
  const base='cases/context/stories35/'
  const pin=read(base+'check.json'),info=JSON.parse(pin)
  assert.equal(hash(pin),'48ee3674fb2b066b790c4fe090a73d19e3a265879a037522f41b247dd158cf8a')
  const messages=read(base+'messages.jsonl'),proof=read(base+'proof.jsonl')
  assert.equal(hash(messages),receipt.cases)
  assert.equal(hash(messages),info.messageHash)
  assert.equal(hash(proof),info.proof)
  assert.equal(hash(read('scripts/context/stories35/effects.mjs')),info.effects)
  const goals=lines(proof),turns=[],whole=[]
  assert.equal(goals.length,84)
  assert.equal(observed.length,goals.length)
  for(const story of lines(messages)){
    const placements=[],results=[]
    let prior
    for(const {id,say} of story.turns){
      const r=observed[turns.length],gold=goals[turns.length]
      assert.equal(id,gold.id);assert.equal(id,r.id);assert.equal(say,r.say)
      assert.equal(story.id,r.story)
      assert.deepEqual(r.before,prior??gold.before.scene)
      placements.push(...gold.effects.filter(e=>e.type==='tool.draw-place'))
      const view=compare(r.scene,gold.after.scene,placements)
      const edited=r.before.revision!==r.scene.revision
      const pass=r.clean&&edited&&view.semantic
      const moves=gold.effects.map(e=>changed(e,r.before,r.scene))
      const t={id,first:!prior,edited,pass,...view,required:moves.length,achieved:moves.filter(Boolean).length,moves,
        removed:r.before.objects.filter(o=>!r.scene.objects.some(p=>p.id===o.id)).map(o=>o.id)}
      prior=r.scene
      turns.push(t);results.push(t)
    }
    assert.equal(results.length,6)
    whole.push({id:story.id,pass:results.every(t=>t.pass),final:results.at(-1).semantic})
  }
  const summary=rows=>({n:rows.length,cleanCorrect:count(rows,t=>t.pass),semantic:count(rows,t=>t.semantic),
    required:rows.reduce((n,t)=>n+t.required,0),achieved:rows.reduce((n,t)=>n+t.achieved,0),
    edited:count(rows,t=>t.edited),removals:count(rows,t=>t.removed.length)})
  return {summary:{all:summary(turns),openings:summary(turns.filter(t=>t.first)),followups:summary(turns.filter(t=>!t.first)),
    complete:count(whole,t=>t.pass),final:count(whole,t=>t.final),stories:whole.length},whole,turns,checks:hash(pin)}
}
function scoreOwner(){
  const cases=read('cases/model-only/controls.json')
  assert.equal(hash(cases),receipt.cases)
  const source=JSON.parse(cases)
  assert.deepEqual(observed.map(r=>r.id),[0,1,2,3,4,5,12,13,14,15])
  const turns=observed.map(r=>{
    const i=r.id
    assert.equal(source[i].messages[0],r.say)
    assert.deepEqual(r.before.objects.map(o=>[o.label,o.colour]),source[i].board)
    const {objects,bars}=r.scene
    const added=objects.filter(o=>!r.before.objects.some(b=>b.id===o.id))
    const labels=added.filter(o=>o.kind==='node').map(o=>o.label)
    const node=id=>objects.find(o=>o.id===id)
    const arrows=added.filter(o=>o.kind==='edge').map(o=>[node(o.start).label,node(o.end).label])
    const kept=r.before.objects.every(o=>same(node(o.id),i===2&&o.label==='Client'?{...o,colour:'red'}:o))
    const boxes=added.filter(o=>o.kind==='node')
    const fresh=added.length===labels.length+arrows.length&&new Set(labels).size===labels.length
    const exact=(()=>{
      switch(i){
        case 0:case 4:return !labels.length&&same(arrows,[['Client','API']])
        case 1:return same(labels,['Database'])&&!arrows.length
        case 2:return !added.length
        case 3:return same([...labels].sort(),['Finish','Review','Start'])&&
          same([...arrows].sort(),[['Review','Finish'],['Start','Review']])
        case 5:return labels.length===1&&labels[0].toLowerCase()==='database'&&boxes[0].shape==='rounded'&&
          boxes[0].y>objects.find(o=>o.label==='API')?.y&&arrows.length===1&&
          same([...arrows[0]].sort(),['API',labels[0]].sort())
        case 12:case 13:case 14:return labels.length===5&&!arrows.length
        case 15:return same(boxes.map(o=>o.shape).sort(),['circle','rounded'])&&!arrows.length
        default:throw Error('Unknown control')
      }
    })()
    return {id:i,pass:r.clean&&exact&&fresh&&kept&&!bars.length,labels,arrows,kept,bars:bars.length}
  })
  return {summary:{n:turns.length,cleanCorrect:count(turns,t=>t.pass)},turns}
}
const report={source:hash(source),script:hash(readFileSync(import.meta.filename)),
  ...suite==='stories'?scoreStories():scoreOwner()}
const out=new URL(path+'-grade.json',root)
const text=JSON.stringify(report,null,2)+'\n'
if(existsSync(out))assert.equal(readFileSync(out,'utf8'),text)
else writeFileSync(out,text,{flag:'wx'})
console.log(name,mode,suite,JSON.stringify(report.summary))
