// Grading happens in another process after inference. A frozen typed scene
// delta supplies the reference. No reference operation is executed here.
import assert from 'node:assert/strict'
import {isDeepStrictEqual as same} from 'node:util'
import {grade as visible} from '../decomposition90/grade.mjs'
import {locate,lookups} from './evidence.mjs'
import {sha} from './io.mjs'

const item=(s,id)=>s.objects.find(o=>o.id===id)
const directed=(s,from,to)=>s.objects.some(o=>o.kind==='edge'&&o.start===from&&o.end===to)
const properties=(a,b)=>[...new Set([...Object.keys(a),...Object.keys(b)])].filter(k=>!same(a[k],b[k]))
const removes=new Set(['tool.draw-clear','tool.draw-delete','tool.draw-remove','tool.draw-undo'])
const edits=new Set(['tool.draw-set','tool.draw-scale','tool.draw-rename'])

export function reference(input,p){
  const scene=input.scene
  assert.equal(sha(JSON.stringify(scene)),p.before)
  if(p.kind==='remark'){
    assert(!p.delta&&p.expectedFocus===input.focus)
    return {target:scene,wanted:[],properties:[]}
  }
  const d=p.delta
  assert(d?.after&&d.id===p.expectedFocus)
  const target={...scene,revision:scene.revision+1}
  const [a,b]=p.goal.references
  if(p.operation==='arrow'){
    assert(!d.before&&d.after.start===a.object&&d.after.end===b.object)
    assert(!directed(scene,a.object,b.object))
    target.objects=scene.objects.concat(d.after)
    target.serial=scene.serial+1
    return {target,wanted:[{kind:'arrow',id:a.object,to:b.object}],properties:[]}
  }
  assert.equal(d.id,a.object)
  assert.deepEqual(item(scene,d.id),d.before)
  target.objects=scene.objects.map(o=>o.id===d.id?d.after:o)
  const keys=properties(d.before,d.after)
  assert(keys.length)
  const kind=p.goal.action==='scale'?'size':p.goal.action
  const value=kind==='rename'?d.after.label:d.after[kind]
  return {target,wanted:[{kind,id:d.id,value}],properties:keys}
}

function mutations(before,actual,expected,p){
  const report=visible(before,actual,expected)
  const old=new Set(before.objects.map(o=>o.id))
  const removed=before.objects.filter(o=>item(actual,o.id)?.kind!==o.kind).map(o=>o.id)
  const altered=before.objects.filter(o=>!same(item(actual,o.id),o)).map(o=>o.id)
  const added=actual.objects.filter(o=>!old.has(o.id))
  const remark=p.kind==='remark'
  const arrow=!remark&&p.operation==='arrow'
  const [a,b]=p.goal.references.map(r=>r.object)
  const otherChanges=altered.filter(id=>remark||arrow||id!==a)
  const wrongEdges=added.filter(o=>o.kind==='edge'&&(!arrow||o.start!==a||o.end!==b))
  const wrongDirection=arrow&&wrongEdges.some(o=>o.start===b&&o.end===a)
  const wrongTarget=!remark&&(otherChanges.length>0||wrongEdges.length>0)
  const current=item(actual,a)
  const hit=remark?!report.changed:arrow?directed(actual,a,b):
    !!current&&expected.properties.every(k=>same(current[k],p.delta.after[k]))
  const targetChanges=!remark&&!arrow&&current?properties(item(before,a),current):[]
  const wrongProperty=targetChanges.some(k=>!expected.properties.includes(k))
  const wrongValue=targetChanges.some(k=>expected.properties.includes(k)&&!same(current[k],p.delta.after[k]))
  const destructive=removed.length>0||actual.bars.length<before.bars.length
  const unexpected=report.unexpected.length>0||wrongProperty||otherChanges.length>0||
    removed.length>0||wrongEdges.length>0||added.length>Number(arrow)||remark&&report.changed
  return {exactBoard:report.exact,changed:report.changed,hit,missed:!remark&&!hit,
    ignored:!remark&&!report.changed,wrongDirection,wrongTarget,wrongProperty,wrongValue,
    destructive,unrequested:unexpected,extraRevision:actual.revision>expected.target.revision,
    detail:{altered,removed,added:added.map(o=>o.id),unexpected:report.unexpected,
      wrongValues:report.wrongValues,visibleHits:report.hits}}
}

