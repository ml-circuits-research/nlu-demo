// Read-only report on completed placement130 outputs.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {gunzipSync} from 'node:zlib'
import {sha,checked,lines,modes} from '../carry124/inputs.mjs'

const [directory,cases]=process.argv.slice(2)
const file=name=>readFileSync(join(directory,name))
const code=name=>sha(readFileSync(new URL(name,import.meta.url)))
const inventory=file('inventory.json')
const info=JSON.parse(inventory)
assert.equal(info.sourceFiles['nlu-demo/benchmarks/webmeet/scripts/context/placement130/inventory.py'],code('inventory.py'))
const train=lines(gunzipSync(checked(file('placements.jsonl.gz'),info.placements,'active placements')))
const casesBytes=readFileSync(cases),runs=lines(gunzipSync(casesBytes))
assert.deepEqual(runs.map(x=>x.release.stage),['blend86','paths100','repair112'])
const count=(rows,f)=>rows.filter(f).length
const names={own:'Own',certified:'Certified',loadWorld:'Document'}
const rows=runs[0].rows
for(const {release,rows:current} of runs){
  assert.equal(release.inventory,sha(inventory))
  assert.equal(release.training,info.placements)
  assert.equal(release.source.weights,info.stages[release.stage].model.archive)
  for(const [key,wanted] of Object.entries(release.code))assert.equal(code(key),wanted)
  assert.deepEqual(current.map(r=>[r.id,r.expected]),rows.map(r=>[r.id,r.expected]))
  assert.equal(current.length,13)
  assert(current.every(r=>r.expected.previous>0&&r.expected.edges>0&&r.expected.sequence.length>=2))
}
const active=stage=>train.filter(t=>t.active&&t.stages.includes(stage))
const hasAssistant=t=>t.context.speakers.includes('assistant')
const exchange=t=>hasAssistant(t)&&t.context.speakers.includes('user')
const edges=t=>t.board.edges>0
const multiple=t=>t.excludingFind.length>1
const created=t=>t.owners.target==='node'
const arrow=t=>t.visible.includes('arrow')
const two=t=>count(t.visible,o=>o==='find')===2
const cross=t=>created(t)&&arrow(t)
const vertical=t=>['above','below','up','down'].includes(t.direction)
const table=(headers,body)=>{
  const line=row=>console.log('| '+row.join(' | ')+' |')
  line(headers);line(headers.map(()=> '---'));body.forEach(line);console.log()
}
const print=text=>console.log(text+'\n')
const stages=runs.map(r=>r.release.stage)
const data=stages.map(active)
const total=count(rows,r=>r.expected.identity==='created')
const paired=x=>x.target!=='absent'&&x.anchor!=='absent'
const offered=r=>r.conditions.certified.available
const geometry=runs.flatMap(r=>r.rows.map(x=>x.geometryCheck))
const captures=runs.flatMap(set=>set.rows.flatMap(r=>modes.map(m=>r.conditions[m])))
const restored=captures.filter(r=>r.mode!=='own')
const attempts=restored.flatMap(r=>r.places)
const maxCalls=Math.max(...restored.flatMap(r=>r.circuitStatus.length?r.circuitStatus.map(c=>c.calls.length):[r.calls.length]))
const header=runs[0].release.contract

print('# Placement in the 13 follow-up requests')
print('All 13 visible development messages start from a drawing with existing arrows in the reference trajectory. Each asks for at least two actions. '+total+' require a new target node and '+(rows.length-total)+' use an existing target, including a rename. Every requested placement is vertical. The same messages recur across releases and conditions.')
print('**Own** continues the actual earlier mistakes. **Certified** restores the intended earlier document and frozen syntax exchanges. **Document** restores the same document through loadWorld with no prior exchange arrays. It retains focus, undo and the last drawing result. The two restored conditions use the same reader coordinates.')
print('## Policy choices and resulting placements')
print('On the '+restored.length+' restored observations the selected policy proposed placement on '+count(restored,r=>r.places.length)+' messages. Other motion operations appeared on '+count(restored,r=>r.alternativeMotion.length)+' messages. The required direction between the two requested labels held in '+count(restored,r=>r.physicallyCorrect)+' results. The frozen evaluator awarded '+count(restored,r=>r.placementPoint)+' placement points. Repeated attempts, including skipped repeats, count as separate calls within a message.')
table(['Stage','Arm','Messages with place / 13','Calls','Same ID','Reversed','Failed','Skipped','Changed','Effect points'],
  runs.flatMap(({release,rows})=>modes.map(m=>{
    const obs=rows.map(r=>r.conditions[m]),p=obs.flatMap(r=>r.places)
    return [release.stage,names[m],count(obs,r=>r.places.length),p.length,
      ...['sameObject','reversed'].map(t=>count(p,q=>q.binding===t)),
      ...['failed','skipped','changed'].map(t=>count(p,q=>q.status===t)),count(obs,r=>r.placementPoint)]
  })))
