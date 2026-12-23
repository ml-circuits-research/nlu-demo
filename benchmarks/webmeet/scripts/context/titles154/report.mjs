const row=v=>'| '+v.map(k=>k??'—').join(' | ')+' |'
const table=(header,rows)=>[row(header),row(header.map((_,i)=>i?'---:':'---')),...rows.map(row),'']
const n=(o,k)=>o?.[k]??0
const keys=(o,prefix)=>Object.keys(o).filter(k=>k.startsWith(prefix+'/')).sort((a,b)=>{
  const x=Number(a.slice(prefix.length+1)),y=Number(b.slice(prefix.length+1))
  return Number.isFinite(x)&&Number.isFinite(y)?x-y:a<b?-1:a>b?1:0
})
const diff=(r,k)=>n(r?.[k],'gained')-n(r?.[k],'lost')

export function report(doc){
  const out=['# Where requested node names disappear','',
    'This offline audit covers the 2,215 previously visible sketch139 development assignments. '+
    'The initial board is empty. Every requested name is retained, including unavailable observations. '+
    'The original comparison scripts and scores are unchanged. A dash means unavailable.','']
  for(const m of doc.population.stages){
    const {titles,turns,follow}=doc.results[m.name]
    const g=titles.all,t=turns.all,f=t.facts,c=t.calls
    out.push('## '+m.name,'','wireVSS input4 joint93, weight SHA-256 `'+m.policy.weights+'`. '+
      (m.archive?'Compared with archived `'+m.archive.report+'@'+m.archive.side+'` score SHA-256 `'+
        m.archive.summary+'`.':'No matched score archive. Only direct observations are reported.'),'',
      'Out of '+t.assigned+' assignments, '+t.observed+' have returned boards, '+
      n(t.status,'missingMessage')+' lack a message, '+n(t.status,'readingError')+' lack a reading and '+
      n(t.status,'runtimeFailure')+' failed during inference. Of '+g.assigned+' requested names, '+
      g.observed+' have observations and '+g.unobserved+' remain unknown.','',
      '### Observed name availability and outcomes','',
      'The whole reading is a counterfactual for split messages. Offered counts include legal constants. '+
      'A local slot is an actual non-retry draw-node choice in a part offering the name. Several names can '+
      'share a single opportunity, so local eligibility and successful selection have different denominators. '+
      'Rows overlap. Width counts archived SOP entries. A quoted label can occupy one entry.','',
      ...table(['Slice','Names','Observed','Whole literal','Offered','Local slot','Exact hint','On board','Missing'],
        ['all',...keys(titles,'nodes'),...keys(titles,'ordinal'),...keys(titles,'width'),
          ...keys(titles,'mention'),...keys(titles,'view'),...keys(titles,'teacher')].map(k=>{
          const x=titles[k]
          return [k,x.assigned,x.observed,x.wholeLiteral,x.offered,x.slotAccessible,x.exactHint,x.hits,x.missing]
        })),
      'The final board contains '+f.hits+' requested names, '+f.wrong+' other nodes and '+f.duplicates+
      ' duplicate requested names. Missing names affect '+f.missingEdges+' arrows, including '+f.bothEndsAbsent+
      ' with both names missing. '+f.allNames+' observed drawings include every requested name, and '+
      f.exactNames+' have exactly the target node names. Edge direction and unrelated edits are separate checks.','',
      '### Exclusive paths','',
      ...table(['Landed or missing','Path','Names'],
        [['Final hit',g.hitPath],['Missing',g.missPath]].flatMap(([status,counts])=>
          Object.entries(counts??{}).sort((a,b)=>b[1]-a[1]).map(([k,v])=>[status,k,v]))),
      'An exact selected name is missing on '+g.exactButLost+' goals. A further '+g.hitWithoutExact+
      ' reached the board without an exact draw-node choice. A rejected request can concern a name that '+
      'was already created. Refusals alone do not count as a missing name.','',
      '### Distinct direct-copy opportunity bound','',
      'This fixed-call calculation covers '+n(t,'bounded')+' turns. The last five columns partition requested '+
      'names in these turns. Each attempt can supply at most one distinct name. The first losses are '+
      'charged to too few attempts per turn, then missing candidates, then availability in different '+
      'parts. The remaining gap concerns which name was actually chosen. Tool corrections and other '+
      'publishers occur outside the bound.','',
      ...table(['Slice','Turns','Names','Too few slots','No candidate','Part placement','Choice gap','Chosen'],
        ['all',...keys(turns,'nodes'),...keys(turns,'view')].map(k=>{
          const x=turns[k],b=x.capacity
          return [k,x.bounded,b?.requested,b?.tooFew,b?.notAvailable,b?.misaligned,b?.notChosen,b?.selected]
        })),
      '### Proposed names and editor receipts','',
      'The policy selected '+c.attempts+' non-retry draw-node calls. '+c.requested+
      ' pointed at a requested label, '+c.other+' at other labels and '+c.unknown+' could not be identified. '+
      c.chosenAgain+' calls reused an earlier name hint. '+c.refused+' attempts were refused. '+
      f.retries+' immediate terminal retries are separate. '+c.changedByTool+
      ' retained calls produced a different label from the raw hint.','',
      ...table(['Hint and result','Calls'],Object.entries(c.destination??{})),
      'Among other hints, '+c.foreignShorter+' occur strictly inside a requested span, '+c.foreignLonger+
      ' strictly contain one, '+c.foreignCrossing+' cross a boundary and '+c.foreignDisjoint+
      ' have no overlap. An alternative can have several occurrences or overlap several requested '+
      'names. These groups do not establish which name the policy intended.','',
      '### Stops and incomplete requests','',
      ...table(['Slice','Observed','No create','One create','One then STOP','Too few','No names','Some','All','Exact set'],
        ['all',...keys(turns,'nodes'),...keys(turns,'view')].map(k=>{
          const x=turns[k],v=x.facts
          return [k,x.observed,v.noAttempt,v.oneAttempt,v.oneCreatedImmediateStop,v.tooFew,v.noNames,
            v.someNames,v.allNames,v.exactNames]
        })),
      'One then STOP requires exactly one draw-node attempt in the request and an immediate terminal '+
      'signature after its accepted result in the last part. On '+f.immediateStopWithLocalGap+
      ' turns at least one part stopped immediately after one creation while a different local name was '+
      'still missing. The last part stopped normally in '+f.lastStop+' turns and all parts stopped normally '+
      'in '+f.allStop+'. These observations do not prove a particular cause for stopping.','',
      '### Additional inspection after the initial tally','',
      'The first draw-node choice was outside the requested set in '+n(follow.first?.selection,'other')+
      ' turns. In '+n(follow.first?.byOpportunity,'offered/other')+
      ' of them that part offered a requested name. For '+n(follow.missing,'find')+
      ' missing names, an exact pointer was used in a draw-find query. The first such lookup preceded '+
      'any confirmed publication of the name in '+n(follow.missing,'findBeforeAnyConfirmedName')+
      ' cases. All figures come from typed calls. A lookup does not prove an intended creation.','',
      ...table(['First lookup status on a missing name','Names'],Object.entries(follow.missing?.firstFindStatus??{})),
      'Unknown projections affect '+f.unknownProjection+' turns. Other trace uncertainties affect '+f.uncertain+
      ' turns. Reported output names are still measured on all observed boards.','')
  }
  for(const pair of doc.pairs){
    const x=pair.difference,o=pair.titles.all
    out.push('## '+pair.before+' compared with '+pair.after,'',
      'The arms differ on '+x.sources.length+' referenced source files, '+x.runner.length+
      ' runner files and '+x.config.length+' other policy settings. A source difference limits attribution. '+
      'The net change on jointly observed names is '+diff(o,'hit')+'.','',
      ...table(['Slice','Paired names','Kept','New hits','Lost','Neither','Exact hint delta','Local offer delta'],
        ['all',...keys(pair.titles,'nodes'),...keys(pair.titles,'ordinal'),...keys(pair.titles,'mention')].map(k=>{
          const x=pair.titles[k]
          return [k,x.observed,n(x.hit,'both'),n(x.hit,'gained'),n(x.hit,'lost'),n(x.hit,'neither'),
            diff(x,'exactHint'),diff(x,'whenAttempted')]
        })))
  }
  out.push('## What might flatter these results','',
    'The development examples were inspected. Exact spelling can miss paraphrases and different case. '+
    'A fixed-call opportunity bound cannot predict how a changed call would affect later decisions. '+
    'The assignment order need not be the only valid creation order. Repeated names, shared graph '+
    'endpoints, message length and longer labels can vary together. Comparing intact and split groups '+
    'is descriptive. Initial states and actual routes were never exchanged.','',
    'See summary.json and rows.jsonl.gz for the full tables, source hashes and underlying observations. '+
    'The frozen protocol SHA-256 is `'+doc.protocol+'`.','')
  return out.join('\n')
}
