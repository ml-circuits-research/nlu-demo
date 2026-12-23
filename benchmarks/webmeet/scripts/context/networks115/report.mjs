const line=a=>'| '+a.join(' | ')+' |'
const head=a=>[line(a),line(['---',...Array(a.length-1).fill('---:')])]
const show=v=>v?[v.mode,v.stage,v.variant,v.weights].join(' · '):'none'
const keys=['all','edit','noEdit',...['blank','newNetwork','missingStart','missingEnd','existing','remark']
  .map(k=>'setup/'+k),...Array.from({length:12},(_,i)=>'edits/'+i),'edit/teacher/passed','edit/teacher/failed']
const slice=(table,fn)=>keys.filter(k=>table[k]).map(k=>line([k,...fn(table[k])]))
const amount=(hits,expected)=>expected?hits+'/'+expected:'–'
export function markdown(r){
  const g=r.current,all=g.all
  const metrics=r.paired
  const body=['# Creating directed networks from a single visitor message','',
    'These are visible paths100 development assignments. Each scene starts independently. The visitor message is intact, with only the writer annotation removed. The policy receives the current board, focus and SOP reading. No reference, author split, expected call or annotated part is supplied.','',
    ...Object.values(r.policies.current).map(p=>'- Current '+show(p)),
    ...Object.values(r.policies.before).map(p=>'- Earlier '+show(p)),
    '- Coverage '+r.packets.length+'/100 packets, '+r.families+' families, '+r.assigned+' assignments.',
    '- Whole-message status '+JSON.stringify(all.status)+'.',
    '- One current policy signature '+r.oneCurrent+'. Missing packets of predictions '+r.incomplete+'.',
    '- Paired settings and source differences are listed in summary.json.','',
    '## Outcomes per request','',
    ...head(['Group','Assigned','Observed','Goals met','Semantic board','Clean semantic','Exact board','Strict with focus','Clean strict','Unasked','Loss','Question','Confirmation']),
    ...slice(g,v=>[v.assigned,v.observed,v.hit,v.semantic,v.completeSemantic,v.exactBoard,v.strict,
      v.completeStrict,v.unasked,v.lost,v.question,v.prompted]),
    '',
    'Goals met counts all requested new names, directed connections and explicit styles. A no-edit request must preserve the full board. Semantic board also preserves old IDs and attributes and disallows extra nodes, arrows and unasked changes. Automatic placement and insertion order of new elements are free. The strict measure compares the entire board including IDs, stored order, geometry, counters and revision, then exact focus.','',
    'Clean outcomes also require all decisions, no partial execution or error, no pending question, no profile observations or confirmation, and a recorded acknowledgement for a no-edit remark. The gate is replayed independently. Main board scores refer to the original private proposal.','',
    '## Requested effects on observed scenes','',
    ...head(['Group','Named nodes','Directed arrows','Styles','No endpoint','Both present but missed','Reversed','Extra nodes','Extra arrows','Lost objects','Remaining lost requests after refusal']),
    ...slice(g,v=>[amount(v.nodeHits,v.observedNodes),amount(v.arrowHits,v.observedArrows),
      amount(v.styleHits,v.observedStyles),v.missingEndpoint,v.missedWithBothPresent,
      v.reverse,v.extraNodes,v.extraArrows,v.lostObjects,v.lossAfterRefusal]),
    '',
    'A connection needs both endpoint labels in order. At least one endpoint is absent in the “No endpoint” column. A reverse is a subset of misses. Missing submissions and failed readings remain in assigned totals. The numerical effect denominators here cover only returned scenes. Assigned effect denominators are in summary.json.','']
  if(Object.keys(metrics).length){
    body.push('## Same observed requests in both runs','',
      ...head(['Group','Paired','Excluded','Clean semantic before','After','Gained','Lost','New unasked','Avoided unasked','New losses','Avoided losses']),
      ...slice(metrics,v=>{
        const a=v.completeSemantic
        return a?[v.paired,v.unpaired,a.both+a.beforeOnly,a.both+a.afterOnly,a.afterOnly,a.beforeOnly,
          v.unasked.afterOnly,v.unasked.beforeOnly,v.lost.afterOnly,v.lost.beforeOnly]:[0,v.unpaired,...Array(8).fill('–')]
      }),'')
  }
  body.push('## What could flatter these results','',
    'Authors wrote from assigned plans. Similar words and topics can occur in other collections. A writer can omit a goal or phrase it differently. A missing answer from a writer, reader or runtime can make an observed-only rate look better. These requests share families. The scores do not estimate generalization to a sealed population.','',
    'The table counts effects and board differences, with typed questions and confirmation events separate. A correct diagram can follow a different plan. Partial policy decisions, failed attempts and temporary changes remain in the raw predictions. No counterfactual refusal or teacher execution contributes a correct policy answer.','')
  return body.join('\n')
}
