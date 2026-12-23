// Render the archived counts without introducing a new policy score.
const rows=['arrows','existing/single','existing/multi','mixed/single','mixed/multi','new/single','new/multi','zero']
const edgeRows=['all','present/2/single','present/2/multi','present/1','present/0']
const zero=v=>v??0
const desired=d=>zero(d?.goal)+zero(d?.bothDirections)
const roles=v=>zero(v?.source)+' / '+zero(v?.both)
const gain=v=>'+'+zero(v?.gained)+' / −'+zero(v?.lost)

export function markdown(doc){
  const lines=['# From the first lookup to the returned drawing','',
    'Visible networks115 development assignments. Each wireVSS run uses input4 and joint93. '+
    'All results below come from recorded calls and the original scores. No assignment was replaced or retried for this study.','']
  function table(headers,items){
    lines.push('| '+headers.join(' | ')+' |','| '+headers.map((_,i)=>i?'---:':'---').join(' | ')+' |')
    for(const item of items)lines.push('| '+item.map(zero).join(' | ')+' |')
    lines.push('')
  }
  for(const [stage,record] of Object.entries(doc.stages)){
    const {turns:t,edges:g,meta}=record
    const a=t.all
    const groups=rows.filter(k=>t[k])
    lines.push('## '+stage,'','The archive uses weights `'+meta.weights+'`. '+
      'Of '+a.assigned+' assignments, '+a.invoked+' invoked the model and '+a.observed+' had a recorded board. '+
      'There were '+zero(a.unobserved)+' unobserved assignments and '+zero(a.context.uncertain)+
      ' observed assignments with unresolved trace links. '+zero(a.context.incomplete)+
      ' contained an incomplete decision outside the recorded calls.','')
    table(['Start / goals','Assigned','Observed','No arrow proposal','All arrows','Complete','Unasked','Lost'],
      ['all',...groups].map(k=>{
        const x=t[k]
        return [k,x.assigned,x.observed,x.context.noProposal,x.counts.allHits,x.counts.complete,x.counts.unasked,x.counts.lost]
      }))
    lines.push('“Existing” means all requested endpoints were on the initial board. “Mixed” means some were missing. '+
      '“New” means all were absent. “Zero” contains the no-edit controls. Complete uses the original completeSemantic. '+
      'Unasked changes and lost objects remain separate.','',
      '### First choice and first lookup','',
      'The three role columns show source only / both source and destination. '+
      'An exact initial name requires the first action to be a lookup for one live label. '+
      'The same lookup may be resolved differently by the tool. First lookup anywhere may follow earlier actions.','')
    table(['Group','First action lookup','Exact initial name','Same lookup confirmed','First lookup anywhere',
      'Its confirmed role','Prior failure','No lookup'],
      groups.map(k=>{
        const x=t[k]
        return [k,x.counts.openedWithLookup,roles(x.initialHint),roles(x.initialConfirmed),x.counts.anyLookup,
          roles(x.firstConfirmed),x.context.priorFailure,x.observed-x.counts.anyLookup]
      }))
    lines.push('### After the first answer','',
      'A useful second hint names a destination of the first confirmed node on the immediately following lookup '+
      'within that part. A confirmed pair uses both answers. The next column requires a requested arrow on the '+
      'immediately following call. First proposal and first effect examine the first arrow anywhere. They need no preceding lookup. '+
      'The counts are parallel observations. A later correction or an independent operation can increase them.','')
    table(['Group','Observed','Second hint','Confirmed pair','Next proposal','First proposal','First effect','Complete'],
      groups.map(k=>{
        const x=t[k],c=x.counts
        return [k,x.observed,c.continuation,c.firstPairConfirmed,c.nextArrow,c.firstProposal,c.firstEffect,c.complete]
      }))
    lines.push('### All arrow proposals','',
      'Each proposal counts once, including interrupted repeats. Repeats, previous failures and new endpoints overlap direction counts. '+
      'A confirmed effect needs a linked edge view in a retained part.','')
    table(['Group','Proposals','Requested','Reverse only','Same ID','Other or unclear','Retries','Earlier failure',
      'New endpoint','Confirmed effect'],
      groups.map(k=>{
        const x=t[k].proposals??{},d=x.direction,n=desired(d)
        return [k,x.emitted,n,d?.reverse,d?.sameId,zero(x.emitted)-n-zero(d?.reverse)-zero(d?.sameId),
          x.retry,x.priorFailure,x.newEndpoint,desired(x.effect)]
      }))
    lines.push('### Final goal accounting','',
      'The last five columns partition the originally assigned arrows. An omission with both names present excludes reverse-only edges. '+
      'Neither proposed means that no recorded unambiguous arrow proposal named this pair in either direction.','')
    table(['Initial names / goals','Assigned','Neither proposed','Final hit','Reverse','Other miss',
      'Missing name','Unobserved'],edgeRows.filter(k=>g[k]).map(k=>{
        const x=g[k]
        return [k,x.assigned,x.counts?.noDirectionProposed,x.result.hit,x.result.reverse,x.result.miss,
          x.result.missingEndpoint,x.result.unobserved]
      }))
  }
  for(const [name,record] of Object.entries(doc.paired)){
    const {diff,turns:t,edges:g}=record
    lines.push('## '+name,'',
      diff.matchingSources?'The recorded source hashes agree.':
        'The archived sources differ. This comparison cannot isolate a training effect. '+
        'Changed files or dependency groups include '+[...diff.runner,...diff.sources,...diff.score].map(n=>'`'+n+'`').join(', ')+'.',
      '', 'Each cell shows gains / losses on paired observations. For unwanted edits, a gain means more unwanted edits.','')
    table(['Group','Assigned','Paired','Exact initial source','Second hint','Confirmed pair','First proposal',
      'First effect','Complete','Unwanted edits'],
      rows.filter(k=>t[k]).map(k=>{
        const x=t[k]
        return [k,x.assigned,x.paired,...['initialHint','continuation','firstPairConfirmed','firstProposal',
          'firstEffect','complete','unasked'].map(v=>gain(x.changes?.[v]))]
      }))
    table(['Initial names / goals','Assigned','Paired','Proposed','Emitted','Hit','Reversed','Missing name'],
      edgeRows.filter(k=>g[k]).map(k=>{
        const x=g[k]
        return [k,x.assigned,x.paired,...['proposed','emitted','final','reversed','missing'].map(v=>gain(x.changes?.[v]))]
      }))
  }
  lines.push('## Limits','',
    'This is an exploratory analysis of examples seen during development. A first lookup may serve another edit. '+
    'A name can have both roles in a network. Matching a proposed pair does not reveal which mention or goal the model had in mind. '+
    'The archive has no pre-action logits or predictions on counterfactual state. '+
    'The reported board is the original proposed board before any browser consent response.','')
  return lines.join('\n')
}
