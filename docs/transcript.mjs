// Only the submitted text is available to the app when the browser edits a word natively.
const line=text=>text.replace(/\r\n?|\n/g,'\n  ')
export function transcript(header,spelling,turns){
  const checked=turns.filter(t=>t.spellChecked)
  const changed=checked.filter(t=>t.clean!==t.user)
  const info=spelling==='symbolic'
    ?'Hybrid checked '+checked.length+'/'+turns.filter(t=>!t.control).length+' · changed '+changed.length
    :spelling==='browser'?'browser (native edits unavailable)':'off'
  const dialogue=turns.map(t=>t.control?'['+t.control+']':[
    ...(t.comparison?.via==='direct'&&['undo','redo'].includes(t.command?.kind)?['['+t.command.kind[0].toUpperCase()+t.command.kind.slice(1)+']']:[]),
    (t.comparison?.via==='direct'?'Board: ':t.comparison?'You (translated): ':'You: ')+line(t.user),
    ...(t.spellChecked&&t.clean!==t.user?['Hybrid: '+line(t.clean)]:[]),
    t.failure?'[No decoded reply · '+line(t.failure)+']':'Bot: '+line(t.text)+(t.rating?' ['+t.rating+']':'')+(t.copyRetry?' [copy retry]':''),
    ...(t.comparison?.lines.map(line)??[]),
    ...(t.rating==='Dislike'&&t.feedback?.trim()?['Feedback: '+line(t.feedback.trim())]:[])
  ].join('\n'))
  return [header+' · spelling '+info,...dialogue].join('\n\n')+'\n'
}
