// Offline analysis of public development archives. No prediction or tool replay.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs'
import {gunzipSync,gzipSync} from 'node:zlib'
import {inspect} from './align.mjs'

const web=new URL('../../../',import.meta.url)
const sha=b=>createHash('sha256').update(b).digest('hex')
const read=path=>readFileSync(new URL(path,web))
const lines=b=>b.toString().trimEnd().split('\n').map(JSON.parse)
const argv=process.argv.slice(2)
const persist=argv.includes('--write')
const report=argv.includes('--json')
const [stage,...variants]=argv.filter(x=>x!=='--write'&&x!=='--json')
assert(/^[a-z]+[0-9]+$/.test(stage)&&variants.length,'Expected stage and variants')
assert(variants.every(x=>/^[a-z]+[0-9]*$/.test(x)&&x!=='oracle'&&x!=='isolation91'))
const root='results/context/decomposition90/'+stage+'/'
const dest=new URL('results/context/execution99/'+stage+'/',web)
const files=Object.fromEntries(['audit.mjs','align.mjs','../decomposition90/grade.mjs','../visitor97/judgement.mjs',
  '../../../../../docs/drawing-outcomes.mjs','../../../../../../wireVM-webmeet/wireVMTools/common/parser.mjs']
  .map(path=>[path,sha(readFileSync(new URL(path,import.meta.url)))]))
const annotation=read('cases/context/visitor97/reading.jsonl')
const noteHash=sha(annotation)
assert.equal(noteHash,'7f389d86de12bedca7a520923af24545300ae89bc8463c980b8aab9412205058')
const notes=new Map(lines(annotation).map(row=>[row.id,row]))
assert.equal(notes.size,300)

