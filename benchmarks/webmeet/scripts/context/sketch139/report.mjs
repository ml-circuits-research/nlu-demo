const pair=(a,b)=>a+' → '+b
const line=cells=>'| '+cells.join(' | ')+' |'
const head=cells=>[line(cells),line(cells.map((_,i)=>i?'---:':'---'))]
const rows=(keys,body)=>keys.map(k=>line([k,...body(k)]))
const order=(a,b)=>a.localeCompare(b,'en',{numeric:true})

export function markdown(r){
  const {before,after,paired,exposure}=r
  const cuts=prefix=>Object.keys(after).filter(k=>k.startsWith(prefix)).sort(order)
  const fixed=['all','edit/teacher/passed','edit/teacher/failed']
  const main=[...fixed,...cuts('phase/'),...cuts('edit/graph/'),...cuts('edit/nodes/'),
    ...cuts('edits/'),...cuts('edit/writer/'),...cuts('first/'),...cuts('edit/style/')]
    .filter(k=>after[k])
  const values=(k,...fields)=>fields.map(f=>pair(before[k][f],after[k][f]))
  const compare=k=>{
    const m=paired[k].allAssigned.completeStrict
    return [after[k].assigned,...values(k,'completeStrict'),m.afterOnly,m.beforeOnly,m.both,
      ...values(k,'exactBoard','strict','semantic','completeSemantic')]
  }
  const {syntaxIndex,syntaxOverlap}=exposure
  const text=['# Graph descriptions on an empty board','',
    'All columns with an arrow read paths100 → sketch127. A complete drawing requires the exact board, focus and a clean finish. The saved input is the original SOP reading. Every request starts on a blank drawing with an empty conversation.','',
    '- Development assignments '+r.assigned+' across '+r.familyCount+' themes. The archive covers '+r.packets.length+'/96 packets.',
    '- Matching predictions and settings for all included packets '+r.matched+'.',
    ...Object.entries(r.policies).map(([name,p])=>'- '+name+' · '+p.mode+' · '+p.variant+' · boundary92 · '+p.weights),
    '- The original assignments are in sop-llm-dataset/datasets/common/simulation/batches/sketch127. Score rows carry the packet, local index, ID and program hash. summary.json links their raw prediction headers and input receipts.',
    '', '## Results by assignment','',
    ...head(['Slice','Assigned','Complete','Gained','Lost','Both complete','Exact board','Exact with focus','Semantic','Clean semantic']),
    ...rows(main,compare),'',
    'Each missing or unavailable input stays in the assigned denominator. The teacher-passed group contains cases whose typed plan could execute from the archived reading. A semantic match permits automatic placement and different internal ordering of new objects. It requires the requested names, directional links and styles with no extra effects. Exact board compares every stored field. Both complete measures also require a clean finish with no outstanding question, failed part, profile change or confirmation.','',
    '## Input and execution','',
    ...head(['Slice','Readable','Invoked','Scene observed','Clean execution','Question','Clarification','Unasked','Confirmation','Loss','Loss after refusal']),
    ...rows(main,k=>[after[k].available,...values(k,'invoked','observed','clean','question','clarification',
      'unasked','prompted','lost','lossAfterRefusal')]),'',
    'Loss counts removal of an existing object or bar. The board starts empty, so this population cannot test preservation. The proposal is graded before refusal. The existing page confirmation check separately measures what refusing a destructive proposal would preserve.','',
    '## Effects on observed boards','',
    ...head(['Slice','Named nodes','Directed arrows','Requested properties','Missing nodes','Extra nodes',
      'Missing arrows','Extra arrows','Reverse present','Unasked reverse','Endpoint absent','Both ends present']),
    ...rows(main,k=>{
      const fraction=(hit,total)=>[before,after].map(t=>t[k][hit]+'/'+t[k][total]).join(' → ')
      return [fraction('nodeHits','observedNodes'),fraction('arrowHits','observedArrows'),
        fraction('styleHits','observedStyles'),...values(k,'missingNodes','extraNodes','missingArrows',
          'extraArrows','reverse','unrequestedReverse','missingEndpoint','missedWithBothPresent')]
    }),'',
    'These denominators count effects on returned scenes. A missed arrow can have its reverse present. The unasked reverse column excludes requested reciprocal links. Missing arrows are divided by whether the board contains both endpoint names. Empty effect groups have a denominator of zero.','',
    '## What could flatter these results','',
    'These are open development cases. The writers received plans, name order and style instructions. Their wording can omit details. Restricting the table to teacher successes favors reachable arguments. Repeated themes and writers reduce independence. The frozen public comparison found '+exposure.publicHits+' text overlaps. Successful teacher replays shared '+exposure.internalOverlap.distinct+' normalized messages across folds.','',
    'All 69 development themes appeared in '+exposure.inheritedThemeRows+' earlier training rows. The full population matched '+syntaxOverlap.paths100+' earlier and '+syntaxOverlap.sketch127Added+' additional archived syntax digests. Archive coverage is '+syntaxIndex.paths100.withSyntaxDigest+'/'+syntaxIndex.paths100.rows+' and '+syntaxIndex.sketch127Added.withSyntaxDigest+'/'+syntaxIndex.sketch127Added.rows+'. This comparison does not establish that every possible wording or physical policy input is new.','']
  if(!r.completePopulation||!r.matched)text.splice(2,0,'**Incomplete comparison. Missing packets or unrun stages remain visible in the outcome counts.**','')
  return text.join('\n')
}
