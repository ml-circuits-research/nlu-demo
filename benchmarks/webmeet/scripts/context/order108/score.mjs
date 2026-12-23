// Offline score and paired comparison. This process neither opens a model
// nor invokes a reader. Both candidates must reference the same input bytes.
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {isDeepStrictEqual as same} from 'node:util'
import {grade} from './grade.mjs'
import {range,total,own,pins,hash,load,store,header,document,save,sha} from './io.mjs'

const [cache,current,dest,stop=total,before]=process.argv.slice(2)
assert(cache&&current&&dest&&new Set([cache,current,dest,...before?[before]:[]].map(p=>resolve(p))).size===(before?4:3))
const parts=range(0,1,stop)
const source={own:own(['score.mjs','io.mjs','grade.mjs','evidence.mjs','../decomposition90/grade.mjs']),
  dependencies:pins(['tools/simulation/count104/transaction.mjs','models/common/training/translate.mjs',
    'wireVMTools/common/wires.mjs','wireVMTools/common/parser.mjs'])}
const references={current:{},before:{}},packets=[],families=new Set(),ids=new Set()
const report={study:'order108',split:'development',allPackets:parts.length===total,source,references,packets,
  aggregate:{whole:{},bare:{},withoutAside:{},prior:{},paired:{},pairedBare:{}},assignment:null}
const increment=(obj,k,v=1)=>obj[k]=(obj[k]??0)+v
const flags=['available','invoked','observed','noModel','clean','exactBoard','success','complete','focusOK',
  'rawExact','operationOrder','acknowledged','hit','missed','ignored','changed','wrongDirection','wrongTarget',
  'wrongProperty','wrongValue','destructive','unrequested','extraRevision','attemptedWrongTarget','attemptedReverse',
  'attemptedDestructive','noCall','hasCorrection','hasLookup','failedLookup','lookupMissing','lookupConflict',
  'lookupAmbiguous','pointedAside','pointedValue','firstAside','firstValue','failedAside','failedValue',
  'subjectPointer','destinationPointer','pointerUnknown','asked','profileChanged','consent']
