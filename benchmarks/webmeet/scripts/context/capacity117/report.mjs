const line=a=>'| '+a.join(' | ')+' |'
const head=a=>[line(a),line(['---',...Array(a.length-1).fill('---:')])]
const list=['edit','simple','multiple','setup/blank','setup/newNetwork','setup/missingStart','setup/missingEnd',
  'setup/existing']
const ratio=(have,total)=>total?have+'/'+total:'–'
const rows=(t,fn)=>[...list,...Object.keys(t).filter(k=>k.startsWith('edits/')&&k!=='edits/0')
  .sort((a,b)=>+a.slice(6)-b.slice(6))].filter(k=>t[k]).map(k=>line([k,...fn(t[k])]))

export function report(meta){
  const body=['# Selected drawing calls on networks115','',
    'Offline audit of visible development outcomes. Each count uses a whole request with a returned scene unless identified as an effect or a call. Single and multiple mean one and at least two requested drawing edits. The board result is the original proposal.','',
    'Cache header digest '+meta.inputs+'.','']
  for(const {run,policy:p,score,table:t} of meta.results){
    body.push('## '+run+'','',
      [p.mode,p.stage,p.variant,p.weights].join(' · '),'',
      'Input score summary SHA-256 '+score+'.','',
      t.all.rows+' of '+t.all.assigned+' assignments were observed. No-edit remarks account for '+
        t.remark.rows+' observed assignments, with '+t.remark.unasked+' unasked changes and '+
        t.remark.complete+' clean completions. The tables below cover edit requests only.','',
      ...head(['Group','Assigned','Observed','Enough raw','Without retries','Direct names fit','Also fit order',
        'Short nodes','Short arrows','Short both','Stopped short','Other short','Complete']),
      ...rows(t,v=>[v.assigned,v.rows,v.rawEnough,v.enough,v.allDirect,v.canOrder,
        v.shortNodes,v.shortArrows,v.shortBoth,v.stopShort,v.terminalShort,v.complete]),
      '',
      'Enough raw is an optimistic count of selected production calls, including unsuccessful ones. Without retries removes exact repeated rejections at an interrupted end. The next two columns restrict direct name slots and then their order. Alternate naming operations or symbolic corrections need no exact initial label pointer and can fall outside these restrictions. All three shortages and termination columns use the deduplicated trace.','',
      ...head(['Group','Legal names','In a name call','Selected','Final names','Foreign name hints',
        'Arrow proposals','Repeated rejections','Same/first','Foreign board','Chosen pairs','Final arrows','Missing endpoint','Both present miss']),
      ...rows(t,v=>[ratio(v.availableLabels,v.namedGoals),ratio(v.availableAtSelection,v.namedGoals),
        ratio(v.chosenNames,v.namedGoals),ratio(v.nodeHits,v.namedGoals),v.foreignName,v.rawArrows,
        v.retryArrows,ratio(v.firstSame,v.firstArrowCalls),v.foreignBoard,ratio(v.chosenPairs,v.arrows),
        ratio(v.arrowHits,v.arrows),v.cascaded,v.presentMiss]),
      '',
      'The name and endpoint counts refer to individual effects. A direct legal name is an exact typed value in at least one actual part or the permitted catalog. Same/first counts identical endpoint handles among calls excluding the verified repeated rejections. A foreign board hint is a handle pointing outside all requested endpoints. Missing prerequisites are measured on the proposed final scene.','',
      ...head(['Group','Same raw','Same retry','Same first','Same refused','Same fixed',
        'Find calls','Wrong match','Wanted present','Wrong handle used','Rescued arrows','Spoiled arrows','Uncertain requests']),
      ...rows(t,v=>[v.rawIdentical,v.repeatedIdentical,v.firstSame,v.duplicateRefused,v.duplicateFixed,
        v.queries,v.exactWrongLookup,v.exactWrongPresent,v.wrongPresentUsed,v.rescued,v.spoiled,v.uncertain]),
      '',
      'A wrong match is a single lookup result differing from its exact requested endpoint hint. Wanted present counts only those for which that name was on the board. Wrong handle used counts the latter cases with a later arrow selecting that same handle in the same circuit. The trace shows reuse and cannot establish the cause. Rescues and losses count applied corrections against the set of requested directed pairs.','')
    body.push(...head(['Group','All endpoints ready','Ready and names on final board',
      'All raw pairs chosen','Pairs and names chosen','Chose original distractor','Question','Unasked edit']),
      ...rows(t,v=>[v.allPairsReady,v.completeNamesAndReady,v.allPairsChosen,v.namedHintsAndChosen,
        v.originalDistractor,v.question,v.unasked]),'',
      'Readiness matches each requested pair to a distinct arrow call where both ends existed or were explicitly introduced by that call. Selection requires the exact directed hints. Corrections can lead to a complete result even when raw hints differ. Distractor counts calls using an unrelated initial object, with identical pointers classified separately. Other columns count requests.','')
    for(const k of ['simple','multiple']){
      const a=t[k]
      body.push('### '+(k==='simple'?'One edit':'Two or more edits'),'',
        'Last circuit '+JSON.stringify(a.lastCircuit)+'.','',
        'Disjoint outcome counts '+JSON.stringify(a.firstFailure)+'.','',
        'Arrow outcomes '+JSON.stringify(a.arrowOutcomes)+'.','',
        'First arrow hints '+JSON.stringify(a.arrowHints)+'.','',
        'Name outcomes '+JSON.stringify(a.nameOutcomes??{})+'.','',
        'Uncertain records '+a.uncertain+'.','')
    }
  }
  body.push('## What could flatter these results','',
    'The count bound assumes every selected producer could succeed, even if the actual argument is invalid. It ignores style changes, permissions and competing constraints. A missing endpoint can coexist with wrong direction or too few calls. A recoverable parameter error does not establish that re-running a policy would choose the same next operation. Family correlation, author hints and seen development material preclude a sealed-test claim.','')
  return body.join('\n')
}
