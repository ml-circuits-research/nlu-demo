const {suites}=await (await fetch('./data.json',{cache:'no-cache'})).json()
const params=new URLSearchParams(location.search)
const el=id=>document.getElementById(id)
const suite=el('suite'),strategy=el('strategy'),example=el('example')
let ro=params.get('lang')==='ro'
const tr=(en,local)=>ro?local:en
const put=(id,en,local)=>el(id).textContent=tr(en,local)
const node=(tag,text='',cls='')=>Object.assign(document.createElement(tag),{textContent:text,className:cls})
const label=key=>({
  tours:tr('Live demos','Demo-uri'),profiling:tr('Profile stories','Povești de profil'),
  diagram:tr('Diagram gallery','Exemple de desenare'),knowledge:tr('Knowledge','Cultură generală'),
  unseen:tr('First independent test','Primul test independent'),retest:tr('Same requests after changes','Aceleași cereri după modificări'),
  transfer:tr('New independent test','Test independent nou'),mini:'MiniLM',shared:tr('Shared tools','Tooluri comune')
})[key]??key
const sum=(rows,f)=>rows.reduce((total,row)=>total+f(row),0)
const fraction=(rows,test)=>rows.filter(test).length+' / '+rows.length
const pct=x=>(100*x).toLocaleString(ro?'ro-RO':'en',{minimumFractionDigits:1,maximumFractionDigits:1})+'%'
function table(id,head,rows){
  const t=node('table')
  t.createTHead().insertRow().append(...head.map(h=>node('th',h)))
  const body=t.createTBody()
  for(const row of rows)body.insertRow().append(...row.map(x=>{
    const cell=node('td')
    cell.append(x)
    return cell
  }))
  el(id).replaceChildren(t)
}
function inspect(name,key){
  const button=node('button',label(name))
  button.onclick=()=>{
    suite.value=name
    selectGroup(key)
    el('explore').scrollIntoView()
    suite.focus({preventScroll:true})
  }
  return button
}
function dashboard(){
  const tours=suites.tours.runs
  const timeline=tours.wireVSS.rows.flatMap(t=>t.turns)
  const drawn=timeline.filter(t=>t.module==='diagram')
  const steps=fraction(drawn,r=>!r.errors.length)
  put('progress','In the ten scripted demos, '+steps+' drawing steps matched with wireVSS. Below, each item is an entire drawing requested in a single message. Select a row to inspect the replies.',
    'În cele zece demo-uri pregătite, '+steps+' pași de desenare au ieșit corect cu wireVSS. În tabel, fiecare cerere descrie un desen întreg într-un mesaj. Apasă pe numele testului ca să vezi răspunsurile.')
  const drawing=[]
  const counts=metric=>metric.matched+' / '+metric.total+(metric.extra?' (+'+metric.extra+')':'')
  for(const name of ['transfer','unseen','retest','diagram']){
    for(const [key,{rows,score,build}] of Object.entries(suites[name].runs)){
      drawing.push([inspect(name,key),fraction(rows,r=>r.ok),score.drawn+' / '+rows.length,score.structure+' / '+rows.length,
        counts(score.labels),counts(score.edges),label(key),build.slice(0,8)])
    }
  }
  table('graphs',[tr('Drawing tasks','Desenare'),'Exact',tr('Nonempty','Cu noduri'),tr('Structure','Structură'),tr('Nodes','Noduri'),tr('Arrows','Săgeți'),'Executor','Build'],drawing)
  const people=[]
  for(const [key,r] of Object.entries(suites.profiling.runs)){
    const story=tours[key].rows.flatMap(t=>t.turns.filter(v=>v.module==='profiling').map(v=>v.actual))
    for(const [kind,rows] of [[tr('Independent stories','Povești separate'),r.rows],[tr('Demo turns','Replici din demo-uri'),story]]){
      people.push([kind+' · '+label(key),pct(sum(rows,x=>x.f1)/rows.length),sum(rows,x=>x.hits)+' / '+sum(rows,x=>x.targets),
        sum(rows,x=>x.extra.length),fraction(rows,x=>x.ok)])
    }
  }
  table('profiles',[tr('Detector','Detector'),'F1',tr('Matched','Corecte'),tr('Extra','În plus'),tr('Exact sets','Seturi exacte')],people)
  const k=suites.knowledge.runs.shared.rows
  const facts=fraction(k,r=>r.ok)
  const live=fraction(timeline.filter(t=>t.module==='knowledge'),r=>!r.errors.length)
  put('facts',facts+' gallery messages and '+live+' live questions included all required fragments and at least one source. These are checks against the bundled articles. Extra or irrelevant claims are not penalized.',
    facts+' mesaje din galerie și '+live+' întrebări din demo-uri conțin toate fragmentele cerute și cel puțin o sursă. Verificăm acoperirea articolelor incluse. Nu penalizăm informațiile în plus sau irelevante.')
}
function describe(obj){
  if(Array.isArray(obj))return obj.join(' · ')
  if(!obj)return '—'
  const pairs=m=>Object.entries(m??{}).map(([k,v])=>k+' ('+v+')').join(', ')
  return [obj.labels?.join(', '),obj.edges?.join(' · ').replaceAll('>',' → '),pairs(obj.edgeLabels),pairs(obj.nodeShapes),pairs(obj.colours),pairs(obj.sizes),obj.layout].filter(Boolean).join('\n')||tr('Empty drawing','Desen gol')
}
function comparison(section,title,content,cls){
  const side=node('div','','side '+cls)
  side.append(node('h4',title),node('p',content||'—'))
  section.append(side)
}
function show(){
  const data=suites[suite.value],i=example.selectedIndex,run=data.runs[strategy.value]
  const item=data.cases[i],output=run.rows[i]
  const locationURL=new URL(location.href)
  locationURL.search=new URLSearchParams({suite:suite.value,strategy:strategy.value,id:item.id,...(ro?{lang:'ro'}:{})})
  history.replaceState(null,'',locationURL)
  el('build').textContent=[run.build,run.mode,run.reader, item.id].join(' · ')
  const feed=el('turns')
  feed.replaceChildren()
  for(const [j,step] of (item.turns??[item]).entries()){
    const result=output.turns?.[j]??output
    const kind=step.module??suite.value
    const expected=result.expected??step.signals??step.facts??step.expected
    const good=result.ok??!result.errors.length
    const section=node('article'),pair=node('div','','pair')
    if(step.caption)section.append(node('div',(j+1)+' · '+step.caption,'kicker'))
    section.append(node('h3',step.say))
    let actual,detail
    if(kind==='profiling'){
      const p=output.turns?result.actual:result
      actual=describe(p.actual)
      detail='F1 '+pct(p.f1)+' · '+tr('Missed','Omise')+' '+(p.missed.join(', ')||'—')+' · '+tr('Extra','În plus')+' '+(p.extra.join(', ')||'—')
    }else if(kind==='knowledge'){
      actual=result.reply
      const missing=(output.turns?result.actual:result).missing
      detail=missing.length?tr('Missing','Lipsesc')+' '+missing.join(', '):tr('Required facts present','Faptele cerute sunt prezente')
    }else{
      actual=describe(result.actual)
      const diff=[]
      if(expected.edges)for(const key of ['labels','edges']){
        const show=items=>items.join(', ').replaceAll('>',' → ')
        const missing=expected[key].filter(x=>!result.actual[key].includes(x))
        const extra=result.actual[key].filter(x=>!expected[key].includes(x))
        if(missing.length)diff.push(tr('Missing','Lipsesc')+' '+show(missing))
        if(extra.length)diff.push(tr('Extra','În plus')+' '+show(extra))
      }
      detail=diff.concat(result.errors.filter(k=>!diff.length||!['nodes','connections'].includes(k))).join(' · ')
    }
    comparison(pair,tr('Requested','Cerut'),describe(expected),'expected')
    comparison(pair,tr('Observed','Obținut'),actual,good?'actual':'actual mismatch')
    section.append(pair,node('p',[(good?tr('Passed','Corect'):tr('Difference','Diferență')),detail].filter(Boolean).join(' · '),good?'pass':'bad'))
    if(kind!=='knowledge'&&result.reply)section.append(node('p',result.reply,'meta'))
    if(result.sources?.length)section.append(node('p',result.sources.join(' · '),'meta'))
    feed.append(section)
  }
}
function selectGroup(key,id){
  const data=suites[suite.value]
  strategy.replaceChildren(...Object.keys(data.runs).map(k=>new Option(label(k),k)))
  if(data.runs[key])strategy.value=key
  example.replaceChildren(...data.cases.map((item,i)=>new Option((i+1)+'. '+(item.title??item.topic),item.id)))
  if(data.cases.some(c=>c.id===id))example.value=id
  show()
}
function render(name,key,id){
  document.documentElement.lang=ro?'ro':'en'
  put('language','Română','English')
  put('heading','From request to result','De la cerere la rezultat')
  put('watch','Watch a demo','Pornește un demo')
  put('intro','Read the actual replies and compare the resulting drawing or profile to the writer’s intent. Every replay used text only. The three tasks have separate scores.',
    'Compară răspunsurile, desenul și profilul cu ce a intenționat autorul. Chatul a primit doar text. Evaluăm separat cele trei sarcini.')
  put('drawing','Does the drawing match?','A ieșit desenul cerut?')
  put('limitations','Structure requires every named node and directed arrow with no extras. Exact also checks styles, labels and the requested layout. Parentheses show extra items. Both executors share the drawing tools. The gallery and the second run of the first 16 requests measure development progress. Separate writers prepared each independent test without seeing the gallery or code.',
    'Structura cere toate nodurile și săgețile în sensul corect, fără obiecte în plus. La potrivirea exactă verificăm și stilurile, etichetele și așezarea cerută. În paranteze apar obiectele în plus. Ambele strategii folosesc aceleași tooluri de desenare. Am folosit galeria și cele 16 cereri la corecții. Autorii testelor independente nu au văzut galeria sau codul.')
  put('people','What did the profile pick up?','Ce a înțeles despre persoană?')
  put('signals','F1 averages the match per message, penalizing missing and extra observations. A minus sign indicates the opposite preference. These labels are the author’s interpretation. A plausible extra still counts against the score. The demo stories contain no negative targets.',
    'F1 este media pe replici și penalizează atât ce lipsește, cât și ce apare în plus. Minusul indică preferința opusă. Etichetele reprezintă interpretarea autorului. O presupunere în plus poate fi plauzibilă, dar scade scorul. În demo-uri autorul nu a marcat preferințe negative.')
  put('check','Knowledge coverage','Cât acoperă Knowledge')
  put('explore','Inspect a case','Verifică un exemplu')
  put('files','Examples, results and scoring method on GitHub ↗','Exemple, rezultate și metoda de calcul pe GitHub ↗')
  el('older').href='../'+(ro?'?lang=ro':'')
  dashboard()
  suite.replaceChildren(...Object.keys(suites).map(k=>new Option(label(k),k)))
  if(suites[name])suite.value=name
  selectGroup(key,id)
}
suite.onchange=()=>selectGroup(strategy.value)
strategy.onchange=example.onchange=show
for(const [button,delta] of [['prev',-1],['next',1]])el(button).onclick=()=>{
  example.selectedIndex=(example.selectedIndex+delta+example.length)%example.length
  show()
}
el('language').onclick=()=>{ro=!ro;render(suite.value,strategy.value,example.value)}
render(params.get('suite'),params.get('strategy')||'wireVSS',params.get('id'))
