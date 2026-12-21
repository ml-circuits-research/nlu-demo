const ro=new URLSearchParams(location.search).get('lang')==='ro'
const el=id=>document.getElementById(id)
const put=(id,en,local)=>el(id).textContent=ro?local:en
document.documentElement.lang=ro?'ro':'en'
if(ro){
  el('language').textContent='English'
  el('language').href='./'
  el('old').href='../?lang=ro'
}
const scores=await (await fetch('./summary.json',{cache:'no-cache'})).json()
put('intro','Historical evaluation before interview training, after removing handwritten solutions. A request passes only when the resulting state or evidence meets its checks. No new training or human evaluation was performed.',
  'Evaluare dinaintea antrenării interviului, după ce am scos regulile care rezolvau cererile în locul modelelor. Verificăm ce s-a schimbat efectiv în desen sau ce dovezi există pentru răspuns. Nu am reantrenat modelele și nu avem o evaluare umană nouă.')
put('measure','Successful requests','Cereri reușite')
for(const [key,en,local] of [
  ['legacyDrawing','Drawing steps, starting each story empty','Pași de desenare, fiecare poveste începe pe tabla goală'],
  ['diagram','Complete drawings in the gallery','Desene complete din galerie'],
  ['transfer','Separate drawing requests','Cereri de desenare dintr-un set separat'],
  ['visitors','All turns across ten new conversations','Replici din zece conversații noi'],
  ['mixed','Of these, profile and drawing in one message','Dintre acestea, profil și desen în același mesaj'],
  ['completed','Complete new conversations','Conversații noi complet reușite'],
  ['knowledge','Compound factual questions with evidence','Întrebări complexe de cultură generală, cu surse'],
  ['profiling','Profile axes, unsupported at that time','Axe de profil, funcție indisponibilă atunci'],
  ['tightened','Earlier drawing conversations, stricter check','Conversații vechi de desenare, verificare mai strictă']
]){
  const row=document.querySelector('tbody').insertRow()
  row.insertCell().textContent=ro?local:en
  for(const mode of ['wireVSS','toolVSS'])row.insertCell().textContent=scores[mode][key].join(' / ')
}
put('method','The suites overlap. Each policy made predictions on 524 of the 526 main requests. Two syntax failures remain in the totals. The last row uses a separate browser replay.',
  'Unele cereri apar în mai multe rânduri. Fiecare model a făcut predicții la 524 din 526 de cereri. Cele două erori de sintaxă rămân în total. Ultimul rând provine dintr-un test separat în browser.')
put('failure','Where the models fail','Unde greșesc modelele')
put('difference','In a separate experiment on the old version we restored the expected board before each drawing step and disabled the shortcuts. wireVSS passed 27/86 and toolVSS 16/86. In sequence, a missing node can cause every later edit to fail.',
  'Într-un test separat pe versiunea veche am pregătit tabla corectă înainte de fiecare cerere și am dezactivat scurtăturile. wireVSS a reușit 27/86, iar toolVSS 16/86. Când păstrăm greșelile, un singur nod lipsă poate strica toate modificările care urmează.')
put('profile','These earlier checkpoints could remember a name. They had no operations for scoring chart dimensions. The current interview uses other checkpoints. The visitor texts are fixed and do not adapt to the assistant.',
  'Aceste versiuni puteau reține un nume. Nu aveau operații de scorare a axelor. Interviul actual folosește alte versiuni. Replicile de test sunt fixe, fără adaptare la răspunsurile primite.')
put('facts','Both models answered four short factual checks, including the population of Ecuador. Neither met all required facts and source checks on any of the 118 complex prompts. These checks measure coverage of specific fragments.',
  'Ambele modele au răspuns la patru întrebări scurte, inclusiv cea despre populația Ecuadorului. La cele 118 cereri complexe, niciun răspuns nu a inclus toate fragmentele și sursa cerute de test.')
put('history','Why earlier scores differ','De ce rezultatele vechi arătau altfel')
put('audit','In revision 0d07ff2 the drawing rules handled all 86 presentation requests and all 72 gallery drawings. Neither tool policy ran on those requests. The historical composite also included separate profiling and dialogue components. There is no comparable current percentage.',
  'În versiunea 0d07ff2, regulile au rezolvat toate cele 86 de cereri din prezentări și 72 din galerie. Modelele de tooluri nu au fost apelate la niciuna. Scorul general vechi includea și alte sisteme pentru profil și dialog. Nu avem un procent general comparabil acum.')
put('rubric','The older rubric gave wireVSS 2/32 and toolVSS 0/32. One pass included a rejected help request. Requiring a real change for edits and rejecting failed replies leaves only one successful colour and undo sequence. This stricter check was added after reviewing the results.',
  'Testul vechi acorda 2/32 pentru wireVSS și 0/32 pentru toolVSS. O conversație trecea deși o cerere de ajutor fusese respinsă. După ce am verificat și refuzurile și schimbările reale, rămâne o singură conversație reușită, cu schimbări de culoare și anularea ultimei modificări. Am adăugat verificarea după analiza rezultatelor.')
put('limits','These public examples now serve as development tests. Fresh independent conversations are needed for a release evaluation.',
  'Folosim aceste exemple publice la dezvoltare. Pentru evaluarea următoarei versiuni avem nevoie de alte conversații, pregătite separat.')
put('old','Previous results','Arhiva rezultatelor')
put('files','Prompts, predictions and checks','Mesaje, predicții și verificări')