const add=(o,k,n=1)=>{o[k]=(o[k]??0)+Number(n)}
function save(name,data){
  const path=new URL(name,dest)
  if(existsSync(path))assert.deepEqual(readFileSync(path),Buffer.from(data),name)
  else writeFileSync(path,data,{flag:'wx'})
}
function summary(rows){
  const messages={},goals={},capacity={},reasons={},intervals={},perKind={},writes={},receiptStatus={},calls={},loss={},lookup={},hints={}
  for(const row of rows){
    const hits=row.goals.filter(g=>g.hit),miss=row.goals.filter(g=>!g.hit)
    const steps=row.steps.flatMap(s=>s.calls)
    const find=steps.filter(s=>s.lookup)
    const hasFailedLookup=find.some(c=>!c.lookup.usable)
    const shortfall=row.goals.length-row.capacity.operation
    const attempts=row.events.filter(e=>e.type!=='lookupOnly')
    const reasonKeys=new Set(miss.map(g=>g.reason))
    for(const [k,v] of Object.entries({
      n:1,strict:row.strict,exactState:row.exact,unclean:!row.clean,uninvoked:!row.invoked,
      failure:row.failed,changed:row.changed,visitorCompatible:row.visitorCompatible,
      exactButUnclean:row.exact&&!row.clean,allGoalsMetButNotStrict:!miss.length&&!row.strict,
      missedAny:!!miss.length,multipleMisses:miss.length>1,missedAll:!!miss.length&&!hits.length,
      partialHits:!!hits.length&&!!miss.length,missedWithoutChange:!!miss.length&&!row.changed,
      tiedAssignments:row.alignments>1,uncertainMiss:reasonKeys.has('uncertainAlignment'),
      noEditAttempt:row.goals.length>0&&!attempts.length,
      fewerAttemptsThanGoals:row.capacity.attempted<row.goals.length,
      operationShortfall:shortfall>0,shortfallWithFailedLookup:shortfall>0&&hasFailedLookup,
      shortfallClean:shortfall>0&&row.clean,shortfallWithoutFailedLookup:shortfall>0&&!hasFailedLookup,
      dependencyAndEarlierMiss:miss.some(g=>g.failedBefore.length),
      unusableLookup:hasFailedLookup,unclaimedLookup:row.events.some(e=>e.type==='lookupOnly'),
      clarification:steps.some(c=>c.status==='question'||c.resolution?.decision==='ask'),
      wrongValues:!!row.wrongValues.length,unexpected:!!row.unexpected.length,
      material:row.collateral.material,dataLoss:row.collateral.dataLoss,
      missedAndUnexpected:!!miss.length&&!!row.unexpected.length,
      noEditRequestedChanged:!row.goals.length&&row.changed,
      unassignedChange:row.events.some(e=>e.committed&&row.unassigned.includes(e.position))
    }))add(messages,k,v)
    for(const [k,v] of Object.entries(row.collateral))if(Array.isArray(v))add(loss,k,v.length)
    for(const [key,n] of Object.entries(row.capacity))add(capacity,key,n)
    add(capacity,'shortfallWithFailedLookup',hasFailedLookup?shortfall:0)
    add(capacity,'shortfallWithoutFailedLookup',hasFailedLookup?0:shortfall)
    for(const [k,v] of Object.entries(row.bounds)){
      const item=intervals[k]??={min:0,max:0}
      item.min+=v.min
      item.max+=v.max
    }
    for(const g of row.goals){
      const kind=perKind[g.kind]??={requested:0,hits:0,misses:{}}
      kind.requested++
      if(g.hit)kind.hits++
      else add(kind.misses,g.reason)
      add(goals,'requested')
      add(goals,'hits',g.hit)
      add(goals,'missed',!g.hit)
      add(goals,'annotatedAmbiguous',g.ambiguous)
      add(goals,'dependent',g.after.length>0)
      add(goals,'dependentMiss',g.after.length>0&&!g.hit)
      add(goals,'earlierFailure',g.failedBefore.length>0)
      add(goals,'missAfterFailure',!g.hit&&g.failedBefore.length>0)
      add(goals,'missWithoutCreatedObject',!g.hit&&g.missingNewObject)
      add(goals,'hitWithoutUniqueExactReceipt',g.hit&&g.basis!=='committed')
      if(!g.hit)add(reasons,g.reason)
      if(g.hintComparison){
        const {proposed,applied,overrode,rule}=g.hintComparison
        const key=proposed?(applied?'both':'hintOnly'):(applied?'appliedOnly':'neither')
        for(const group of ['all',rule]){
          const item=hints[group]??={}
          add(item,key)
          add(item,'compared')
          if(overrode)add(item,'override.'+key)
        }
      }
    }
    for(const c of steps){
      add(calls,'receipts')
      add(calls,'emitted',!!c.args)
      add(calls,'repeatedRejections',!!c.repeatOf)
      add(calls,'resolutionOverride',!!c.resolution?.overrode)
      add(receiptStatus,c.status)
      if(c.lookup){
        add(lookup,c.status)
        add(lookup,'usable',!!c.lookup.usable)
        if(c.resolution?.guessed)add(lookup,'guessed')
        if(c.resolution?.overrode)add(lookup,'override.'+c.resolution.hint?.status+'To.'+c.status)
      }
    }
    for(const e of attempts){
      const group=writes[e.type]??={}
      add(group,e.status)
      if(e.committed){
        add(group,'committed')
        if(!e.view)add(group,'noUniqueView')
        if(row.unassigned.includes(e.position))add(group,'unassigned')
      }
    }
    add(calls,'runs',row.runs)
    add(calls,'decoderDecisions',row.steps.reduce((n,s)=>n+s.decisions,0))
  }
  for(const key of ['requested','hits','missed'])goals[key]??=0
  assert.equal(goals.requested,goals.hits+goals.missed)
  assert.equal(goals.missed,Object.values(reasons).reduce((a,n)=>a+n,0))
  return {messages,goals,capacity,reasons,intervals,perKind,loss,calls,receiptStatus,lookup,hints,writes}
}

