// Denominators never depend on the candidate. Only the explicitly labelled
// incoming-state and circuit breakdowns use different candidate populations.
import assert from 'node:assert/strict'

export const stages=['sketch127','rounds131']
const [a,b]=stages
const conversationFlags=['available','observed','clean','opening','followups','bothHit','bothLocal',
  'strict','completeStrict','finalContent','finalBoard','finalStrict','cleanFinal','recovery',
  'unasked','lost','attemptedLoss','blocked','prompted','question','trained']
const turnFlags=['available','returned','invoked','observed','complete','clean','blocked','prompted',
  'consent','partial','interrupted','cancelled','failed','pending','question','profileChanged',
  'profileQuestion','refusedLookup','corrected','trained','teacherPhysical','rawExact','operationOrder',
  'attemptedLoss','preventedLoss','attemptedUnasked','attemptedHit','attemptedStrict','touched',
  'hit','local','localFocus','localWithFocus','lost','unasked','missing',
  'content','coordinates','exactBoard','strict','completeStrict']
const turnTotals=['receipts','refused','withoutReceipt','calls','decisions','parts','regions',
  'failedParts','proposedExchanges','adoptedExchanges','attemptedObjects','attemptedBars','requested','achieved']
const effectTotals=['extraNodes','extraArrows','missingArrows','missingEndpoint','reverse','newReversals',
  'lostObjects','lostBars','unrelated','layout','bars','nodes','arrows','styles','nodeHits','arrowHits','styleHits']
const add=(ob,k,v=1)=>{ob[k]=(ob[k]??0)+Number(v)}
const collect=(row,x,fields)=>{for(const k of fields)add(row,k,x[k]??0)}

function cumulative(table,key,item,fields){
  const g=table[key]??={assigned:0,[a]:{},[b]:{},paired:{}}
  g.assigned++
  for(const stage of stages)collect(g[stage],item[stage],fields)
  return g
}
function compare(g,item,fields){
  for(const k of fields){
    const c=g.paired[k]??={both:0,beforeOnly:0,afterOnly:0,neither:0}
    add(c,item[a][k]?(item[b][k]?'both':'beforeOnly'):(item[b][k]?'afterOnly':'neither'))
    assert.equal(c.both+c.beforeOnly,g[a][k])
    assert.equal(c.both+c.afterOnly,g[b][k])
  }
}
function conversation(table,key,item){
  const g=cumulative(table,key,item,conversationFlags)
  for(const stage of stages)add(g[stage].firstMiss??={},item[stage].firstMiss??'none')
  compare(g,item,['completeStrict','opening','followups','bothLocal','finalBoard','cleanFinal',
    'lost','unasked','blocked'])
}
function trials(table,key,item){
  const g=cumulative(table,key,item,turnFlags)
  for(const stage of stages){
    const v=g[stage],t=item[stage]
    add(v.status??={},t.status)
    collect(v,t,turnTotals)
    collect(v,t.effect,effectTotals)
    add(v,'incomingExact',t.incoming.strict)
    add(v,'incomingContent',t.incoming.content)
    add(v,'incomingFocus',t.incoming.logicalFocus)
    add(v,'nameCollisions',t.effect.collisions.length)
    add(v,'missingObjects',t.effect.absent.length)
    add(v,'requiredObjects',t.effect.required.length)
    add(v,'refusedAny',t.refused>0)
    add(v,'unavailableBoardMatch',!t.available&&t.adopted.strict)
  }
  compare(g,item,['completeStrict','exactBoard','content','hit','local','unasked','lost','blocked'])
}
function onOwnBoard(table,t){
  const g=table??{}
  const keys=['all','turn/'+t.turn,'incoming/'+(t.incoming.strict?'strict':
    t.incoming.exactBoard?'boardOnly':t.incoming.content?'contentOnly':'different'),
    'operands/'+(t.missing?'absent':'present'),
    'precedingFocus/'+(t.incoming.logicalFocus?'matched':'different')]
  if(t.pronoun)keys.push('focusReference/'+(t.incoming.logicalFocus?'matched':'different'))
  for(const key of keys){
    const group=g[key]??={}
    add(group,'assigned')
    collect(group,t,['available','observed','missing','clean','hit','local','strict','completeStrict',
      'content','unasked','lost','blocked','requested','achieved'])
  }
  return g
}
function physical(index,stage,t){
  const region=t.followup?'followup':'opening'
  const bins=index[stage]??={}
  for(const p of t.exposure){
    const key=region+'/'+(p.whole?'whole':'split')
    const g=bins[key]??={}
    add(g,'prefixes')
    add(g,'prior',p.prior>0)
    add(g,'additional',p.additional>0)
    add(g,'trained',p.trained)
    add(g,'priorOccurrences',p.prior)
    add(g,'additionalOccurrences',p.additional)
    add(g,'comparedWithTeacher',p.teacherMatch!==null)
    add(g,'equalToTeacher',p.teacherMatch===true)
    if(p.prior||p.additional)index.hits.push({stage,uid:t.uid,shared:t.shared,...p})
  }
}