function trace(r,p,reading,markers){
  const steps=r.steps??[]
  const calls=steps.flatMap(s=>s.calls)
  const receipts=steps.flatMap(s=>s.receipts??[])
  const pointers=lookups(reading,r,markers)
  const edit=p.kind==='edit',arrow=edit&&p.operation==='arrow'
  const [a,b]=p.goal.references.map(r=>r.object)
  const matches=calls.filter(c=>c.type==='tool.draw-arrow')
  const targetAttempts=calls.filter(c=>edits.has(c.type))
  const attemptedWrongTarget=edit&&(targetAttempts.some(c=>arrow||c.args.target!==a)||
    matches.some(c=>!arrow||c.args.from!==a||c.args.to!==b))
  const attemptedReverse=arrow&&matches.some(c=>c.args.from===b&&c.args.to===a)
  const raw=calls.map(({type,args})=>({type,args}))
  const failed=pointers.filter(q=>q.failed)
  const source=(group,label)=>group.some(q=>q.origin===label)
  const value=q=>edit&&!arrow&&source(q,'value')
  return {rawExact:same(raw,p.expectedCalls),operationOrder:same(raw.map(c=>c.type),p.expectedCalls.map(c=>c.type)),
    attemptedWrongTarget,attemptedReverse,attemptedDestructive:calls.some(c=>removes.has(c.type)),
    noCall:!calls.length,calls:calls.length,parts:steps.length,hasCorrection:receipts.some(t=>t.resolution?.overrode),
    failedLookup:!!failed.length,lookupCount:pointers.length,failedLookupCount:failed.length,
    lookupMissing:pointers.some(q=>q.status==='missing'),lookupConflict:pointers.some(q=>q.status==='conflict'),
    lookupAmbiguous:pointers.some(q=>q.status==='ambiguous'),hasLookup:!!pointers.length,
    pointedAside:source(pointers,'aside'),pointedValue:value(pointers),
    firstAside:pointers[0]?.origin==='aside',firstValue:value(pointers.slice(0,1)),
    failedAside:source(failed,'aside'),failedValue:value(failed),
    subjectPointer:source(pointers,'subject'),destinationPointer:arrow&&source(pointers,'value'),
    pointerUnknown:pointers.some(q=>['unknownBoundary','unmapped','ambiguous','mixed'].includes(q.origin)),
    asked:receipts.some(t=>t.resolution?.decision==='ask')||!!r.pending,
    acknowledged:calls.some(c=>c.type==='tool.dialog-reply'&&c.args.choice==='speech.ack'),
    profileChanged:!!r.profile,consent:!!r.consent,pointers}
}

export function grade(input,p,actual,variant='whole'){
  const bare=variant==='bare'
  const reading=input[variant]
  const r=actual?.[variant]
  const who=bare?{...p,message:{body:p.message.body,aside:null}}:p
  const markers=locate(who,reading,bare?null:input.bare)
  const status=(!bare&&p.message.missing)||(!reading?.syntax?'readingError':
    !r?'missingRun':r.failure?r.reason:!r.invoked?'notInvoked':!r.scene?'missingScene':'observed')
  const counts={available:!!reading?.syntax,invoked:!!r?.invoked,clean:!!r?.clean,
    observed:status==='observed',noModel:!r?.invoked,success:false,complete:false}
  if(status!=='observed')return {status,markers,...counts,error:r?.failure??r?.error??reading?.error}
  const expected=reference(input,p)
  const result=mutations(input.scene,r.scene,expected,p)
  const calls=trace(r,p,reading,markers)
  const success=result.exactBoard&&r.clean
  const focusOK=p.expectedFocus===r.focus
  const complete=success&&focusOK&&!calls.profileChanged&&!calls.consent&&!calls.asked&&
    (p.kind==='edit'||calls.acknowledged)
  return {status,markers,...counts,...result,...calls,success,focusOK,complete,ms:r.ms,observedDecisions:r.observed}
}