const cohorts=new Map()
for(const variant of variants){
  const rows=[],groups={},sources={}
  for(const suite of ['independent','dependent','controls']){
    const path=root+variant+'/'+suite
    const metaBytes=read(path+'.json'),meta=JSON.parse(metaBytes)
    const archive=gunzipSync(read(path+'.jsonl.gz'))
    assert.equal(meta.raw,sha(archive))
    assert.equal(meta.stage,stage)
    assert.equal(meta.suite,suite)
    assert.equal(meta.variant,variant)
    assert.equal(meta.grader,files['../decomposition90/grade.mjs'])
    const cases=read('cases/context/decomposition90/'+suite+'.jsonl')
    assert.equal(sha(cases),meta.cases)
    const old=lines(archive)
    const cards=lines(cases)
    assert.equal(old.length,100)
    assert.equal(cards.length,old.length)
    const messages=old.map((r,i)=>{
      assert.equal(r.id,cards[i].id)
      assert.deepEqual(r.effects,cards[i].effects)
      assert.deepEqual(r.before.objects.map(o=>o.label),cards[i].board)
      assert.equal(r.success,!!(r.exact&&r.clean))
      const item=inspect(r,notes.get(r.id))
      item.suite=suite
      return item
    })
    const m=groups[suite]=summary(messages)
    assert.equal(m.messages.n,meta.n)
    assert.equal(m.messages.strict,meta.success)
    assert.equal(m.goals.hits,meta.achieved)
    assert.equal(m.goals.requested,meta.requested)
    assert.equal(m.messages.unexpected,meta.unexpected)
    assert.equal(m.calls.runs,meta.totalRuns)
    rows.push(...messages)
    sources[suite]={meta:sha(metaBytes),raw:meta.raw,cases:meta.cases,weights:meta.weights,reader:meta.reader,runner:meta.runner,
      readings:meta.readings,mode:meta.mode,rules:meta.rules,projector:meta.projector}
  }
  assert.equal(new Set(rows.map(r=>r.id)).size,300)
  assert.equal(new Set(Object.values(sources).map(s=>s.weights)).size,1)
  const cardinality={none:[],single:[],multiple:[]}
  const runCount={fewer:[],equal:[],more:[]}
  for(const r of rows){
    const n=r.goals.length
    cardinality[n===0?'none':n===1?'single':'multiple'].push(r)
    if(n)runCount[r.runs<n?'fewer':r.runs===n?'equal':'more'].push(r)
  }
  const summarize=groups=>Object.fromEntries(Object.entries(groups).map(([k,v])=>[k,summary(v)]))
  const raw=rows.map(r=>JSON.stringify(r)+'\n').join('')
  const all=summary(rows)
  const result={stage,variant,files,sources,annotation:noteHash,raw:sha(raw),all,groups,
    byNumberOfGoals:summarize(cardinality),runsComparedWithGoals:summarize(runCount)}
  if(persist){
    mkdirSync(dest,{recursive:true})
    save(variant+'.jsonl.gz',gzipSync(raw))
    save(variant+'.json',JSON.stringify(result,null,2)+'\n')
  }
  const u=all.capacity
  if(report)console.log(JSON.stringify(result))
  else console.log(stage,variant,'strict',all.messages.strict,'hits',all.goals.hits,
    'requested / any / op / committed / field / target / receipt',
    ...['requested','attempted','operation','committed','field','target','receipt'].map(k=>u[k]),
    'uncertain',all.reasons.uncertainAlignment??0,'unexpected',all.messages.unexpected)
  cohorts.set(variant,rows)
}

// Pair the same messages with the first variant. No comparisons across different goals.
const [first,...rest]=variants
for(const alternative of rest){
  const left=cohorts.get(first),right=cohorts.get(alternative)
  const changes=[]
  for(const [i,a] of left.entries()){
    const b=right[i]
    assert.equal(a.id,b.id)
    assert.deepEqual(a.goals.map(g=>[g.kind,g.id,g.name,g.value]),b.goals.map(g=>[g.kind,g.id,g.name,g.value]))
    const pair={id:a.id}
    for(const [key,f] of Object.entries({strict:r=>Number(r.strict),hits:r=>r.goals.filter(g=>g.hit).length,
      unexpected:r=>Number(!!r.unexpected.length),operation:r=>r.capacity.operation,committed:r=>r.capacity.committed,
      target:r=>r.capacity.target,receipt:r=>r.capacity.receipt,runs:r=>r.runs}))pair[key]=f(b)-f(a)
    if(Object.entries(pair).some(([k,v])=>k!=='id'&&v))changes.push(pair)
  }
  const counts={}
  for(const key of ['strict','hits','unexpected','operation','committed','target','receipt','runs']){
    const a=counts[key]={increase:0,decrease:0}
    for(const c of changes)if(c[key]>0)a.increase+=c[key]
    else a.decrease-=c[key]
  }
  const comparison={stage,first,alternative,counts,changes}
  if(persist)save(first+'-vs-'+alternative+'.json',JSON.stringify(comparison,null,2)+'\n')
  if(report)console.log(JSON.stringify(comparison))
  else console.log(first,'to',alternative,'strict +',counts.strict.increase,'-',counts.strict.decrease)
}
