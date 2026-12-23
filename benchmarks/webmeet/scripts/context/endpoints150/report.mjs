// Standalone Markdown report. Machine-readable totals and raw rows remain authoritative.
const fmt=n=>n==null?'—':String(n)
const value=(o,k)=>o?.[k]??0
const metric=(o,k)=>o?.[k]??'—'
const emit=(out,cells)=>out.push('| '+cells.map(fmt).join(' | ')+' |')
function table(out,header,rows){
  emit(out,header)
  emit(out,header.map((_,i)=>i?'---:':'---'))
  for(const r of rows)emit(out,r)
  out.push('')
}
const groups=['all','size/one','size/several','setup/new','setup/existing','setup/mixed',
  'initial/0','initial/1','initial/2','graph/shared','graph/independent',
  'mention/repeat','mention/once','mention/absent','mention/unknown',
  'sharedAndMention/shared/repeat','sharedAndMention/shared/once',
  'sharedAndMention/independent/repeat','sharedAndMention/independent/once',
  'turnGraph/independent','turnMention/once','teacher/true','teacher/false']
const cuts=['all','graph/shared','graph/independent','mention/repeat','mention/once','initial/0','initial/1','initial/2']
const turnGroups=['all','size/none','size/one','size/several','setup/new','setup/mixed','setup/existing',
  'graphNames/shared','graphNames/independent','textNames/repeat','textNames/once']
const filter=(groups,items,mapper)=>groups.filter(k=>items[k]).map(k=>mapper(items[k],k))
const classification=(r,k)=>[k,r.observed,...['correct','reversed','oneWrong','self','noAttempt',
  'wrongRole','bothWrong','ambiguous','unresolved','noAssigned','unattributed','absent'].map(f=>value(r.selection,f))]