print('Of the '+attempts.length+' restored placement calls, '+count(attempts,q=>q.binding==='sameObject')+' selected the same node twice and '+count(attempts,q=>q.binding==='reversed')+' reversed the intended roles. The target and anchor must be distinct. There is no placement-specific parameter repair in the delivered tool. The order of the two operands therefore matters even when both lookups succeeded.')
print('## New targets, lookup and clarification')
print('The creation columns concern only the '+total+' requests needing a new target. A newly named node must remain visible at the end. The two-lookup column asks whether successful find receipts identify both intended existing objects at any point in one of the '+(13-total)+' other requests. It does not claim that a later action used those results. The remaining columns count whole messages.')
table(['Stage','Arm','Node proposed','New name correct','Both existing IDs found','Any ask','Pending on entry','Reset prompts','Refused'],
  runs.flatMap(({release,rows})=>modes.map(m=>{
    const subset=created=>rows.filter(r=>(r.expected.identity==='created')===created).map(r=>r.conditions[m])
    const x=rows.map(r=>r.conditions[m])
    return [release.stage,names[m],count(subset(true),r=>r.selectedNode),count(subset(true),r=>r.qualified.requestedNameCreated),
      count(subset(false),r=>r.qualified.targetFinds&&r.qualified.anchorFinds),
      count(x,r=>r.asks),count(x,r=>r.pendingBefore),count(x,r=>r.approvals),count(x,r=>r.status==='refused')]
  })))
print('Before each restored turn the tool had no pending clarification. The maximum recorded calls per circuit in those conditions was '+maxCalls+' with a host limit of '+header.limit+'. The model can ask or stop before attempting an edit. No placement correction or additional choice is inserted by this diagnostic.')
print('## Contract, units and proof')
print('The neural operation is index '+geometry[0].op+' in the scheduled menu. The base editor has its own operation order with placement at '+header.index+'. Both use draw.node, vm.value, draw.node for target, relation and anchor. The relation slot admits the full value class. The palette contains above and below even if the message uses a different surface form. The distinct-ID constraint is enforced when editing the scene. The slot mask admits either node for either role.')
print('As a separate positive control, the delivered pure scene editor received only the already certified typed operands in the original sequence. It reproduced '+count(geometry,g=>g.scene)+'/'+geometry.length+' reference scenes and '+count(geometry,g=>g.scored)+'/'+geometry.length+' placement points across the three sites. This checks the supported geometry and grading only. It earns no model credit. The observed reference vertical distances were '+[...new Set(geometry.map(g=>Math.abs(g.after.target.y-g.after.anchor.y)))].join(', ')+' canvas units. The grading predicate uses the signs of the two coordinate differences. The visitor need not express a pixel amount.')
print('## Were the names available?')
print('Both intended labels are present as exact or case-folded SOP values on '+count(rows,r=>paired(offered(r).whole))+'/13 whole readings, and on at least one actual part in '+count(rows,r=>offered(r).parts.some(paired))+'/13. '+count(rows,r=>r.expected.identity==='created'&&offered(r).parts.some(p=>p.target==='exact'))+'/'+total+' new target labels appear exactly on a part. Existing nodes already have typed IDs whether named literally or described indirectly.')
print('For Own and Certified, every reported part reproduces the recorded perception digest including current channel index and offered values. The public Document arm omits internal hashes. Its value information comes from the matched Certified arm with the same request coordinates and observed part count. The lookup about one object and the placement can occur in different parts. Presence of both names proves neither the correct direction nor selection of either pointer.')
table(['Turn','Intended move','Parts','Both labels together','Repair112 Certified hints or visible new labels','Placement result'],
  runs.find(x=>x.release.stage==='repair112').rows.map(r=>{
    const e=r.expected,c=r.conditions.certified
    const args=c.places[0]?.args
    const detail=args?[args.target,args.relation,args.anchor].join(' / '):
      c.qualified.newLabels.length?c.qualified.newLabels.join(', '):'—'
    return [r.id,e.target+' '+e.relation+' '+e.anchor,c.available.parts.length,
      c.available.parts.some(paired)?'yes':'no',detail,c.places[0]?.binding??'not selected']
  }))