const numeric=['lookupCount','failedLookupCount','parts','calls','observedDecisions']
function count(group,key,row){
  const v=group[key]??={n:0,status:{}}
  v.n++
  increment(v.status,row.status)
  for(const k of flags)increment(v,k,Number(!!row[k]))
  for(const k of numeric)increment(v,k,row[k]??0)
}
function pair(group,key,a,b){
  const t=group[key]??={n:0,observed:0,excluded:0}
  t.n++
  if(!a.observed||!b.observed){t.excluded++;return}
  t.observed++
  for(const k of ['complete','success','exactBoard','rawExact','hit','missed','ignored','wrongTarget','wrongDirection',
    'unrequested','destructive','failedLookup','pointedAside','pointedValue','profileChanged','hasCorrection']){
    const q=t[k]??={before:0,after:0,both:0,beforeOnly:0,afterOnly:0,neither:0}
    q.before+=Number(!!a[k])
    q.after+=Number(!!b[k])
    q[a[k]?(b[k]?'both':'beforeOnly'):(b[k]?'afterOnly':'neither')]++
  }
}
const field=q=>q.includes('?')?'unknown':q
function keys(p,markers,writer){
  const {orderCell,kind,operation:op,goal}=p
  const result=['all',kind,kind+'/'+op,kind+'/writer/'+writer,
    kind+'/replay/'+(p.prior?.verified.whole?'passed':p.prior?.phase??'missing'),
    kind+'/input/'+p.readSource,kind+'/reference/'+goal.references[0].mode,
    kind+'/delivery/'+(markers.delivered?'asAssigned':'other')]
  for(const [basis,cell] of Object.entries({assigned:orderCell,authored:markers.writerCell,
    structural:markers.structuralCell,confirmed:markers.confirmedCell})){
    const label=basis+'/'+field(cell)
    result.push(kind+'/'+label,kind+'/'+op+'/'+label)
  }
  if(kind==='edit'&&!['arrow','grow','shrink'].includes(op)){
    result.push('typedCore','typedCore/assigned/'+orderCell,
      'typedCore/authored/'+field(markers.writerCell),'typedCore/confirmed/'+field(markers.confirmedCell),
      'typedCore/structural/'+field(markers.structuralCell))
  }
  return result
}
function actual(dir,index,input,which){
  if(!dir||!existsSync(header(dir,index,'actual')))return null
  const {meta,rows}=load(dir,index,'actual')
  assert.equal(meta.input,input)
  assert(meta.policy.actualPredictions&&!meta.policy.teacherForcing&&meta.policy.mode==='wireVSS')
  const id=sha(JSON.stringify(meta.policy))
  references[which][id]=meta.policy
  return {id,rows,proof:hash(header(dir,index,'actual'))}
}
for(const index of parts){
  const inputs=load(cache,index,'input'),labels=load(cache,index,'grade')
  assert.equal(inputs.meta.grade,labels.meta.raw)
  assert.equal(inputs.meta.split,'development')
  assert.equal(inputs.meta.n,labels.meta.n)
  const {plans,writerRegistry,reader,source:archive,tools,deps}=inputs.meta
  const assignment={plans,writerRegistry,reader,archive,tools,deps}
  report.assignment??=assignment
  assert.deepEqual(report.assignment,assignment)
  const input=hash(header(cache,index,'input')),label=hash(header(cache,index,'grade'))
  const after=actual(current,index,input,'current'),prior=actual(before,index,input,'before')
  for(const run of [prior,after])if(run)assert.equal(run.rows.length,inputs.rows.length)
  const writer=inputs.meta.campaign.split('rectangle108')[0]
  const rows=[]
  for(const [i,p] of labels.rows.entries()){
    const q=inputs.rows[i]
    assert.equal(q.id,p.id)
    assert(!ids.has(p.id))
    ids.add(p.id);families.add(p.family)
    const read=run=>{
      const r=run?.rows[i]
      if(r)assert.equal(r.id,p.id)
      const whole=grade(q,p,r)
      const bare=q.bare?grade(q,p,r,'bare'):null
      return {whole,bare}
    }
    const {whole,bare}=read(after),baseline=before?read(prior):null
    const aggregate=report.aggregate
    for(const k of keys(p,whole.markers,writer)){
      count(aggregate.whole,k,whole)
      if(bare){
        count(aggregate.bare,k,bare)
        pair(aggregate.withoutAside,k,whole,bare)
      }
      if(baseline){
        count(aggregate.prior,k,baseline.whole)
        pair(aggregate.paired,k,baseline.whole,whole)
        if(bare)pair(aggregate.pairedBare,k,baseline.bare,bare)
      }
    }
    const {id,family,kind,operation,orderCell,position,program}=p
    rows.push({id,family,kind,operation,orderCell,position,program,writer,whole,bare,baseline})
  }
  const proof={input,label,source,run:after?.proof??null,policy:after?.id??null,
    baseline:prior?.proof??null,baselinePolicy:prior?.id??null}
  const meta=store(dest,index,'score',proof,rows)
  packets.push({index,n:rows.length,proof:hash(header(dest,index,'score')),raw:meta.raw,
    current:after?.id??null,before:prior?.id??null})
}
report.n=ids.size
report.families=families.size
if(report.allPackets){
  assert.equal(report.n,2767)
  assert.equal(report.families,69)
  assert.equal(report.aggregate.whole.edit.n,2655)
  assert.equal(report.aggregate.whole.remark.n,112)
}
const variants=Object.values(references.current)
const initial=Object.values(references.before)
const settings=({weights,sidecar,stage,...r})=>r
report.oneCandidate=variants.length===1
report.matchedSettings=!!before&&report.oneCandidate&&initial.length===1&&same(settings(variants[0]),settings(initial[0]))
report.incompleteRun=packets.some(p=>!p.current||before&&!p.before)
const md=['# Rectangle108 development results','',
  'Writer requests are visible development data. These numbers do not describe a sealed test.',
  'Each row preserves its assigned position, including missing submissions and reader failures.',
  'Observed means that wireVSS made a decision and returned a final scene.',
  'Complete requires a clean observed result, exact scene, intended focus, no pending question,',
  'no profile change and no outstanding consent. An observation also needs an acknowledgement.','',
  'Current candidates '+variants.map(v=>v.stage+' / '+v.variant+' / '+v.weights).join(', '),'',
  'Before candidates '+(initial.map(v=>v.stage+' / '+v.variant+' / '+v.weights).join(', ')||'none'),'',
  'Matched settings '+report.matchedSettings+'. Missing run chunks '+report.incompleteRun+'.',
  'A change in settings or multiple runner signatures prevents a training-only attribution.','',
  '| Slice | Assigned | Observed | Board exact | Clean exact | Complete | Missed | Wrong target | Unrequested | Destructive | Failed lookup | Aside pointer | Value pointer |',
  '|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|']
const subset=['edit','typedCore','remark',...['assigned','authored','structural','confirmed'].flatMap(v=>
  ['O0','O1','V0','V1','unknown'].map(cell=>'edit/'+v+'/'+cell))]
for(const name of subset){
  const a=report.aggregate.whole[name]
  if(a)md.push('| '+[name,a.n,a.observed,a.exactBoard,a.success,a.complete,a.missed,a.wrongTarget,a.unrequested,
    a.destructive,a.failedLookup,a.pointedAside,a.pointedValue].join(' | ')+' |')
}
for(const [k,title] of [['paired','Before and after training'],['withoutAside','Full message and exact last part']]){
  const table=report.aggregate[k]
  if(!Object.keys(table).length)continue
  md.push('','## '+title,'',
    '| Slice | Paired | Excluded | Complete before | Complete after | Gained | Lost | New unwanted edits | Avoided unwanted edits |',
    '|---|---:|---:|---:|---:|---:|---:|---:|---:|')
  for(const name of subset){
    const a=table[name]
    if(a?.complete)md.push('| '+[name,a.observed,a.excluded,a.complete.before,a.complete.after,a.complete.afterOnly,
      a.complete.beforeOnly,a.unrequested.afterOnly,a.unrequested.beforeOnly].join(' | ')+' |')
  }
}
md.push('','## What could flatter these figures','',
  'Writer adherence and successful parsing can select easier inputs. A confirmed structural boundary',
  'does not establish that a human would call the first statement unrelated. Earlier stages may have',
  'used the same topic families. The paired tables omit cases without two observed outcomes.',
  'One family can supply many correlated requests. These counts establish no causal mechanism.','')
report.markdown=save(join(dest,'report.md'),md.join('\n'))
const digest=document(join(dest,'summary.json'),report)
console.log({n:report.n,digest,families:report.families,matchedSettings:report.matchedSettings,
  missingRuns:report.incompleteRun,oneCandidate:report.oneCandidate})
console.log(md.slice(12,23).join('\n'))