function categories(label){
  return ['writer/'+label.writer,'openingWriter/'+label.openingWriter,
    'size/'+label.context.size,'topology/'+label.context.opening,
    ...Object.entries(label.spec).map(([k,v])=>k+'/'+v)]
}

function effect(table,arm){
  const changes=Object.fromEntries(stages.map(s=>[s,arm[s].effect.changes]))
  assert.equal(changes[a].length,changes[b].length)
  for(const [i,c] of changes[a].entries()){
    const op=c.field??c.op
    const other=changes[b][i]
    assert.equal(op,other.field??other.op)
    for(const key of ['all','op/'+op,'turn/'+arm[a].turn,'turn/'+arm[a].turn+'/'+op]){
      const item={}
      for(const s of stages){
        const e=changes[s][i],t=arm[s]
        item[s]={available:t.available,hit:t.observed&&!t.blocked&&e.hit,
          missing:e.unavailable.length>0,elsewhere:!!e.matchedElsewhere,blocked:t.blocked,
          cleanHit:t.clean&&e.hit}
      }
      const g=cumulative(table,key,item,['available','hit','missing','elsewhere','blocked','cleanHit'])
      for(const s of stages){
        const t=arm[s],reason=!t.observed?t.status==='returned'?'notInvoked':t.status:
          t.blocked?'blocked':changes[s][i].reason
        add(g[s].reason??={},reason)
      }
      compare(g,item,['hit','cleanHit'])
    }
  }
}

export function summarize(){
  const conversations={},turns={},incoming={},edits={},physicalInputs={hits:[]}
  const seen=new Set(),phrases={}
  function addCase(label,data){
    assert(!seen.has(label.id))
    seen.add(label.id)
    const tags=categories(label)
    for(const key of ['all','lexical/'+(label.shared?'shared':'other'),
      'teacher/'+(label.verified.second?'both':label.verified.first?'first':'neither'),
      'family/'+label.family,...tags])conversation(conversations,key,data)
    for(const i of [0,1,2]){
      const arm=Object.fromEntries(stages.map(s=>[s,data[s].turns[i]]))
      const t=arm[a]
      assert.equal(t.uid,arm[b].uid)
      assert.equal(t.requested,arm[b].requested)
      const groups=['all','turn/'+i]
      if(i){
        groups.push('followup','assigned/'+(t.placement?'placement':'companion'),
          'pronoun/'+t.pronoun,'shared/'+t.shared,'teacher/'+t.teacher,'reader/'+t.via,...tags)
        if(t.shared){
          assert(i===2&&label.shared&&t.phrase)
          ;(phrases[t.phrase]??=[]).push(t.uid)
          groups.push('phrase/'+t.phrase)
        }
        effect(edits,arm)
        for(const stage of stages)incoming[stage]=onOwnBoard(incoming[stage],arm[stage])
      }
      for(const key of groups)trials(turns,key,arm)
      for(const stage of stages)physical(physicalInputs,stage,arm[stage])
    }
  }
  function finish(full){
    assert.equal(turns.all.assigned,3*conversations.all.assigned)
    assert.equal(turns.followup.assigned,2*conversations.all.assigned)
    for(const stage of stages){
      assert.equal(conversations.all[stage].opening,turns['turn/0'][stage].completeStrict)
      assert.equal(conversations.all[stage].cleanFinal,turns['turn/2'][stage].completeStrict)
      assert.equal(conversations.all[stage].cleanFinal,
        conversations.all[stage].recovery+conversations.all[stage].completeStrict)
      assert.equal(edits.all[stage].hit,turns.followup[stage].achieved)
      assert.equal(edits.all.assigned,turns.followup[stage].requested)
      assert.equal(incoming[stage].all.assigned,turns.followup.assigned)
      if(full)assert.equal(turns.all[stage].available,4123)
    }
    if(full){
      assert.equal(conversations.all.assigned,1384)
      assert.equal(turns.all.assigned,4152)
      assert.equal(edits.all.assigned,5850)
      assert.equal(Object.keys(phrases).length,14)
      assert.equal(turns['shared/true'].assigned,23)
      assert.equal(conversations['lexical/shared'].assigned,23)
    }
    return {conversations,turns,edits,incoming,phrases,physicalInputs}
  }
  return {addCase,finish}
}