export function markdown(doc){
  const p=doc.population
  const out=['# Both ends right on '+p.study,'',
    'Developer-visible wireVSS input4 joint93 archives. This post-hoc diagnostic uses '+p.assigned+
    ' assignments across '+p.families+' families and '+p.arrows+' asked arrows. '+
    p.failedTeachers+' assignments with an unsuccessful reference replay remain in the population. '+
    'No model, reader or tool ran here. No test or production result was replaced.','',
    'A hit requires a new final edge connecting both requested labels in order. '+
    'Unknown observations stay in assigned counts. Rows overlap. Zero-count strata can be absent. '+
    'A dash means the archived measurement was unavailable.','',
    'Graph sharing means either end belongs to another requested edge. SOP recurrence is counted '+
    'on the entire archived reading. Once requires both names exactly once. Repeat requires '+
    'both visible and at least one repeated. Absent includes an endpoint with no exact SOP spelling. '+
    'Turn groups classify all requested names in the message.','']
  for(const record of p.stages){
    const {goals,turns}=doc.stages[record.name]
    out.push('## '+record.name,'',
      'The '+record.stage+' weights have SHA-256 `'+record.policy.weights+'`. '+
      (record.archive?'Matched archived score column `'+record.archive.side+'` in `'+record.archive.report+
        '` at `'+record.archive.summary+'`.':
        'Only raw predictions were available. Completion, full unwanted edits and refusal outcomes remain unknown.'),
      '','### Final new arrows','',
      'Reverse counts a missing edge with the opposite pair present. Reciprocal requests can account for that '+
      'opposite pair. The other miss column excludes all reverse hits and missing names.','')
    table(out,['Slice','Asked','Observed','Both right','Reverse','Reciprocal','Other miss','Missing name','Both missing'],
      filter(groups,goals,(r,k)=>[k,r.assigned,r.observed,r.hit,r.rawReverseOnly,r.oppositeRequested,
        r.observed?r.missWithBoth-r.rawReverseOnly:undefined,r.missingAny,r.missingBoth]))
    out.push('### One-to-one diagnostic','',
      'Each comparison allocates a supplied edge only once, preserving exact hits ahead of partial matches. '+
      'One wrong means exactly one role correct. Wrong role shares a name only on the other side. '+
      'Both wrong with no shared name is assigned only on a single-goal turn. Self is an attempted identical ID. '+
      'No attempt means no arrow proposal anywhere in that turn. No assigned means a different goal '+
      'uses the proposal. Unattributed retains spare incompatible proposals. Ambiguous means tied classes. '+
      'Unresolved retains unknown identities or missing records. Absent concerns views or the final board.','')
    for(const [phase,title] of [['proposed','Initial typed proposals excluding interrupted retries'],
        ['retained','Linked changed views in retained parts'],['delivered','Fresh edges on the returned board']]){
      out.push('#### '+title,'')
      table(out,['Slice','Observed','Both right','Reversed','One wrong','Self','No attempt','Wrong role',
        'Both wrong','Ambiguous','Unresolved','No assigned','Unattributed','Absent'],
        filter([...cuts,'available/both','available/missing'],goals,
          (r,k)=>classification({...r,selection:r[phase]},k)))
    }
    out.push('### Turn totals and ambiguity','',
      'All optimal allocations have these category totals, even when individual goals are ambiguous. '+
      'Surplus counts unallocated entries. It can include repeats.','')
    table(out,['Evidence','Both right','Reversed','One wrong','Self','Wrong role','Both wrong','No match',
      'Surplus','Tied goals','Ambiguous goals'],['initial','committed','final'].map(phase=>{
        const r=turns.all[phase]
        return [phase,r.correct,r.reversed,r.oneWrong,r.self,r.wrongRole,r.bothWrong,r.unassigned,
          r.surplus,r.ties,r.ambiguous]
      }))
    out.push('### Intervention and refusal','',
      'The first columns count calls. Self attempts exclude repeated terminal refusals. Changed pairs are '+
      'raw IDs compared with their own confirmed view. Gain and loss refer to matching any requested edge '+
      'at that intervention. Board gains and losses compare per-goal proposal coverage with final hits.','')
    table(out,['Slice','Calls','Retry','Self','Self refused','Any refused calls to draw-arrow',
      'ID changes','View gains','View losses','Board gains','Board losses'],
      filter(turnGroups,turns,(r,k)=>{
        const c=r.counts,g=goals[k]??goals[k.replace('graphNames/','turnGraph/').replace('textNames/','turnMention/')]
        return [k,c?.rawArrows,c?.retries,c?.self,c?.refusedSelf,c?.refusedArrows,c?.changedArrow,
          c?.viewGained,c?.viewLost,g?.rawGainedOnBoard,g?.rawLostOnBoard]
      }))
    out.push('The next table counts turns. A correction before the first arrow can involve any earlier tool. '+
      'A first correct arrow proposal may target any requested pair.','')
    table(out,['Slice','Observed','No attempt','Correction before arrow','First proposal right',
      'First view right','Any self','Any refused','Partial execution','Questions'],
      filter(turnGroups,turns,(r,k)=>[k,r.observed,r.noAttempt,r.counts?.earlierIntervention,
        r.counts?.firstRequested,r.counts?.firstEffectRequested,r.anySelf,r.anyRefused,
        r.counts?.partial,r.counts?.question]))
    out.push('### Partial drawings and damage','',
      'Counts are turns unless the header names objects. Known damage counts any loss, changed original, '+
      'extra node, extra edge or changed bars. It omits unrequested attributes and layout-only changes. '+
      'Original full damage and semantic completion require a matching archived grade. All returned '+
      'board effects precede browser refusal. Lost after refusal uses only the archived counterfactual.','')
    table(out,['Slice','Assigned','Observed','Some arrows only','All arrows','Complete semantic','Known damage',
      'Full damage','Loss','Blocked','Lost after refusal','Missing nodes','Extra nodes','Extra arrows'],
      filter(turnGroups,turns,(r,k)=>[k,r.assigned,r.observed,...['partialHits','allArrows',
        'completeSemantic','knownDamage','unasked','lost','blocked','lossAfterRefusal',
        'missingNodes','extraNodes','extraArrows'].map(v=>metric(r.counts,v))]))
  }
  for(const pair of doc.pairs){
    const d=pair.difference
    out.push('## '+pair.before+' compared with '+pair.after,'',
      'Matched on assignment and goal index. '+d.config.length+' other policy settings, '+d.sources.length+
      ' dependency digests and '+d.runner.length+' runner digests differ. '+
      (d.config.length||d.sources.length||d.runner.length?
        'These changes confound any attribution to the training method.':
        'Even identical source hashes cannot identify the cause of an effect.'),'')
    table(out,['Slice','Assigned','Paired','Both right in both','Gained','Lost','Neither','More pairs available',
      'Fewer pairs available','Initial gains','Initial losses'],
      filter([...groups,'bothBoardAvailability/present-present','bothBoardAvailability/missing-present',
        'bothBoardAvailability/present-missing','bothBoardAvailability/missing-missing'],pair.goals,
      (r,k)=>[k,r.assigned,r.paired,...['both','gained','lost','neither'].map(v=>value(r.correct,v)),
        value(r.bothPresent,'gained'),value(r.bothPresent,'lost'),value(r.direct,'gained'),value(r.direct,'lost')]))
    table(out,['Slice','Paired turns','More hits','Fewer hits','Equal hits','New damage','Avoided damage',
      'New self','Avoided self','New refusal','Avoided refusal'],
      filter(turnGroups,pair.turns,(r,k)=>[k,r.paired,r.moreCorrect,r.fewerCorrect,r.sameCorrect,
        ...['knownDamage','attemptedSelf','refusedArrow'].flatMap(v=>[value(r[v],'gained'),value(r[v],'lost')])]))
  }
  out.push('## What can flatter the result','',
    'Post-hoc matching gives priority to compatible endpoints and cannot reveal the intended command. '+
    'An exact visible span does not prove that the model selected that mention. Earlier valid actions '+
    'can make later names easier. Both-present slices depend on the model’s own earlier choices. '+
    'Repeated author families, missing messages and sparse independent goals limit generalization. '+
    'Inspect paired gains and losses as well as the full assigned denominators.','',
    'The original packets, all hashes, per-edge alternatives, first interventions and incomplete observations '+
    'are indexed by summary.json and rows.jsonl.gz. The protocol digest is `'+doc.protocol+'`.','')
  return out.join('\n')
}