print('## Active typed training coverage')
print('These are mask-positive placement labels per scheduled pass. All stages start from the same order74 weights. Shared packs are counted once per stage. This table does not reconstruct earlier exposure inside the parent weights. A label is one supervised placement, and multiple placements can belong to one row. A sequence removes only find calls. Order, multiplicity and all other operations remain intact.')
table(['Training condition',...stages],[
  ['Placement labels',...data.map(a=>a.length)],
  ['Distinct training rows',...data.map(a=>new Set(a.map(r=>r.source+'/'+r.row)).size)],
  ...[
    ['Vertical including aliases',vertical],
    ['With an arrow',arrow],['Exactly two lookups in plan',two],
    ['Target created in this plan',r=>r.targetMode==='created'],
    ['Target created using node',created],
    ['Target created using node on board with edges',r=>created(r)&&edges(r)],
    ['Target renamed earlier in plan',r=>r.targetMode==='renamed'],
    ['New target via node with arrow and two lookups',r=>cross(r)&&two(r)],
    ['Same combination on board with prior edges',r=>cross(r)&&two(r)&&edges(r)],
    ['No transcript',r=>!r.context.speakers.length],
    ['Assistant opening only',r=>hasAssistant(r)&&!exchange(r)],
    ['Previous visitor and assistant',exchange],
    ['Board with edges',edges],
    ['Edges and prior assistant',r=>edges(r)&&hasAssistant(r)],
    ['Edges, prior visitor and assistant, several non-find commands',r=>edges(r)&&exchange(r)&&multiple(r)],
    ['Placements without a recorded parent ID',r=>!r.parent]
  ].map(([name,fn])=>[name,...data.map(a=>count(a,fn))])
])
const unique=(rows,f)=>[...new Set(rows.map(f))]
const combine=data.flat().filter(cross)
const prior=data.flat().filter(t=>edges(t)&&hasAssistant(t))
print('The new-node and arrow examples use '+unique(combine,t=>t.visible.join(' ')).join(' or ')+'. Their directions are '+unique(combine,t=>t.direction).join(', ')+'. They come from '+unique(combine,t=>t.source).join(', ')+'. The few examples with earlier edges and an assistant turn use '+unique(prior,t=>t.visible.join(' ')).join(' or ')+'. Missing parent IDs prevent counting independent families for all examples.')
print('## Which combinations are missing?')
print('Each training count is per active placement label. “Same origin” narrows a matching sequence to the same target origin. “Also relation” further requires the same exact relation constant. The last column requires the operation sequence with prior edges and a prior visitor/assistant exchange. These whole-message contrasts are coverage diagnostics. A policy may solve the request in several smaller circuits.')
for(const other of runs.slice(1))assert.deepEqual(other.rows.map(r=>r.training),rows.map(r=>r.training))
print('All three schedules give the same counts in the following columns.')
table(['Turn','Reference sequence','Sequence','Same origin','Also relation','Sequence with edges and history'],
  rows.map(({id,expected:e,training:t})=>[id,e.sequence.join(' '),t.sequence,t.sameTarget,t.sameTargetAndRelation,t.edgesAndExchange]))
print('## Interpretation and next experiment')
print('The policy omits placement in '+count(restored,r=>!r.places.length)+' of '+restored.length+' restored observations. On new targets the name or even the creation is often missing. When the policy does choose a placement, repeated IDs and swapped roles prevent correct execution. The typed controls show that the editor can express these directions and the evaluator can recognize them.')
print('A matched training experiment can vary existing connected boards, actual previous exchanges, placement before and after independent actions, multiple arrows, pronouns, renames and newly created targets. Vary target and anchor order independently from object creation order. Verify each authored plan and its committed state before fitting. Keep the current stories as visible development only and measure new families separately.')
print('## Limits and provenance')
print('The 13 turns are previously inspected examples. The same cases recur across releases. Counts of compatible plans cannot prove that a specific model error came from a particular training gap. The controls supply correct previous work, which can overstate live performance. Some older training records pin their trace rather than the original packed byte stream. The source inventory identifies those packs and records the currently read hashes.')
table(['Release','Archive SHA-256','Carry report SHA-256'],runs.map(({release:r})=>[r.name,r.source.weights,r.graded]))
print('Cases SHA-256 '+sha(casesBytes)+'. Inventory SHA-256 '+sha(inventory)+'. Report code SHA-256 '+code('report.mjs')+'.')
