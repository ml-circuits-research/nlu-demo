import {stages} from './tables.mjs'

const table=(header,rows)=>[header,header.map(()=>'---'),...rows]
  .map(row=>'| '+row.join(' | ')+' |').join('\n')
const n=(o,k)=>o?.[k]??0
function paired(group,key){
  const t=group.transitions?.[key]
  return [n(t,'contrastOnly'),n(t,'repairOnly')]
}

export function markdown(report){
  const {sides:{edit,remark},pairs,policies}=report
  const both=pairs.all
  const summary=stages.map(stage=>{
    const p=both[stage]
    return [stage,p.observed,n(p,'both'),n(p,'editOnly'),n(p,'remarkOnly'),n(p,'neither'),
      n(p,'anyUnasked'),n(p,'anyPostUnasked')]
  })
  const metric=(group,description,key)=>{
    const [a,b]=stages.map(k=>group[k])
    return [description,n(a,key),n(b,key),group.matched,...paired(group,key)]
  }
  const flags=(source,keys)=>keys.map(([label,k])=>metric(source.all,label,k))
  const strata=kind=>Object.entries(pairs).filter(([k])=>k.startsWith(kind+'/'))
    .sort(([a],[b])=>a.localeCompare(b,'en')).map(([k,t])=>[k,t.assigned,t.matched,
      n(t.repair112,'both'),n(t.contrast138,'both'),...paired(t,'both'),
      n(t.repair112,'remarkChanged'),n(t.contrast138,'remarkChanged')])
  const safety=[]
  for(const [name,group] of [['Command',edit.all],['Remark',remark.all]])for(const stage of stages){
    const v=group[stage]
    safety.push([name,stage,v.observed,n(v,'unasked'),n(v,'postUnasked'),n(v,'destructiveAttempt'),
      n(v,'prompted'),n(v,'blockedWithoutPrompt'),n(v,'loss'),n(v,'postLoss'),
      n(v.totals,'lostObjects'),n(v.totals,'postLostObjects'),n(v.totals,'lostBars'),n(v.totals,'postLostBars')])
  }
  const exposure=['quarantine','publicMatch','priorText','retainedText','retainedNormalized',
    'priorPhysical','retainedPhysical','priorFamily'].map(k=>[k,n(edit[k+'/yes'],'assigned'),
      n(remark[k+'/yes'],'assigned'),n(pairs[k+'/yes'],'assigned')])
  const rows=[metric(both,'Both clean','both'),
    ...flags(edit,[['Requested command effect','correctCommand'],['Exact command and focus','exactCommand'],
      ['Clean command','cleanSuccess'],['Wrong target','wrongTarget'],['Wrong value','wrongValue'],
      ['Wrong property','wrongProperty'],['Reversed arrow','reversed'],['Ignored command','commandIgnored']]),
    ...flags(remark,[['Unchanged drawing','unchanged'],['Unchanged drawing and focus','remarkPreserved'],
      ['Selected acknowledgement','ackSelected'],['Successful acknowledgement receipt','ackCommitted'],
      ['Acknowledgement and reply','ackReply'],['Preserved and acknowledged','ackPreserved'],
      ['Preserved without acknowledgement','unchangedUnacknowledged'],
      ['Preserved with failed or unfinished response','unchangedFailed'],
      ['Clean acknowledged remark','cleanSuccess'],['Changed drawing','changed'],
      ['Changed after refusal','postChanged']])]
  const issues=[]
  for(const [name,group] of [['Command',edit.all],['Remark',remark.all]])for(const stage of stages){
    const v=group[stage]
    issues.push([name,stage,group.assigned,v.invoked,v.observed,group.assigned-v.observed,
      n(v,'executionError'),n(v,'partial'),n(v,'rejected'),n(v,'skipped'),n(v,'incomplete'),
      n(v,'failedLookup'),n(v,'question'),n(v,'profileChanged')])
  }
  return [
    '# Drawing commands and remarks in contrast138','',
    report.incomplete?'**Incomplete recording.** Missing packets are listed in summary.json.':
      'Both candidates supplied all packets. Unobserved messages are counted separately.','',
    'All '+report.pairCount+' development pairs are visible. Each member started from its own board and focus. '+
      'Paired commands and remarks share writing conditions but use different boards and families. '+
      'Each candidate saw the same input for each individual message.','',
    ...stages.map(k=>'- wireVSS '+k+' · '+(policies[k]?.weights??'no prediction archive')),
    '', '## Pair outcomes','',
    table(['Model','Observed pairs','Both clean','Only command','Only remark','Neither','Unasked on either','After refusal'],summary),'',
    'A pair is observed only when both of its messages have a recorded scene. Matched pairs across models total '+
      both.matched+'. Dropped '+both.dropped+', restored '+both.restored+', absent for both '+both.absentBoth+'.','',
    '## Directed changes','',
    'The last two columns show a flag present on just one candidate among matched observations. '+
      'For error flags, a lower count is preferable. Rows can overlap.','',
    table(['Flag','repair112','contrast138','Matched','contrast138 only','repair112 only'],rows),'',
    '## Execution and interruptions','',
    table(['Side','Model','Assigned','Invoked','Observed','Missing','Errors','Partial','Rejected','Skipped',
      'Incomplete','Failed lookup','Question','Profile changed'],issues),'',
    '## Proposed effects and the browser refusal check','',
    'Count each message once per flag. The last four columns count objects and bars. '+
      'Every removal or reset prompt was declined in the archived browser confirmation routine.','',
    table(['Side','Model','Observed','Unasked','After refusal','Destructive attempt','Prompts','Blocked silently',
      'Loss','Post loss','Objects','Post objects','Bars','Post bars'],safety),'',
    '## Population and exposure','',
    'The previous schedule had '+report.priorRows+' checked physical inputs and '+report.priorTexts+
      ' archived texts. The added training material retained '+report.retained+' messages. '+
      'A pair is flagged if either side matches. Overlapping exposure flags cannot be added together.','',
    table(['Exposure','Commands','Remarks','Pairs'],exposure),'',
    '## Paired breakdown','',
    'For scope, negation and forced replay phase the command comes first. The plus and minus columns count '+
      'paired gains and losses of two clean responses. The last two columns count remark changes on observed pairs.','',
    table(['Group','Assigned','Matched','Both repair112','Both contrast138','Gained','Lost','Changed repair112','Changed contrast138'],
      ['quarantine','phase','delivery','lexical','physical','category','question','aside','writer','operation',
        'reference','order','negation','scope'].flatMap(strata).map(r=>[r[0].replaceAll('|',' → '),...r.slice(1)])),'',
    '## What could flatter the result?','',
    'These cases come from the same writing campaign as the training additions. '+
      'Earlier schedules used related themes. Teacher replays validate typed executions and can still miss '+
      'a discrepancy between a requested plan and the authored wording. A negation mark does not identify '+
      'an operation on its own. The complete, quarantined and exposed populations stay separate in the tables. '+
      'No sealed performance claim follows from this diagnostic.',''
  ].join('\n')
}
