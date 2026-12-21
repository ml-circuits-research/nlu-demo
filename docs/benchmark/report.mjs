// Inspection only. The chat runtime never imports these examples or judgments.
const el=id=>document.getElementById(id)
const tag=(name,text='',cls='')=>{
  const item=document.createElement(name)
  item.textContent=text
  item.className=cls
  return item
}
const load=async name=>(await fetch('./'+name+'.json',{cache:'no-cache'})).json()
const [{build,totals,examples,judge},drawing]=await Promise.all([load('report'),load('drawing')])
const [before,after,blindBefore,blindAfter,effects]=await Promise.all(['axes-v1','axes','axes-v1-blind','axes-blind','effects'].map(load))
if([before,after,blindBefore,blindAfter,effects].some(v=>v.build!==build))throw Error('Mixed benchmark releases. Reload the page.')
const modes=['toolVSS','wireVSS']
const names=Object.keys(examples)
const repeats=[]
for(const [key,rows] of Object.entries(drawing.examples)){
  const name='retest-'+key
  repeats.push(name)
  examples[name]=rows
  for(const mode of modes)totals[mode][name]=drawing.totals[mode][key]
}
const params=new URLSearchParams(location.search)
let ro=params.get('lang')==='ro'
const tr=(en,local)=>ro?local:en
const labels={
  discovery:['Profile · development','Profil · dezvoltare'],
  challenge:['Long stories · revisited','Povești lungi · revizuite'],
  unseen:['Earlier stories · revisited','Povești anterioare · revizuite'],
  reserve:['Additional stories','Povești suplimentare'],
  adaptive:['Branching stories','Povești cu ramificații'],
  mixed:['Mixed chat','Discuții mixte'],
  transfer:['Additional diagrams','Diagrame suplimentare'],
  diagram:['Diagram and edits','Desen și modificări'],
  knowledge:['Public facts','Cultură generală'],
  paired:['Personal vs public facts','Date personale și publice'],
  implicit:['Implied identity','Identitate implicită'],
  identity:['Names and corrections','Nume și corecturi']
}
function table(id,headers){
  const node=tag('table')
  const head=node.createTHead().insertRow()
  for(const h of headers)head.append(tag('th',h))
  el(id).replaceChildren(node)
  return node.createTBody()
}
function cell(row,mode,n,d,value){
  const ratio=n/d
  const td=row.insertCell()
  td.className=mode
  const meter=tag('span','','meter'),fill=tag('i')
  fill.style.width=(100*ratio)+'%'
  meter.append(fill)
  td.append(tag('strong',value??n+'/'+d+' · '+(100*ratio).toFixed(1)+'%'),meter)
}
const source='https://github.com/ml-circuits-research/nlu-demo/tree/main/benchmarks/webmeet/results/'
const model=el('axisModel'),story=el('axisStory')
function compareStories(){
  const group=effects[el('axisSuite').value]
  el('changes').hidden=!group
  if(!group)return
  const {rows,models}=group
  el('compareTitle').textContent=tr('Compare predictions for each message','Compară ce a înțeles modelul din fiecare replică')
  el('effectSource').href=source+build+'/EFFECTS.md'
  el('effectSource').textContent=tr('Paired results ↗','Câștiguri și pierderi ↗')
  const current=model.value||'brainvss-toolVSS',key=story.value
  model.replaceChildren(...Object.keys(models).map(k=>new Option(k.replace('brainvss','brainVSS').replace('rvss','rVSS').replace('-',' → '),k)))
  model.value=current
  const keys=[...new Set(rows.map(r=>r.key))]
  story.replaceChildren(...keys.map(k=>new Option(k,k)))
  if(keys.includes(key))story.value=key
  const {before,after,change}=models[current]
  const msg=change?tr('Across all stories, '+change.wins+' turns started passing and '+change.losses+' stopped passing. The estimated 95% interval for the change is '+change.ci.join(' to ')+' percentage points when resampling whole stories.',
    'În tot setul, modelul a câștigat '+change.wins+' replici și a pierdut '+change.losses+'. La reeșantionarea discuțiilor întregi, intervalul de 95% pentru schimbare este între '+change.ci.join(' și ')+' puncte procentuale.'):
    tr('The original MiniLM detector stayed fixed.','Detectorul MiniLM original a rămas neschimbat.')
  el('changeInfo').textContent=msg+' '+tr('The plus and minus signs indicate the two ends of an axis. An empty reply means the profile module yielded to the chat.','Semnele plus și minus arată cele două capete ale unei axe. Când lipsește răspunsul, modulul de profil a lăsat mesajul în seama chatului.')
  const container=el('comparison')
  container.replaceChildren()
  const describe=values=>Object.entries(values).map(([k,v])=>(v>0?'+':'−')+k).join(' · ')||tr('no change','fără modificări')
  rows.forEach(({key,text,j,signals},i)=>{
    if(key!==story.value)return
    const article=tag('article')
    article.append(tag('h3',(j+1)+' · '+text),tag('div',tr('Expected · ','Așteptat · ')+describe(signals),'meta'))
    const pair=tag('div','',before?'pair':'')
    for(const [heading,run] of [[tr('Before','Înainte'),before],[before?tr('After','După'):'MiniLM',after]]){
      if(!run)continue
      const r=run[i],side=tag('div','','side')
      side.append(tag('h4',heading+' · '+describe(r.actual)))
      if(r.reply)side.append(tag('p',r.reply))
      const status=r.exact?tr('Exact','Exact'):r.pass?tr('All targets plus extra axes','Toate axele cerute și altele în plus'):tr('Failed','A greșit')
      side.append(tag('div',status,r.pass?'pass':'bad'))
      pair.append(side)
    }
    article.append(pair)
    container.append(article)
  })
}
model.onchange=story.onchange=compareStories
function axisTable(){
  const select=el('axisSuite'),current=select.value||'blind'
  const sets={blind:tr('12 new stories after release','12 povești noi după publicare'),long:tr('32 development stories','32 de povești de dezvoltare'),holdout:tr('54 axes and controls','54 de axe și controale'),contrasts:tr('Opposite statements','Afirmații opuse'),scope:tr('Scope, uncertainty and attribution','Negații, incertitudine și autorul acțiunii')}
  select.replaceChildren(...Object.entries(sets).map(([value,text])=>new Option(text,value)))
  select.value=current
  compareStories()
  const test=current==='blind',old=test?blindBefore:before,now=test?blindAfter:after
  const folder='axes'+(test?'-blind':'')
  el('replication').href=source+build+'/REPLICATION.md'
  el('replication').textContent=tr('See all three training runs ↗','Vezi cele trei antrenări ↗')
  el('breakdown').hidden=!test
  if(test){
    el('types').textContent=tr('One clue, two clues or no change?','Un indiciu, două sau nicio modificare?')
    el('typeNote').textContent=tr('The first three columns cover 60 turns. The last two count each requested direction separately. Low and high are the two ends of each axis. Arrows show the change after retraining.', 'Primele trei coloane acoperă 60 de replici. Ultimele două numără separat indiciile pentru cele două capete ale axelor. Săgeata arată schimbarea după reantrenare.')
    const body=table('byType',[tr('Strategy','Strategie'),tr('No change','Fără modificări'),tr('One axis','O axă'),tr('Two axes','Două axe'),tr('Low pole','Spre centru'),tr('High pole','Spre margine')])
    const {rows,models}=effects.blind
    const parts=[0,1,2].map(n=>rows.flatMap(({signals},i)=>Object.keys(signals).length===n?[t=>t[i].pass]:[]))
    for(const d of [-1,1])parts.push(rows.flatMap(({signals},i)=>Object.keys(signals).filter(k=>signals[k]===d).map(k=>t=>t[i].actual[k]===d)))
    for(const [name,{before,after}] of Object.entries(models)){
      const row=body.insertRow()
      row.insertCell().textContent=name.replace('brainvss','brainVSS').replace('rvss','rVSS').replace('-',' → ')
      for(const checks of parts)row.insertCell().textContent=[before,after].filter(Boolean).map(t=>checks.filter(f=>f(t)).length).join(' → ')+' / '+checks.length
    }
  }
  el('axisTitle').textContent=tr('What changes the profile?','Ce modifică profilul?')
  el('axisInfo').textContent=tr('Compare the same profile detector trained on '+old.train+' and '+now.train+' messages. The original MiniLM detector stays fixed. Select a test to inspect the differences.', 'Compară același detector antrenat pe '+old.train+' și apoi pe '+now.train+' de mesaje. Detectorul MiniLM original rămâne neschimbat. Selectează testul ca să vezi diferențele.')
  el('axisSource').href=source+now.build+'/'+folder
  el('axisSource').textContent=tr('Inputs and predictions ↗','Replici și rezultate ↗')
  const collect=r=>{
    const scenes=current==='long'?['challenge','reserve','unseen','fresh']:[current]
    const result={}
    for(const key of scenes)for(const [k,n] of Object.entries(r.metrics[key]))result[k]=(result[k]||0)+n
    return result
  }
  for(const comparison of [false,true]){
    const body=table(comparison?'controlTable':'axisTable',[tr('Profile input → policy','Intrare → model'),tr('Before','Înainte'),tr('After','După'),tr('Exact','Exact'),tr('Axes found','Axe găsite'),tr('Wrong sign','Sens greșit'),tr('Extra','În plus'),tr('False updates','Modificări eronate')])
    for(const r of now.all.filter(r=>r.matched===comparison)){
      const m=collect(r),prior=old.all.find(c=>c.name===r.name)
      const row=body.insertRow()
      const label=({mini:'MiniLM',rvss:'rVSS',brainvss:'brainVSS'})[r.reader]+' → '+r.mode
      const link=tag('a',label)
      link.href=source.replace('/tree/','/blob/')+now.build+'/'+folder+'/'+r.name+'.jsonl'
      row.insertCell().append(link)
      if(prior){const p=collect(prior);row.insertCell().textContent=p.success+'/'+p.n}
      else row.insertCell().textContent='—'
      cell(row,r.mode,m.success,m.n)
      for(const v of [m.exact+'/'+m.n,m.hits+'/'+m.targets,m.opposite,m.extras,m.quiet?m.falseChanges+'/'+m.quiet:'—'])row.insertCell().textContent=v
    }
  }
  el('axisNote').textContent=tr('A turn passes if it captures all requested directions, or leaves a control unchanged. Exact also forbids extra observations. A missing reading fails. Additional observations may be plausible. False updates count changes on controls. Only the 12 new stories were written after the final release.','O replică trece dacă prinde toate axele cerute cu sensul corect, sau lasă profilul neschimbat la un control. Exact exclude și axele în plus. O formalizare lipsă înseamnă eșec. Unele axe în plus pot fi justificate. Ultima coloană arată câte controale au modificat profilul. Doar cele 12 povești noi au fost scrise după publicarea modelelor.')
  el('controlTitle').textContent=tr('Additional experiment with the same training data and MiniLM vectors','Experiment suplimentar cu aceleași date și vectori MiniLM')
  el('controlNote').textContent=tr('These controls use the trained VSS models with MiniLM input instead of syntax wires. They lack the chat’s extra language rules and learned word counts. They are only for evaluation.','Aceste două modele primesc vectorii MiniLM în locul firelor sintactice. Le-am evaluat fără regulile suplimentare ale chatului și fără frecvențele cuvintelor. Sunt doar pentru comparație.')
}
el('axisSuite').onchange=axisTable
function summary(){
  axisTable()
  const sums=names.map(name=>totals.toolVSS[name])
  const sessions=sums.reduce((n,s)=>n+s.dialogs,0)
  const turns=sums.reduce((n,s)=>n+s.turns,0)
  document.documentElement.lang=ro?'ro':'en'
  document.title='WebMeet · '+tr('Conversation benchmark','Comparația discuțiilor')
  for(const [id,en,local] of [['suite','Suite','Set'],['filter','Outcome','Rezultat'],['example','Conversation','Discuție'],['prev','Previous','Anterior'],['next','Next','Următor']])el(id).setAttribute('aria-label',tr(en,local))
  el('language').textContent=ro?'English':'Română'
  el('release').textContent='GitHub Pages · '+build+' · WebMeet'
  el('lead').textContent=tr(sessions+' discussions and '+turns+' messages per model. Replay the same cases through the public chat worker and inspect where each answer came from.',sessions+' de discuții și '+turns+' de mesaje pentru fiecare model. Vezi ce replici a primit fiecare model pe pagina publică și unde a greșit.')
  el('headline').textContent=tr('Complete chat · rVSS · default MiniLM profile','Chat complet · rVSS · profil implicit MiniLM')
  const labels2=[tr('Suite','Set'),...modes.flatMap(m=>[m+' · '+tr('turns','replici'),m+' · '+tr('complete','integral')])]
  el('after').textContent=tr('Diagram retest','Reverificarea diagramelor')+' · '+drawing.build
  el('after-note').textContent=tr('Both models initially passed 5 of 8 new diagram descriptions on 8bc3ac69643d330c. After fixes for titles, multiple paths and quoted labels, both passed 8 of 8. Here is the earlier retest. The table above includes a fresh run on the latest build and counts each case once.','Pe versiunea 8bc3ac69643d330c, ambele modele au trecut 5 din 8 descrieri noi. După corecțiile pentru titluri, trasee multiple și nume între ghilimele, ambele au trecut 8 din 8. Aici vezi retestarea de atunci. Tabelul de sus include o singură rulare pe versiunea nouă.')
  for(const [id,keys] of [['table',names],['retest',repeats]]){
  const body=table(id,labels2)
  for(const name of keys){
    const row=body.insertRow()
    const button=tag('button',tr(...labels[name.replace('retest-','')])+' ↘')
    button.onclick=()=>{
      el('suite').value=name
      el('filter').value='all'
      options()
      el('transcripts').scrollIntoView()
    }
    row.insertCell().append(button)
    for(const mode of modes){
      const s=totals[mode][name]
      cell(row,mode,s.right,s.turns)
      cell(row,mode,s.complete,s.dialogs)
    }
  }
  }
  el('notes').textContent=tr('One failed turn fails a discussion. These cases informed development. See the separate comparison above for new cases. In this table the two modes share the MiniLM detector and the diagram parser. Extra interpretations are ungraded. Branches follow the last question when a matching reply is available.','O singură eroare face ca discuția să pice testul. Aceste exemple au ajutat la dezvoltare. Vezi separat poveștile noi în tabelul de sus. Ambele strategii folosesc același detector de axe și același cod pentru diagrame. Interpretările în plus nu sunt evaluate. La ramificații, replica se alege după ultima întrebare când există o potrivire.')
  el('quality').textContent=tr('How the dialogues sound','Cum sună dialogurile')
  const grades=table('grades',[tr('LLM judge','Evaluare LLM'),tr('Naturalness','Naturalețe'),tr('Listening','Atenție'),tr('Grounding','Susținere în text'),tr('Invitation','Încurajarea discuției')])
  for(const mode of modes){
    const row=grades.insertRow()
    row.insertCell().textContent=mode
    for(const key of ['natural','listens','grounded','inviting']){
      const avg=judge.reduce((n,r)=>n+r[mode][key],0)/judge.length
      cell(row,mode,avg,5,avg.toFixed(2)+' / 5')
    }
  }
  el('limits').textContent=tr('Qwen4-35B-A3B rated '+judge.length+' complete pairs twice with anonymous labels and swapped positions. The same model wrote the two synthetic story sets. Scores are subjective. This test cannot validate a personality profile.','Qwen4-35B-A3B a notat '+judge.length+' de perechi de două ori, fără numele modelelor și cu ordinea inversată. Același model a scris cele două seturi sintetice de povești. Notele sunt subiective. Acest test nu validează psihologic profilul.')
  el('inspect').textContent=tr('Read the conversations','Citește discuțiile')
}
const suite=el('suite'),filter=el('filter'),example=el('example')
function render(){
  const name=suite.value
  const item=examples[name].find(v=>v.id===example.value)
  const box=el('turns')
  box.replaceChildren()
  el('prev').disabled=el('next').disabled=example.options.length<2
  if(!item){box.textContent=tr('No discussions match this filter.','Nu există discuții pentru acest filtru.');return}
  const url=new URL(location.href)
  url.search=new URLSearchParams({suite:name,id:item.id,...(ro?{lang:'ro'}:{})})
  history.replaceState(null,'',url)
  const score=judge.find(x=>x.key===name+'/'+item.id)
  if(score){
    const details=tag('details')
    details.append(tag('summary',tr('Read the judge’s comments','Citește observațiile evaluatorului')+' · '+modes.map(m=>m+' '+score[m].natural+'/5').join(' · ')))
    const pair=tag('div','','pair')
    for(const mode of modes){
      const side=tag('div','','side '+mode)
      side.append(tag('h4',mode),...score[mode].reasons.map(r=>tag('p',r)))
      pair.append(side)
    }
    details.append(pair)
    box.append(details)
  }
  for(const [i,a] of item.toolVSS.entries()){
    const b=item.wireVSS[i]
    const article=tag('article')
    const shared=a.say===b.say
    article.append(tag('h3',String(i+1)+' · '+(shared?a.say:tr('Different branches','Ramificații diferite'))))
    const pair=tag('div','','pair')
    for(const mode of modes){
      const t=item[mode][i]
      const side=tag('div','','side '+mode)
      side.append(tag('h4',mode))
      if(!shared)side.append(tag('strong',t.say))
      side.append(tag('p',t.reply))
      const target=Object.entries(t.goal).map(([key,value])=>key+' = '+value).join(' · ')
      side.append(tag('div',tr('Expected · ','Așteptat · ')+target,'meta'))
      if(t.records?.length)side.append(tag('div',tr('Observed · ','Observat · ')+t.records.join(', '),'meta'))
      side.append(t.errors.length?tag('div',t.errors.join(' · '),'bad'):tag('div',tr('Passed','Corect'),'pass'))
      pair.append(side)
    }
    article.append(pair)
    box.append(article)
  }
}
function options(id){
  const rows=examples[suite.value].filter(c=>{
    const pass=modes.map(m=>c[m].every(t=>!t.errors.length))
    return filter.value==='all'||(filter.value==='miss'?!pass.every(Boolean):pass[0]!==pass[1])
  })
  example.replaceChildren(...rows.map(c=>new Option(c.id,c.id)))
  if(rows.some(c=>c.id===id))example.value=id
  render()
}
function init(name,id,f='all'){
  summary()
  suite.replaceChildren(...[...names,...repeats].map(key=>new Option((repeats.includes(key)?tr('Retest · ','Retestare · '):'')+tr(...labels[key.replace('retest-','')]),key)))
  suite.value=Object.hasOwn(examples,name)?name:'reserve'
  filter.replaceChildren(new Option(tr('All','Toate'),'all'),new Option(tr('Any error','Cu erori'),'miss'),new Option(tr('One passed','Unul corect'),'different'))
  filter.value=f
  options(id)
}
el('language').onclick=()=>{ro=!ro;init(suite.value,example.value,filter.value)}
suite.onchange=filter.onchange=()=>options()
example.onchange=render
for(const [key,step] of [['prev',-1],['next',1]])el(key).onclick=()=>{
  const n=example.options.length
  example.selectedIndex=(example.selectedIndex+step+n)%n
  render()
}
init(params.get('suite'),params.get('id'))
