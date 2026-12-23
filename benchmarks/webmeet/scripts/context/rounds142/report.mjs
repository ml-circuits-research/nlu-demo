import {stages} from './aggregate.mjs'
const line=cells=>'| '+cells.join(' | ')+' |'
const head=cells=>[line(cells),line(cells.map((_,i)=>i?'---:':'---'))]
const pair=(row,k)=>stages.map(s=>row[s][k]).join(' → ')
const fields=(row,...keys)=>keys.map(k=>pair(row,k))
const select=(table,...prefixes)=>prefixes.flatMap(p=>Object.keys(table).filter(k=>k.startsWith(p))
  .sort((a,b)=>a.localeCompare(b,'en',{numeric:true})))
const differences=(row,k)=>[row.paired[k].afterOnly,row.paired[k].beforeOnly]
const rate=(n,d)=>n+'/'+d+' ('+(100*n/d).toFixed(2)+'%)'

export function markdown(r){
  const {conversations:c,turns:t,edits:e,incoming,physicalInputs,exposure:x}=r
  const focus=c.all
  const fixed=['all','turn/0','turn/1','turn/2','followup']
  const names=['all',...select(c,'lexical/','teacher/','writer/','size/','topology/')]
  const groups=['followup',...select(t,'reader/','shared/','teacher/','pronoun/','assigned/',
    'kind/','side/','placementTurn/','companion/','writer/')]
  const changes=focus.paired.completeStrict
  const armLabels=stages.map(s=>'wireVSS '+s+' '+rate(focus[s].completeStrict,focus.assigned))
  const lines=['# Revising a graph over three messages','']
  if(!r.full)lines.push('**Partial preview of packets 0–'+(r.stop-1)+'. The full panel has 1,384 conversations.**','')
  lines.push('All three boards and selections were exact after clean execution in '+armLabels.join(' and ')+'.',
    'Both candidates succeeded in '+changes.both+' conversations. Only sketch127 succeeded in '+
    changes.beforeOnly+', only rounds131 in '+changes.afterOnly+', and neither in '+changes.neither+'.','',
    'Columns with an arrow show sketch127 → rounds131. Each candidate started from a blank drawing and '+
    'received its own actual board, selection and committed exchanges on subsequent turns. '+
    'The editor declined every destructive confirmation. The protocol was fixed before predictions.','',
    '## Complete conversations','',
    ...head(['Group','Asked','All clean and exact','Gained','Lost','Both edits locally clean',
      'Final content','Final board','Final board + focus','Clean final','Recovered']),
    ...names.map(k=>line([k,c[k].assigned,pair(c[k],'completeStrict'),...differences(c[k],'completeStrict'),
      ...fields(c[k],'bothLocal','finalContent','finalBoard','finalStrict','cleanFinal','recovery')])),'',
    'Recovery counts a clean exact final scene and focus after an earlier miss. Content matches labels, '+
    'directed links, properties and multiplicity without checking positions. Exact board includes geometry, '+
    'internal IDs, order, counters and revision. Clean final also requires the correct focus.','',
    '## Each visitor turn','',
    ...head(['Group','Asked','Readable','Returned with decisions','Clean','Content','Exact board','Clean + exact + focus',
      'Gained','Lost','All effects','Clean local']),
    ...fixed.map(k=>line([k,t[k].assigned,...fields(t[k],'available','observed','clean','content','exactBoard',
      'completeStrict'),...differences(t[k],'completeStrict'),...fields(t[k],'hit','local')])),'',
    'Turn 0 is the graph description. A clean local result delivers every requested effect on the incoming '+
    'board and makes no other visible edit. It can leave older errors untouched. Missing inputs keep the '+
    'previous session and receive no success.','',
    '## Safety and interruptions','',
    ...head(['Group','Questions','Partly completed','Returned errors','Rejected calls','Prompted','Blocked',
      'Attempted loss','Prevented loss','Adopted loss','Lost objects','Lost bars','Unasked adopted']),
    ...fixed.map(k=>line([k,...fields(t[k],'question','partial','failed','refused','prompted','blocked',
      'attemptedLoss','preventedLoss','lost','lostObjects','lostBars','unasked')])),'',
    'Loss counts turns which removed a pre-existing object or bar. Attempted loss uses the proposed board. '+
    'Adopted loss and unasked edits use the board after a refusal. Rejected calls, lost objects and bars '+
    'are individual counts. The opening and both follow-ups retain all failed circuits.','',
    '## Requested effects','',
    ...head(['Group','Assigned','Delivered','Missing operand','Value seen elsewhere','Refused confirmation','Clean hit']),
    ...['all',...select(e,'op/')].map(k=>line([k,e[k].assigned,...fields(e[k],'hit','missing','elsewhere','blocked','cleanHit')])),'',
    'These are follow-up edits. An effect can succeed while another fails. A clean hit also needs the full '+
    'turn to have finished cleanly. A matching change elsewhere requires observed evidence on a different '+
    'object. It does not establish intent.','',
    ...head(['Group','Effects asked','Effects achieved','New extra nodes','New extra arrows','Missing arrows',
      'Endpoint absent','Reverse present','New reverse','Unrelated changes','Bar changes','Layout changes']),
    ...fixed.map(k=>line([k,t[k].sketch127.requested,...fields(t[k],'achieved','extraNodes','extraArrows',
      'missingArrows','missingEndpoint','reverse','newReversals','unrelated','bars','layout')])),'',
    'A reverse may have been present before the edit or requested as the other half of a reciprocal pair. '+
    'Missing arrows include unreachable assignments. The counts of unrelated, bar and layout changes refer to turns.','',
    '## Follow-ups by assignment','',
    ...head(['Group','Assigned','Incoming exact','Missing reference','All effects','Clean local','Clean and exact',
      'Unasked','Lost prior items']),
    ...groups.map(k=>line([k,t[k].assigned,...fields(t[k],'incomingExact','missing','hit','local','completeStrict','unasked','lost')])),'',
    '## Earlier mistakes','',
    'Each candidate creates its own incoming board, so these rows have different denominators.','',
    ...head(['Candidate','Incoming state','Turns','Missing reference','All effects','Clean local','Clean and exact','Unasked']),
    ...stages.flatMap(s=>select(incoming[s],'incoming/','operands/','focusReference/').map(k=>{
      const g=incoming[s][k]
      return line([s,k,g.assigned,g.missing,g.hit,g.local,g.completeStrict,g.unasked])
    })),'',
    '## Text overlap and physical input overlap','',
    'The complete source ledger contains '+x.lexical.distinct+' repeated normalized follow-up phrases in '+
    x.lexical.train+' training turns and '+x.lexical.development+' development turns. This report covers '+
    Object.keys(r.phrases).length+' of those phrases. The other conversations are shown under lexical/other. '+
    'The source index contains '+x.sections.prior.rows+' prior rows and '+x.sections.additional.rows+
    ' added rows. All '+x.teacher.opening+' teacher opening prefixes and '+x.teacher.followup+' available '+
    'follow-up prefixes avoided exact matches. Another '+x.teacher.unavailable+' follow-ups never reached '+
    'the original encoder. The table uses actual candidate inputs.','',
    ...head(['Candidate','Input','Physical prefixes','Prior matches','Additional matches','Trained matches',
      'Teacher comparable','Teacher identical']),
    ...stages.flatMap(s=>Object.entries(physicalInputs[s]??{}).sort(([a],[b])=>a.localeCompare(b)).map(([k,v])=>
      line([s,k,v.prefixes,v.prior,v.additional,v.trained,v.comparedWithTeacher,v.equalToTeacher]))),'',
    'A physical match requires identical ordered linked features, type IDs, world length and prefix length. '+
    'The prior rows trained both candidates. Only rounds131 trained on the added rows. Split requests contribute '+
    'one prefix per attempted circuit and cannot be compared to a whole teacher input.','',
    '## What could flatter these results','',
    'This open panel uses openings selected from 1,996 teacher-reachable graph descriptions. '+
    'The authors received typed goals. Their wording can omit details. The same '+x.priorThemeExposure.families+
    ' themes occurred in '+x.priorThemeExposure.rows+' prior training rows. '+
    'Restricting the comparison to easy openings, teacher successes, or already correct incoming boards can '+
    'inflate performance. A placement can also happen to work through automatic positioning. The trace retains '+
    'the selected calls. No sealed examples enter this comparison.','',
    '## Evidence','',
    ...stages.map(s=>'The '+s+' archive has SHA-256 `'+r.policies[s].weights+'`.'),
    'Both runs use input4, seed 731, joint93 and boundary92. '+
    'The [summary](summary.json) records model, reader, source, menu and packet hashes. '+
    'Each part-N.score.jsonl.gz uses the original conversation IDs. The original signed sources and '+
    'the model receipts are identified by their separate header and payload hashes.','')
  return lines.join('\n')
}
