// Add counts only. Keep the reference denominators on unobserved assignments.
const flags=['available','invoked','observed','clean','partial','failed','unasked','lost','originalChanged',
  'extraObjects','layout','bars','extraRevision','allNodes','allArrows','allStyles','unchanged','hit',
  'semantic','coordinates','exactBoard','focusOK','logicalFocus','strict','completeSemantic','completeStrict',
  'rawExact','operationOrder','pending','question','issued','askedToResolve','clarification','profileQuestion',
  'profileChanged','acknowledged','prompted','blocked','lossAfterRefusal','failedLookup','corrected']
const totals=['calls','parts','decisions','refusedCalls','proposedDeletes','nodeHits','arrowHits','styleHits',
  'lostObjects','lostBars','lostNodes','lostEdges','changedObjects','extraNodes','extraArrows',
  'missingEndpoint','reverse','missedWithBothPresent']
const bump=(o,k,n=1)=>o[k]=(o[k]??0)+n
export function keys(p,writer){
  const k=p.kind,group=k==='remark'?'noEdit':'edit'
  const setup='setup/'+k
  return ['all',group,setup,'edits/'+p.edits,setup+'/edits/'+p.edits,
    'calls/'+p.expectedCalls.length,'parts/'+p.parts,group+'/writer/'+writer,
    group+'/layout/'+p.layout,group+'/graph/'+p.graph,group+'/traversal/'+p.traversal,
    group+'/teacher/'+(p.teacher.whole?'passed':'failed'),group+'/input/'+p.via,
    group+'/nodes/'+p.nodes.length,group+'/arrows/'+p.arrows.length,
    group+'/style/'+(p.styles[0]?.property??'none')]
}

export function count(table,key,p,x){
  const v=table[key]??={assigned:0,status:{}}
  v.assigned++
  bump(v.status,x.status)
  for(const k of flags)bump(v,k,Number(!!x[k]))
  for(const k of totals)bump(v,k,x[k]??0)
  for(const [k,items] of [['Nodes',p.nodes],['Arrows',p.arrows],['Styles',p.styles]]){
    bump(v,'assigned'+k,items.length)
    bump(v,'observed'+k,x.observed?items.length:0)
    bump(v,'requestsWith'+k,Number(items.length>0))
  }
  bump(v,'assignedEdits',p.edits)
  bump(v,'teacherFailed',Number(!p.teacher.whole))
  bump(v,'partMismatch',Number(p.partMismatch))
  bump(v,'anyPotentialDeletion',Number(x.proposedDeletes>0))
}

export function pair(table,key,before,after){
  const t=table[key]??={assigned:0,paired:0,unpaired:0}
  t.assigned++
  if(!before.observed||!after.observed){t.unpaired++;return}
  t.paired++
  for(const k of ['clean','hit','semantic','strict','completeSemantic','completeStrict','allNodes','allArrows',
    'unasked','lost','question','prompted']){
    const row=t[k]??={both:0,beforeOnly:0,afterOnly:0,neither:0}
    bump(row,before[k]?(after[k]?'both':'beforeOnly'):(after[k]?'afterOnly':'neither'))
  }
  for(const key of ['node','arrow','style']){
    const row=t[key]??={both:0,beforeOnly:0,afterOnly:0,neither:0}
    const a=before.detail[key],b=after.detail[key]
    for(let i=0;i<a.length;i++)bump(row,a[i]?(b[i]?'both':'beforeOnly'):(b[i]?'afterOnly':'neither'))
  }
}
