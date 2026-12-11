# Învățarea schemelor de rezolvare pentru semantic-goal → tools

## Propunere de implementare pentru sesiunea care continuă proiectul

**Data:** 11 decembrie 2026. **Statut:** analiză a codului curent și plan de experimente; mecanismele propuse mai jos nu sunt prezentate ca implementate.

Am analizat `nlu-demo` la commitul `206049434afa45dcfb1a87b63bb355ced607673e`, inclusiv [schema-learning-handoff.md][handoff] și [planning-diagnosis.md][diagnosis], și `goal-to-tool` la `436b3494c32d51ea61e9d59eae2a37f5f75c002f`. Instrucțiunile se adaptează la checkout-ul curent; nu cer revenirea la aceste commituri.

## 1. Recomandarea

**Da: putem acumula metode de rezolvare fără a adnota manual fiecare plan. Direcția potrivită este sinteza de programe din rezultate verificabile, urmată de învățarea fragmentelor reutilizabile și a priorităților de căutare.** Perechile problemă–răspuns oferă supervizare slabă. Problemele generate din lumi executabile pot furniza feedback automat, fără un LLM în rol de evaluator.

Aș continua proiectul, dar aș schimba unitatea experimentului. Următorul rezultat trebuie să fie: „o bibliotecă învățată permite rezolvarea unor compoziții nevăzute în același buget”. Numărul de scheme extrase sau recunoașterea unor grafuri deja rezolvate nu măsoară acest rezultat.

Propun cinci priorități:

1. Repararea reprezentării dovezilor: identitatea variabilelor între roluri, colecții, condiții și proveniență.
2. Un mediu finit care generează probleme, execută tooluri și verifică independent răspunsurile.
3. Căutare offline de programe și extragerea de **fragmente** din soluțiile găsite, cu intrări și ieșiri explicite.
4. Folosirea fragmentelor asupra obligațiilor încă deschise; măsurarea efectului înainte de antrenarea unui model neuronal.
5. Adaptarea ProofWriter și KQA Pro, apoi FinQA. Chatul și formalizatorul se evaluează separat de motorul simbolic.

Această arhitectură are precedente în DreamCoder, în sinteza de programe din denotații și în învățarea bibliotecilor cu Stitch. Preluăm mecanisme concrete; păstrăm motorul SOP și contractele lui. [R1], [R2], [R3], [R4], [R5]

## 2. Ce explică stagnarea actuală

Handoff-ul descrie corect limitele experimentului. Auditul codului indică însă câteva consecințe care trebuie să determine ordinea implementării.

| Constatare verificată | Consecință pentru învățare |
| --- | --- |
| `antiUnifyWitnesses` cere aceeași structură a întregului graf ordonat, aceleași concepte, roluri și legături; abstractizează valorile. | Nu poate extrage un fragment comun din două soluții cu forme diferite. Un fork nou nu poate fi recunoscut folosind un lanț învățat. |
| `recognizesWitness` compară grafuri complete cu același număr de noduri și sloturi. | Recunoașterea intervine după existența dovezii. Nu produce singură o descompunere pentru un goal nerezolvat. |
| `witnessedShape` acceptă numai sloturi scalare. | Colecțiile `items`, `winners`, listele de date și deciziile din familia `qo-*` sunt excluse. Minerul nu poate extrage încă dovezile principale de filtrare și selecție pe colecții. |
| Exemplele experimentului propagă în principal același șir `code` prin etape. | Testează structură și proveniență, dar nu demonstrează învățarea unor transformări precum calcul, intersecție sau comparație. |
| Egalitatea dintre sloturi se deduce din acordul valorilor în același nume de rol. | Se pierd legături contractuale precum `entity → anchor`; pot apărea egalități accidentale între valori independente. |
| `planIntuition` ordonează planuri complete, cu cost egal. | Nu reduce direct căutarea necesară pentru găsirea primului plan fezabil. Hook-ul pe candidați parțiali încă trebuie implementat. |
| Unele condiții SG sunt păstrate în `criteria`, dar nu devin obligații independente. | Un ranker nu poate compune operatori pentru condiții pe care plannerul nu le vede ca obiective. |

Surse: [extractorul și generalizatorul][proof-code], [testele][proof-tests], [contractele colecțiilor][collection-contracts], [plannerul][planner], [compilatorul compozițional][composition]. Implementarea optimizării `shareGroundedFacts` se găsește în `lib/planner.mjs`; referința la `lib/search.mjs` din handoff trebuie corectată.

Experimentul actual are șase execuții de instruire, două familii de lanțuri, opt potriviri pe aceleași familii și zero potriviri pe trei fork-uri nevăzute. Aceste rezultate susțin invarianta la schimbarea sursei/providerului, nu compunerea unor metode noi. Există și infrastructură mai veche pentru intuiție; afirmația „nu există cod de învățare” ar fi incorectă. Lipsește integrarea acestei noi reprezentări de scheme în căutarea parțială. [handoff], [proof-code]

Raportul P11 indică opt răspunsuri acceptabile din 225, față de 43 pentru GPT-2 XL; 207 cereri curente rămân fără răspuns. Pe 110 ture există cel puțin un `intent-result` asupra întregii întrebări, iar noii provideri pentru colecții nu sunt apelați. Sunt evaluări revizuite ale acelui panel, nu etichete umane perfecte sau o măsură generală a fluenței. Nu am deschis cazurile brute pentru a construi remedii după răspunsurile lor. [public-results]

Același raport nu observă ieșiri de buget în evaluările expuse ale căutării principale; pot exista limite interne de retrieval ori cutoffs auxiliare. De aceea, accelerarea căutării trebuie demonstrată pe probleme cu plan fezabil cunoscut, iar progresul public cere și o reprezentare semantică executabilă și acces la evidența potrivită. Mai mult ranking, singur, nu are încă un beneficiu public demonstrat. [public-results]

**Interpretarea mea:** stagnarea are o explicație tehnică plauzibilă. Compresorul vede prea puține structuri, exclude date importante și încă nu participă la momentul în care trebuie aleasă descompunerea. În paralel, o parte din cereri nu ajung la o reprezentare executabilă adecvată.

## 3. Trei obiecte diferite trebuie învățate

| Obiect | Intrare → ieșire | Exemplu | Verificare |
| --- | --- | --- | --- |
| **Regulă de interpretare semantică** | Subgraf SG → obligații declarative | O clasă cerută, o limită temporală și un superlativ devin apartenență, comparație temporală și extremum. | Conservarea sloturilor, domeniu de aplicare, contraexemple semantice. |
| **Fragment de rezolvare** | Obligație și premise → subobligații/operații compatibile | Filtrare după două condiții, intersecție, apoi numărare. | Contracte, legături de date, observații, evaluator independent. |
| **Strategie de episod** | Stare observată și goal rămas → următoarea acțiune | Continuă paginarea, clarifică identitatea, încearcă alt provider după un miss. | Rezultatul întregului episod și justificarea fiecărei tranziții. |

În experimentul actual se abstractizează o parte din al doilea obiect. El nu învață automat primul și al treilea.

### Ce trebuie specificat inițial

Catalogul trebuie să furnizeze semantica executabilă a primitivelor: tipuri, parametri, condiții, efecte posibile și rezultate efectiv verificabile. Cunoașterea de domeniu trebuie să spună ce reprezintă relațiile și valorile: orientare, unitate, timp, calificatori, sursă și acoperire.

Învățarea poate descoperi cum se compun aceste elemente, care fragmente se reutilizează și ce alternativă merită explorată. Pentru sensuri lipsă poate propune ipoteze dintr-un spațiu declarat. Răspunsul final, luat singur, nu identifică unic nici semantica cuvintelor, nici programul corect.

### Prima extensie a compilatorului

În `skills/compositional-query/index.mjs` există deja evidența sloturilor interpretate și a celor rămase. În `skills/typed-obligations/projection.mjs` există un compilator explicit, dar restrâns la o familie de clasă–eveniment–dată–extremum. Extinde aceste suprafețe cu reguli locale, independente de provider, care produc obligații conectate și păstrează legăturile cu sloturile originale. [composition], [projection]

O regulă trebuie să declare: structura SG admisă, condițiile de tip și sens, sloturile consumate, obligațiile produse și egalitățile dintre roluri. Restul sloturilor rămân pending. Numai regulile validate intră în compilatorul normal.

Se pot căuta asemenea reguli din exemple, dar separat de minerul de planuri. Enumeră asocieri compatibile între un subgraf SG și operatori semantici declarați; testează interpretările pe mai multe probleme și pe modificări care schimbă răspunsul. Nu învăța o mapare de forma „această întrebare → acest provider”. Dacă un slot nu are nicio interpretare justificată, păstrează explicit lipsa; nu promova interpretarea doar fiindcă produce numărul așteptat.

**Gramatica inițială a ipotezelor** trebuie să fie finită: identitate, proiecție relațională, join, apartenență la clasă, prag explicit, intersecție, cardinalitate și extremum asupra unui domeniu declarat. Fiecare candidat precizează variabila răspunsului și contabilizează fiecare slot original. Predicatele de domeniu sunt parametri legați prin mapări de sens susținute de surse; două predicate cu aceleași tipuri nu sunt interschimbabile. O negație, cuantificare sau calificare care nu are operator compatibil rămâne nesuportată și împiedică declararea unui răspuns complet.

## 4. Bucla de învățare propusă

### 4.1. Separă intrările solverului de evaluator

Un episod de instruire conține patru componente, cu acces distinct:

| Componentă | Cine o vede |
| --- | --- |
| Cererea SG, contextul observat, catalogul permis și bugetele | Solverul |
| Lumea/sursa simulată, accesibilă numai prin tooluri | Adaptoarele de execuție |
| Răspunsul așteptat sau predicatul final de verificat | Evaluatorul offline |
| Programul generator ori programul de referință, dacă există | Evaluatorul; minerul numai în brațul explicit supervizat procedural |

În învățarea din răspunsuri, semnalul de evaluare poate ghida sinteza offline. Valoarea gold nu devine o premisă, o constantă disponibilă programului sau o caracteristică a rankerului. La test, evaluatorul rulează după episod și nu mai transmite feedback solverului.

Primele episoade folosesc SG generat sau revizuit și observații structurate. Aceasta izolează capacitatea de planificare. Evaluarea cu formalizatorul real se păstrează ca braț separat; nu dispare din produs.

### 4.2. Generează probleme cu soluții, fără a da soluția solverului

Construiește lumi mici cu entități, relații, tipuri, valori și surse finite. Generează expresii/obligații tipate și execută un program martor pentru a verifica fezabilitatea. Calculează răspunsul și printr-un evaluator independent, de exemplu interogări relaționale directe sau un algoritm de referință scris separat de tooluri.

Cererea expusă descrie rezultatul dorit. Nu include pașii programului martor sub forma unor subtasks artificiale. Dacă inputul enumeră deja fiecare apel necesar, experimentul măsoară execuția unui plan furnizat, nu descoperirea lui.

Pornește cu programe de una–două operații, apoi crește compoziția când solverul produce suficiente soluții verificate. Un pool de probleme ușoare rămâne permanent, pentru a împiedica uitarea. Generează mai des familiile aflate lângă frontiera de reușită și păstrează separat familiile încă neexprimabile în catalog.

**Curriculum propus; aceste zece familii nu sunt declarate toate implementate în learnerul curent:**

| Familie | Ce se cere | Ce trebuie să poată reutiliza sistemul |
| --- | --- | --- |
| 1. Legătură relațională | Proprietatea unui obiect găsit prin altă relație | Traversare, identitate și proiecție. |
| 2. Selecție conjunctivă | Elementele care respectă simultan două condiții | Două verificări și intersecție cu necunoscut explicit. |
| 3. Extremum condiționat | Cel mai recent/mai mic membru eligibil | Restricții, valoare ordonabilă, egalități și acoperirea sursei. |
| 4. Numărare condiționată | Câți membri eligibili există | Deducerea apartenenței înainte de cardinalitate exactă. |
| 5. Comparație de agregări | Care dintre două grupuri are mai mulți membri eligibili | Două ramuri, subpremise partajate, comparație finală. |
| 6. Calcul cu unități | Diferență, raport sau variație procentuală | Citiri independente, normalizare și operații în ordinea corectă. |
| 7. Deducție | Ce rezultă din fapte și reguli date | Lanțuri, antecedente multiple și reutilizarea subdovezilor. |
| 8. Abducție | Ce fapt ar face concluzia demonstrabilă | Regresie, completarea unei premise, minimizarea ipotezelor. |
| 9. Observație incompletă | Răspuns după paginare, ambiguitate ori miss | Decizie dependentă de observație și reluarea planificării. |
| 10. Corectare conversațională | Aceeași cerere, dar cu alt an, alt grup sau alt criteriu | Invalidarea dependentă de suport și reutilizarea faptelor încă valabile. |

Pentru fiecare familie, inventariază întâi toolurile existente în `tools/default` și `skills`; completează contractele ori adaptoarele lipsă. Nu adăuga un tool care rezolvă integral fiecare familie: ar ascunde exact compoziția pe care vrem s-o măsurăm.

### 4.3. Caută programe offline

Folosește inițial regresia existentă prin efectele contractelor, cu buget offline mai mare decât bugetul unei replici de chat. În micro-lumi, compară și o enumerare după cost pentru fragmentul pur. Nu introduce de la început reinforcement learning complex.

Pentru fiecare goal, păstrează o mulțime limitată de programe candidate care trec evaluatorul. Diferențiază programele după structură semantică și suport, nu după numele providerilor. Un singur program gold nu este obligatoriu: două metode diferite pot fi corecte.

Pruning-ul sigur pornește de la tipuri, unități, efecte incompatibile, variabile imposibil de legat și contradicții demonstrate. Timeout-ul este cenzurare. Un provider care nu răspunde nu dovedește că metoda sau faptul sunt false.

Începe cu memoizare locală unei invocări. Pentru fezabilitate sau eșec, cheia trebuie să păstreze obiectivul, egalitățile, starea/sursa, versiunea catalogului și politicilor, scopul execuției, acțiunile excluse, contextul ciclurilor și adâncimea rămasă, ori să existe o demonstrație că rezultatul este independent de câmpurile omise. Un cache de candidați faptuali imuabili, cu binding-uri reconstruite, este mai simplu și trebuie tratat separat. Nu memora ieșirea de buget ca imposibilitate. Rezultatele ipotetice nu devin observații; echivalența pe câteva lumi nu autorizează o rescriere semantică universală.

### 4.4. Elimină programele corecte accidental

Când mai multe programe produc răspunsul de train, caută o lume mică în care rezultatele lor diferă. Evaluatorul independent decide care respectă cererea. Folosește modificări precise: schimbarea maximului, un membru care trece numai una dintre restricții, o egalitate, o mulțime goală, o dată pe limită, o unitate diferită sau o dovadă necunoscută.

Acesta este un mecanism apropiat de sinteza ghidată de contraexemple. Pentru QA, Pasupat și Liang au studiat explicit folosirea unor lumi fictive pentru eliminarea programelor care produc răspunsul corect din motive greșite; acolo răspunsurile lumilor noi necesitau adnotare suplimentară. La noi, lumile generate au un evaluator executabil. Pe date reale, fără asemenea evaluator, nu fabricăm automat un răspuns gold pentru lumea modificată. [R5], [R6]

### 4.5. Extrage fragmente și învață o bibliotecă

Din fiecare execuție verificată, reconstruiește DAG-ul operațiilor și al observațiilor folosite. Enumeră fragmente conexe de 2–5 operații ca prim plafon experimental. Pentru fiecare fragment, declară toate premisele care intră din exterior și toate rezultatele folosite în exterior.

Canonicalizează identificatorii variabilelor și ordinea premiselor numai unde semantica permite permutarea. Păstrează ordinea argumentelor la diferență, raport și relații orientate. O premisă partajată rămâne un singur nod, cu mai mulți consumatori.

Aplică anti-unificarea pe aceste fragmente aliniate, apoi selectează o bibliotecă mică. Un criteriu inițial este reducerea lungimii descrierii corpusului după adăugarea costului noii scheme. **Promovarea în runtime cere și economie de căutare pe validare.** Compresia jurnalelor nu garantează accelerarea plannerului.

Stitch este un comparator offline potrivit pentru compresia programelor existente. Pentru DAG-uri cu proveniență, garduri și stări trebuie un adaptor care păstrează legăturile; aplatizarea într-un arbore prin duplicarea citirilor poate modifica sensul și costul. Nu este necesar să portăm Stitch în browser pentru primul experiment. [R2]

### 4.6. Aplică fragmentul înainte de existența soluției

Indexează biblioteca după semnătura efectului de ieșire, tipuri, roluri și condiții. Separă două algoritme.

**Primul experiment: ghidaj fără expansiune.** Matcherul evaluează compatibilitatea fragmentelor cu ramurile native parțiale deja construite. Scorul ordonează numai candidații cu aceeași limită inferioară de cost. Nu creează subobligații, nu schimbă eligibilitatea și nu adaugă apeluri. Măsoară numărul de egalități de cost, potriviri, decizii influențate și timpul matcherului. Dacă hook-ul rareori se activează, un rezultat nul nu testează convingător utilitatea fragmentelor.

**Al doilea experiment: expansiune de capabilități compuse.** Abia aici, pentru o obligație deschisă:

1. Unifică efectul fragmentului cu obligația.
2. Verifică egalitățile, unitățile, sursa/revizia și condițiile aplicabile.
3. Leagă premisele deja observate; restul devin subobligații deschise.
4. Lasă plannerul să aleagă providerii instalați, prin propriile contracte.
5. Execută un pas permis; verifică observația și replanifică.

Aici apare transferul structural: un fragment de restricție și unul de numărare, învățate în soluții diferite, pot contribui la o comparație nouă între două grupuri. Semantica operațiilor rămâne declarată. Două operații cu aceleași tipuri, precum adunarea și înmulțirea, nu devin interschimbabile.

În ambele experimente păstrează căutarea obișnuită și toate alternativele. O schemă nu produce fapte și nu conține un provider obligatoriu. Dacă se testează ulterior priorități mai agresive, raportează explicit schimbarea garanțiilor de optimalitate și efectul bugetului; păstrarea ramurilor în coadă nu garantează explorarea lor într-un buget finit.

### 4.7. Învață prioritățile după apariția unui semnal util

Pornește cu scor structural și un model liniar mic. Un encoder de graf sau un MLP poate urma dacă aduce un câștig măsurat. Intrările utile sunt obligațiile rămase, tipurile și egalitățile, premisele observate, costul, adâncimea și bugetul. Identificatorii cazurilor, providerilor sau răspunsurile gold nu sunt caracteristici.

Înregistrează mai multe soluții valide și alternativele neexplorate. Codul existent `lib/intuition/dataset.mjs` poate eticheta drept nerelevantă o dovadă nefolosită în demonstrația aleasă. Pentru noul learner, o asemenea etichetă trebuie tratată ca preferință contextuală sau exemplu neetichetat: altă soluție validă ar putea folosi acel fapt. [legacy-labels]

## 5. Exemplu concret: de ce un singur răspuns nu ajunge

Folosesc forma SG deja admisă de familia de obligații tipate; vocabularul declară sensul lui `publish`, clasa `report` și ordonarea temporală. [projection]

```sop
@answer semantic-goal.query concept="report" property=$event most="late"
@event semantic-goal.info concept="publish" agent=$owner time=$window
@owner semantic-goal.query name="Linden"
@window semantic-goal.info concept="date" relation=after theme="2020-01-01"
```

Sensul cerut: cel mai recent raport publicat de Linden după limita dată. Considerăm o sursă finit enumerată, completă, cu identitatea editorului deja verificată. Toate datele din exemplul numeric sunt la 1 ianuarie din anul indicat.

Am executat pentru această analiză un experiment separat, foarte mic, cu opt programe enumerate mecanic: filtrul de clasă prezent/absent × filtrul temporal prezent/absent × minimum/maximum. Primitivelor și evaluatorului li se furnizează semantica; enumeratorul nu primește combinația corectă.

| Lume | Datele sursei | Răspuns independent | Programe rămase după toate lumile de până aici |
| --- | --- | --- | ---: |
| W0 | `r1: report, 2021`; `r2: report, 2023`; `n1: note, 2022` | `r2` | 4 din 8 |
| W1 | Aceleași rapoarte; nota `n1` are data 2024 | `r2` | 2 |
| W2 | `r1: report, 2018`; `r2: report, 2019`; `n1: note, 2024` | Mulțime goală | 1 |

În W0, maximum peste toate obiectele dă accidental răspunsul corect. W1 elimină metodele care nu verifică tipul. W2 elimină metoda care ignoră limita temporală. Rămâne combinația cu ambele filtre și maximum.

Acestea sunt rezultate efectiv obținute într-un enumerator auxiliar, nu rezultate ale learnerului `goal-to-tool`. Experimentul dovedește numai identificarea în această gramatică finită de opt programe. Demonstrează însă de ce exemplele negative relevante și cazurile cu rezultat gol sunt mai informative decât mii de redenumiri ale lui W0.

După validare, ceea ce merită învățat este compoziția filtrare–ordonare, parametrizată prin clasă, limită și descriptorul valorii. Numele Linden, ID-ul `r2` și anul 2023 nu intră în bibliotecă. Transferul de la dată la altă mărime cere un descriptor de ordine și unitate compatibil, nu o substituție liberă a cuvintelor.

## 6. Reprezentarea schemelor: modificări concrete

### 6.1. Egalități derivate din contracte

Reprezentarea curentă `proof-schema.slot` poate exprima două roluri legate de aceeași gaură tipată. De exemplu, următorul fragment ilustrativ folosește schema existentă:

```sop
@n0 proof-schema.obligation concept="answer" polarity="positive" kind="pure" need=$n1
@n1 proof-schema.obligation concept="resolved" polarity="positive" kind="read"
@h0 proof-schema.hole datatype="string"
@s0 proof-schema.slot owner=$n0 role="entity" hole=$h0
@s1 proof-schema.slot owner=$n1 role="anchor" hole=$h0
```

El exprimă egalitatea `answer.entity = resolved.anchor`. Nu este un circuit executabil și nu reprezintă un catalog complet. Problema actuală este că generalizatorul nu derivă această legătură între nume de rol diferite. [proof-schema], [proof-code]

Păstrează originea variabilelor înainte de înlocuirea lor cu valori. `loadCatalog` deține variabilele parametrilor, efectelor și premiselor; plannerul le redenumește împreună în instanța operatorului. Explicația emisă pierde o parte din această informație. Adaugă în traseul verificat ordinalul efectului ales, ordinalul premisei și identitatea normalizată a variabilei/portului. [contracts], [planner]

Construiește clasele de egalitate din aceste legături, de exemplu prin union-find. Două valori observate identice nu unesc automat două clase. Redenumirea providerului nu modifică legătura; schimbarea unei premise sau revizii incompatibile trebuie să invalideze potrivirea.

### 6.2. Colecții și condiții

Extinde extractorul să citească descriptorii de tip existenți pentru liste și recorduri. Prima versiune poate păstra o colecție ca valoare tipată întreagă și poate urmări contractele care o produc/consumă. Nu învăța membrii concreți ai listei ca elemente ale metodei.

O listă nu devine automat mulțime: deduplicarea, ordinea și egalitatea trebuie să respecte tipul declarat. Un handle ulterior pentru colecții mari trebuie să includă identitate, tip de element, sursă, revizie și domeniu de enumerare. Handle-ul singur nu dovedește completitudinea.

Condițiile, politicile și polaritatea trebuie fie reprezentate structural, fie să producă abstention la extragere. Nu relaxa această regulă pentru a crește numărul de exemple. Pentru primul lot de colecții, suportul `read`/`pure` și condițiile deja modelate sunt suficiente.

### 6.3. Contractul propus pentru versiunea următoare

Extinde familia `proof-schema`; nu introduce un al doilea catalog de tooluri. Următoarele sunt cerințe de schemă pentru implementare, nu wire types deja existente:

| Componentă nouă | Date obligatorii | Invariantă verificată |
| --- | --- | --- |
| Fragment | Rădăcini de rezultat, noduri de corp, premise de frontieră, versiune | Toate referințele sunt deținute; fiecare dependență externă apare la frontieră. |
| Operație abstractă | Semnătura semantică, porturi tipate, condiții | Fără provider fix; niciun efect disponibil înainte de observație. |
| Legătură de date | Port producător, port consumator, origine contractuală | Egalitate justificată de binding, nu de coincidența valorilor. |
| Condiție | Expresie tipată, variabile libere, loc de aplicare | Nu se omite la abstractizare, încărcare ori expansiune. |
| Evaluare a schemei | Set de instruire, split, număr de familii, costuri, contraexemple | Separată de corp; ID-urile exemplelor nu sunt accesibile matcherului. |
| Ipoteză de completare | Tipul lipsei, premisa blocată, propunere, proveniență, statut | Nu intră în contextul faptelor observate prin simpla propunere. |

Declară fiecare tip ca `closed=true`, cu sloturi și referințe verificabile în `schema.sop`. Un câmp necunoscut, un gard neinterpretat sau un fragment fără proprietar trebuie respins. Documentează această extensie sub `docs/learning/`; exemplele publice rămân SOP.

## 7. Cum propune sistemul informațiile lipsă

Această componentă trebuie implementată ca **abducție cu un spațiu limitat de ipoteze**, separată de adăugarea faptelor în memorie.

### 7.1. Exemplu verificabil

Consideră regula: dacă A este părinte al lui B și B este părinte al lui C, atunci A este bunic al lui C. Sunt cunoscute relațiile Ana–Bogdan și Dan–Cai. Întrebarea este dacă Ana este bunica lui Cai.

Regresia regulii produce, între altele, două completări alternative de câte un fapt: Bogdan este părinte al lui Cai; sau Ana este părinte al lui Dan. Fiecare ar face concluzia demonstrabilă. Niciuna nu este demonstrată de faptul că ar fi utilă.

Aceasta este foarte aproape de sarcina de abducție din **ProofWriter**: pentru o concluzie Q nedemonstrabilă, identifică un fapt nou, diferit de Q, care ar face Q derivabil. Datasetul oferă această sarcină în regim open-world. Putem verifica simbolic utilitatea ipotezelor fără LLM. [D1]

### 7.2. Algoritmul pentru prima versiune

1. Colectează frontiera de premise nesatisfăcute și păstrează interpretarea SG originală.
2. Alege numai predicate abducibile declarate, cu tipuri și un domeniu finit de entități. Nu permite asumarea directă a concluziei sau a rezultatului așteptat.
3. Generează candidați prin unificarea frontierelor cu aceste predicate. Începe cu un singur fapt ipotetic; explorează două numai într-un experiment distinct.
4. Rulează demonstrația într-un context ipotetic separat. Verifică dacă ipoteza ar permite atingerea goal-ului și dacă produce contradicții explicite.
5. Păstrează alternativele minimale: elimină seturile de ipoteze care conțin un subset deja suficient. Bugetul depășit nu înseamnă că nu există o explicație.
6. Cere o observație, o confirmare de sens sau o clarificare pentru candidatul ales. Numai validarea corespunzătoare îl poate promova.

Pentru lumi sintetice, evaluatorul poate verifica existența faptului în starea completă. Pentru lumea reală, o dovadă ipotetică arată ce merită căutat, nu ce este adevărat.

### 7.3. Nu toate lipsurile sunt fapte

| Diagnostic | Candidat de completare | Cum se validează |
| --- | --- | --- |
| Premisă factuală absentă | Un fapt despre o entitate | Sursă observată ori răspuns explicit al utilizatorului, cu proveniență. |
| Sens nealiniat între SG și sursă | Mapare de predicat, orientare și roluri | Documentația sursei, exemple independente și contraexemple. |
| Tipuri sau unități incompatibile | Conversie declarată | Implementare, domeniu de aplicare și teste numerice. |
| Condiție SG păstrată, dar necompilată | Regulă locală SG → obligație | Teste de conservare a sensului și modificări care schimbă răspunsul. |
| Nicio descompunere exprimabilă | Operator ori relație derivată nouă | Contract, algoritm și verificare pe probleme separate de cele care au motivat propunerea. |
| Acoperire insuficientă | Continuare de citire ori certificat de acoperire | Evidența sursei pentru domeniul exact. |
| Plan fezabil, buget insuficient | Fragment, prioritate sau mai mult timp offline | Replay cu același goal și aceleași date; nu se adaugă un fapt. |
| SG posibil greșit | Altă interpretare candidat | Reader/clarificare, păstrând cererea și interpretarea inițiale. |

Există deja investigații de metadate în `skills/property-hypotheses`: ele păstrează diferența dintre ipoteza semantică și relația dovedită. Extinde acest model de statut, în loc să creezi o a doua cale de confirmare implicită. [hypotheses]

### 7.4. Rolul economic al LLM-ului

LLM-ul poate primi o întrebare îngustă: „Acest predicat înseamnă data publicării sau data ultimei modificări? Iată definiția și două exemple.” Poate confirma, infirma sau indica incertitudine și o sursă. Nu trebuie să genereze întregul plan pentru fiecare episod.

Alege asemenea întrebări acolo unde răspunsurile posibile separă cele mai multe ipoteze încă plauzibile. O aproximare simplă este împărțirea cât mai echilibrată a candidaților rămași, ponderată cu numărul de probleme de train afectate și costul verificării. Acesta este un mecanism de achiziție activă a cunoașterii, nu o regulă care face adevărată confirmarea modelului.

Persistă propunerea, justificarea, sursa și statutul: propusă, respinsă, încă nehotărâtă, validată pentru un domeniu. „LLM a spus da” rămâne proveniența unei opinii. O regulă adoptată are nevoie de verificările sale; un fapt real de o sursă. Pentru inducția de reguli pure, Popper și MetaAbd sunt comparatoare offline relevante, cu propriul limbaj de ipoteze și propriile premise. [R7], [R8]

## 8. Dataseturile pe care le-aș folosi

### 8.1. ProofWriter / RuleTaker: primul laborator pentru logică și abducție

Distribuția include fapte, reguli, întrebări și reprezentări formale; există variante open-world/closed-world și fișiere pentru pași de inferență și abducție. Arhiva oficială a fost verificată prin citire parțială: include `meta-stage` și `meta-abduct`. RuleTaker oferă generator și instrumente de etichetare. [D1], [D2], [D3]

**Adaptor propus:** convertește reprezentările formale ale intrărilor în SOP. La solver ajung faptele inițiale, regulile și întrebarea; răspunsurile, dovezile și pașii de referință stau la evaluator. Folosește train pentru 1–3 pași și rezervă compoziții/dependențe mai dificile pentru transfer. Unknown rămâne distinct de fals.

Împarte datele după identitatea **teoriei originale înainte de expandare**. Întrebările, pașii `meta-stage` și cazurile `meta-abduct` derivate din aceeași teorie rămân în aceeași partiție. Aplică aceeași regulă variantelor și contraexemplelor generate din aceeași lume de origine; separarea doar pe rânduri sau adâncime poate reutiliza aproape aceeași demonstrație în train și test.

Un motor logic poate rezolva deja multe asemenea probleme fără învățare. Câștigul de măsurat este economia de căutare și folosirea subdovezilor, plus propunerea exactă a frontierelor lipsă. Nu prezenta rezultatul ca descoperire autonomă a regulilor logicii.

Licența codului RuleTaker este Apache-2.0; distribuția ProofWriter separată trebuie verificată distinct în manifestul importului. Arhiva inspectată nu include un fișier LICENSE. [D2], [D3]

### 8.2. KQA Pro / KoPL: cea mai apropiată sursă publică de compoziția dorită

KQA Pro are 117.970 de întrebări, KB inclusă și programe KoPL/SPARQL. KoPL oferă 27 de funcții executabile pentru entități, relații, concepte, atribute, calificatori și operații de colecție. Este un punct de pornire mai direct decât importul unui KB uriaș fără probleme executabile asociate. [D4], [D5], [D6]

**Adaptor propus:** expune funcțiile elementare relevante prin contracte SOP și păstrează suportul faptelor/calificatorilor. Începe cu un subset cu semantică bine acoperită; publică atât scorul pe subset, cât și acoperirea față de total. Nu folosi un singur tool care execută programul gold sau rezolvă întrebarea întreagă.

Executorul oficial poate rula offline în Python ca referință. Pentru servire în browser, portează subsetul ales și verifică diferențial rezultatele, inclusiv ordine, duplicate, unități și date. Nu presupune portabilitate doar fiindcă intrarea este SOP.

Splitul original este aleatoriu. Adaugă un split după structura canonică a programului, cu constantele eliminate; deosebește operatorii noi de combinațiile noi ale operatorilor cunoscuți. Datele KQA Pro sunt declarate CC BY-SA 4.0, în timp ce codul baseline și KoPL sunt MIT. [D4], [D5], [D6]

### 8.3. FinQA: calcul cu evidență în tabele

FinQA furnizează documente/tabele, întrebări, programe și rezultate de execuție. README-ul avertizează că suportul gold furnizat pentru reproducere nu este intrare legitimă pentru inferență integrală. [D7], [D8]

**Adaptor propus:** citire celulă/rând, identificare perioadă și unitate, normalizare, diferență, raport și agregare. Separă experimentul cu tabel deja formalizat de cel cu document complet. La inferență exclude `program`, `program_re`, `gold_inds`, `exe_ans` și orice câmp derivat din răspuns.

Grupează suplimentar testele după document și structură de calcul. Variează valorile, zerourile, semnele și unitățile. Un rezultat numeric egal pe un singur tabel nu certifică programul. Păstrează licența și proveniența fiecărei surse importate în manifest.

### 8.4. Surse secundare

| Sursă | Utilizare recomandată | Limită care contează aici |
| --- | --- | --- |
| Break / QDMR | Inventar de decompoziții și candidați de structură | Pașii în text nu sunt automat tooluri cu argumente legate; nu există un evaluator executabil uniform pentru toate exemplele. [D9] |
| CFQ | Model de protocol pentru generalizare compozițională și splituri MCD | Parsarea în SPARQL este un test diferit de bucla agentică; execuția cere o sursă compatibilă. [D10] |
| TextWorld | Observație, explorare și replanning într-un mediu textual | `EnvInfos.facts` poate expune toate faptele lumii; nu se oferă agentului într-un test declarat cu observație parțială. [D11] |
| MiniGrid / BabyAI | Alternativă cu simulator și observații structurate pentru episoade reactive | Măsoară control secvențial; rezultatele nu sunt o măsură de QA sau de fluență conversațională. [D12] |

Nu aș începe cu multe dataseturi simultan. Ordinea utilă este: **curriculum nativ → ProofWriter și KQA Pro → FinQA → mediu reactiv extern**. MathQA și ScienceWorld, deja menționate în handoff, pot rămâne pe lista ulterioară; nu sunt necesare pentru a decide dacă primul mecanism de învățare funcționează.

### 8.5. Trei regimuri care trebuie raportate separat

| Regim | Ce se folosește la instruire | Ce poate demonstra |
| --- | --- | --- |
| Generare proprie | Lumi, primitive și evaluator definite în proiect | Autoinstruire prin execuție în limbajul furnizat. |
| Numai răspuns | Problemă/context și feedback asupra rezultatului | Descoperirea programelor fără trasee adnotate. |
| Programe de train | Și programele/dovezile de referință | Bootstrap procedural al bibliotecii. |

Toate sunt utile. Ultimul regim nu trebuie numit învățare numai din răspunsuri. O traducere a programului gold în subtasks SG este potrivită pentru testarea adaptorului, dar nu pentru măsurarea descoperirii planului.

## 9. Cum păstrăm bucla reactivă gestionabilă

În prima etapă, învață compoziții `read`/`pure` pe snapshoturi stabile. Introdu apoi observații lipsă, paginare, schimbarea reviziei și clarificări. Pentru operații care modifică lumea, pornește într-un simulator și păstrează regulile existente de identitate, autorizare și reconciliere a operațiilor.

Un circuit de apel pentru iterația curentă poate rămâne aciclic. Reacția la un rezultat diferit aparține executive-ului: acesta validează observația, actualizează starea și generează alt circuit. Nu este necesar să introduci un `while` ascuns în schema învățată.

De exemplu, un fragment produce candidați, dar enumerarea este parțială. Goal-ul pentru maximum verificat rămâne deschis, cu obligația de acoperire. Un provider de continuare poate satisface acea obligație. Dacă sursa declară că nu poate continua, se prezintă un rezultat parțial cu domeniu explicit; maximum observat nu devine maximum global.

Pentru învățarea strategiei, episodul trebuie să păstreze mai mult decât traseul reușit: observațiile alternative, premisele invalidate, acțiunile disponibile și bugetele. Antrenează ulterior o prioritate asupra acțiunilor eligibile sau a fragmentelor, iar executive-ul păstrează verificarea și alegerea efectivă.

### Tooluri care întorc text

`makeSemanticToolObservation` și `parseObservation` oferă deja o limită tipată pentru observații, inclusiv transportul faptelor declarate în circuite SG. Nu trebuie trimis un rezultat determinist prin formalizatorul NL doar pentru a reveni la simboluri. [observations]

Un tool textual are nevoie de un adaptor declarat: acesta păstrează textul și sursa, extrage fapte candidate, atașează suportul și indică incertitudinea. Validitatea formei SG nu dovedește sensul extras. Testează separat acest adaptor; apoi injectează erori controlate de extragere în episoadele reactive. Astfel poți măsura dacă sistemul cere clarificări și recuperează, în loc să atribui orice eșec minerului de scheme.

## 10. Viteză, CPU și cunoaștere foarte mare

Învățarea offline și latența conversațională au bugete diferite. Putem cheltui mult mai mult pe găsirea și verificarea metodelor, apoi instala o bibliotecă mică și un scorer ieftin. Nu avem încă o măsurătoare care să garanteze viteza finală a acestei propuneri.

Pentru runtime, separă trei volume:

| Volum | Mecanism propus |
| --- | --- |
| Fapte în KB | Indici pe relații/roluri/chei și citiri limitate prin sursă; plannerul nu încarcă întregul KB. |
| Fragmente în bibliotecă | Indici pe efect, tipuri și condiții; matching limitat pe candidați compatibili. |
| Alternative de plan | Regresie, partajare corectă, memoizare contextuală și priorități în buget. |

Numărul de fapte și numărul de planuri sunt două probleme de scalare diferite. Miliarde de fapte nu compensează lipsa unei relații semantice sau a unui operator; mai multe scheme pot crește costul căutării dacă nu sunt selectate bine.

Ca punct de pornire experimental, poți limita fragmentele la 2–5 operații, biblioteca la câteva sute de candidați și shortlistul la câteva zeci. Sunt configurații de măsurat, nu limite demonstrate. Un cutoff al shortlistului afectează numai ghidajul; căutarea ordinară rămâne disponibilă. Nu elimina premise factuale numai pe baza scorului neuronal.

Raportează separat timpul compilării SG, selecției schemelor, căutării, I/O, verificării și formulării CNL. Măsoară CPU-ms, mediană/p95, memorie, expansiuni până la prima dovadă și expansiuni cumulate în episod. Compară rece/cald și declară hardware-ul. Un timp bun în micro-lumi nu este benchmark la scară de miliarde.

## 11. Plan de implementare și criterii de acceptare

Toate numele de module noi din tabel sunt propuneri. Caută echivalentele existente înainte de a crea duplicate.

| Etapă | Loc și livrabil | Condiția de încheiere |
| --- | --- | --- |
| A. Diagnostic | `docs/learning/baseline.md`; instrumentare în compilator și planner | Distinge eroare SG, condiție necompilată, mapare lipsă, operator lipsă, observație lipsă și buget. Raportează aria în care există efectiv un plan exprimabil. |
| B. Dovadă reutilizabilă | Extensie `skills/proof-schemata/` și proveniență de binding în `lib/planner.mjs` | Cross-role corect, colecții admise, condiții conservate; două constante egale accidental rămân independente. |
| C. Mediu și sinteză | Module propuse `learning/episodes.mjs`, `learning/synthesize.mjs`, `learning/evaluate.mjs` | Redescoperă programe din goal și feedback, fără program martor expus; evaluator independent. |
| D. Fragmente | Modul propus `learning/fragments.mjs`; bibliotecă SOP | Extrage subgrafuri din soluții diferite și oferă premise/efecte explicite. |
| E. Ghidaj | Hook opțional pentru candidați parțiali; expansiunea compozitelor într-un experiment separat | Beneficiu la buget fix pe structuri nevăzute și provideri substituiți; zero fapte create de scorer. |
| F. Ipoteze | Modul propus `learning/abduction.mjs`; reutilizarea investigațiilor existente | Pe micro-lumi, găsește completări minimale corecte; păstrează separat ipoteza și observația. |
| G. Import | Adaptoare de dataset, manifest de proveniență și splituri | ProofWriter și subset KoPL verificabile; train și evaluare separate. |
| H. Chat | Integrarea prin intrarea publică existentă, documentată în `docs/learning/chat-evaluation.md` | Câștig demonstrat și cu readerul real, plus corectări și clarificări multi-turn. |

### Primul experiment care merită executat

Folosește trei familii cu transformări reale și o structură compusă ținută pentru test: de exemplu selecție, numărare și compararea a două numărări. Inventariază mai întâi contractele necesare. Câteva sute de episoade sunt suficiente pentru primul diagnostic; zece mii de redenumiri nu adaugă diversitate structurală.

Compară pe aceleași probleme și cap-uri:

1. Căutare ordinară, fără scheme.
2. Aceeași căutare cu euristică structurală neînvățată.
3. Aceeași căutare cu fragmente învățate și hook parțial.
4. Separat, fragmente expandabile ca muchii de căutare compuse.

Fixează înainte pragul practic pentru continuare, de exemplu cel puțin 20% economie de expansiuni pe problemele rezolvate de ambele brațe sau un câștig clar de probleme verificate în același buget. Acesta este un prag de proiect propus, nu o performanță obținută. Raportează și regresiile, costul matcherului și numărul real de decizii influențate. Un baseline deja aproape perfect și foarte rapid nu oferă spațiu util pentru evaluarea unui ranker.

### Teste obligatorii pentru afirmația de generalizare

- **Transfer de structură:** testul combină fragmente cunoscute într-un DAG absent din instruire; operatorii de bază rămân disponibili.
- **Substituție:** se schimbă providerii și ordinea catalogului, fără schimbarea interpretării goal-ului.
- **Date diferite:** modificarea unei observații relevante schimbă rezultatul ori împiedică încheierea dovezii.
- **Egalități:** legătura dintre roluri diferite se păstrează; coincidențele de valoare nu creează legături noi.
- **Efecte multiple:** un tool cu două efecte compatibile păstrează identitatea efectului ales înainte de substituția valorilor.
- **Condiții:** tip, unitate, polaritate, calificator, sursă, revizie și acoperire nu se pierd.
- **Interpretări:** `after`/`since` la limită, maximum/minimum, schimbarea clasei și inversarea rolurilor produc obligațiile corespunzătoare; condițiile nesuportate rămân pending.
- **Mapări semantice:** două predicate care coincid pe train sunt separate printr-un contraexemplu; noul provider nu cere editarea punții SG.
- **Reutilizare:** o premisă furnizată inițial scurtează execuția; un suport invalidat nu se reutilizează.
- **Contraexemple:** există egalități de extremum, mulțimi goale, necunoscut și limite temporale exacte.
- **Bibliotecă defectă:** o schemă necunoscută sau invalidă nu blochează căutarea de bază și nu injectează fapte.
- **Feedback cenzurat:** un timeout nu devine exemplu logic negativ; un fapt nefolosit nu devine automat nerelevant.
- **Independența evaluării:** răspunsul, programul martor, starea ascunsă și identificatorii de caz nu apar în intrări/features.

### O problemă de reproducibilitate deja semnalată

Handoff-ul declară o dependență de checker: suportul `decimal` necesar verificării unor scheme era încă într-o modificare upstream necomisă. Înainte de o versiune distribuită, fixează un checker publicat compatibil sau coordonează migrarea. Nu înregistra verificarea ca reproductibilă pe un checkout curat dacă depinde de acea modificare locală. [handoff]

## 12. Cum măsurăm progresul către „peste GPT-2 în chat”

Nu trebuie schimbat obiectivul produsului. Trebuie descompus experimentul care arată de unde vine progresul.

| Braț | Ce izolăm |
| --- | --- |
| SG corect + cunoaștere suficientă + catalog fix | Capacitatea de compilare și rezolvare. |
| SG corect + acces normal la surse | Achiziția informației, mapările și acoperirea. |
| Reader real + același backend | Pierderea cauzată de formalizare și recuperarea din ambiguități. |
| Dialog real pe mai multe ture | Memorie, referințe, corectări, clarificări și utilitatea răspunsurilor intermediare. |

La fiecare braț raportează răspuns corect complet, parțial util, greșit, fără răspuns, timp și suport. Un sistem care se abține aproape mereu poate avea precizie condiționată bună și utilitate foarte slabă. Verdictul intern `solved` nu înlocuiește evaluarea răspunsului văzut de utilizator.

Păstrează configurația GPT-2 XL fixată de proiect pentru continuitate și documentează accesul diferit la cunoaștere/tooluri. Dacă testezi un GPT-2 cu același context ori cu retrieval, raportează-l ca baseline separat. Nici ProofWriter, nici un scor KoPL nu stabilesc singure superioritatea în chat.

Pentru dialog, generează episoade cu sens controlat: schimbarea limitei temporale, „doar cele din grupul anterior”, retractarea unui fapt, corectarea unei identități și întrebarea „ce mai lipsește?”. Evaluatorul verifică obiectivul actual și ce suport a rămas valabil. CNL-ul trebuie să distingă: rezultat dovedit, rezultat parțial, ipoteză și întrebare de clarificare.

Nu programa un nou panel public doar pentru că s-au adăugat scheme. Mai întâi trebuie demonstrat un efect pe goal-uri corecte, apoi un transfer prin interfața reală. Cazurile publice deja folosite la evaluare rămân în afara antrenării bibliotecii și a regulilor semantice.

## 13. Cerință concretă pentru următoarea sesiune

> Implementează mai întâi o buclă offline care găsește programe fără trasee furnizate, pe probleme finite cu transformări reale și evaluator independent. Extinde dovada cu identitatea contractuală a porturilor și cu tipurile colecțiilor. Extrage fragmente cu frontieră explicită și testează folosirea lor asupra obligațiilor deschise. Demonstrează câștig pe o compoziție absentă din train, la buget fix și cu provideri schimbați. În paralel, fă vizibile condițiile SG încă ascunse în `criteria`; niciun ranker nu le poate rezolva cât timp nu sunt obligații. Adaugă apoi abducția limitată și adaptoarele ProofWriter/KoPL. Păstrează toate schemele în SOP și documentația în `docs/learning/`.

Acesta este pragul după care merită investit într-un model neuronal mai bun pentru intuiție: avem probleme pe care știm că le putem exprima, soluții verificate suficient de diverse și decizii de căutare pentru care există feedback.

## 14. Ce am verificat în această analiză

Am citit handoff-ul și diagnosticul actual, implementarea și testele `proof-schemata`, suprafețele de compilare relevante, contractele colecțiilor, plannerul și protocolul observațiilor. Auditul nu a modificat codul runtime și nu a folosit răspunsurile brute ale panelului public.

Am executat pe checkout-ul revizuit:

```sh
node --test skills/proof-schemata/proof-schemata.test.mjs
```

Rezultat: **3 teste trecute, 0 eșuate, 1 omis**. Verificarea omisă cere checkerul upstream într-o cale sibling care nu există în checkout-ul nou de audit. Testele de recunoaștere și caracterizare a limitelor au rulat. Nu este o verificare integrală a proiectului.

Separat, am validat cele două exemple SOP din document: cererea trece checkerul SG curent, iar exemplul de schemă trece schema `proof-schema` curentă folosind checkerul generic disponibil din `soplang-nlu` la `acff08dbf502dc627c8f81548b8baea0ec113c7b`. Matcherul acceptă egalitatea declarată între roluri și respinge încălcarea ei. Aceste verificări restrânse nu acoperă dependența `decimal` menționată anterior.

Am executat separat enumerarea celor opt programe din secțiunea 5, cu rezultatele 4 → 2 → 1 candidați. Nu am antrenat un model nou, nu am integrat dataseturile recomandate și nu pretind un câștig nou al chatului. Acest document este handoff-ul pentru implementarea și măsurarea acelui câștig.

## Surse și repere

### Codul și documentația revizuite

- [Handoff curent][handoff], [ghidul de diagnostic][diagnosis], [rezultatul public P11][public-results].
- [Extragere, anti-unificare și recunoaștere][proof-code], [teste][proof-tests], [schema existentă][proof-schema].
- [Planner][planner], [contracte][contracts], [compilare compozițională][composition], [proiecție tipată][projection].
- [Contractele colecțiilor][collection-contracts], [observații][observations], [ipoteze de proprietăți][hypotheses], [etichete de relevanță][legacy-labels].

### Cercetări: ce preluăm din fiecare

- **[R1] DreamCoder:** alternanța dintre rezolvare, învățarea abstracțiilor și învățarea căutării; problemele generate contribuie la instruire.
- **[R2] Stitch:** extragerea eficientă de abstracții dintr-un corpus de programe; presupune existența acelui corpus.
- **[R3] Neural Symbolic Machines:** învățarea programelor din întrebări/răspunsuri printr-un interpreter simbolic.
- **[R4] MAPO:** memorarea mai multor traiectorii bune și păstrarea explorării în afara lor; util ca principiu, fără a importa imediat întregul algoritm RL.
- **[R5] Inferring Logical Forms From Denotations:** programe accidental corecte și lumi care le separă.
- **[R6] Combinatorial Sketching:** sinteză ghidată de contraexemple; un verificator complet are garanții diferite de testarea pe eșantioane.
- **[R7] Popper:** generate–test–constrain pentru programe logice; negativele trebuie să fie semantic justificate.
- **[R8] MetaAbd:** abducție și inducție într-un limbaj formal de ipoteze.

### Dataseturi și implementări de referință

- **[D1] ProofWriter**, lucrarea, în special sarcina de abducție din §3.8; **[D2] distribuția oficială**, **[D3] RuleTaker**.
- **[D4] KQA Pro**, lucrarea; **[D5] distribuție și baseline-uri**, **[D6] KoPL**.
- **[D7] FinQA**, lucrarea; **[D8] date, cod și descrierea câmpurilor**.
- **[D9] Break/QDMR**, **[D10] CFQ**, **[D11] TextWorld**, **[D12] MiniGrid/BabyAI**.

[handoff]: https://github.com/ml-circuits-research/nlu-demo/blob/206049434afa45dcfb1a87b63bb355ced607673e/fail-proposal/schema-learning-handoff.md
[diagnosis]: https://github.com/ml-circuits-research/nlu-demo/blob/206049434afa45dcfb1a87b63bb355ced607673e/fail-proposal/planning-diagnosis.md
[public-results]: https://github.com/ml-circuits-research/nlu-demo/blob/206049434afa45dcfb1a87b63bb355ced607673e/benchmarks/mintaka/TYPED-OBLIGATIONS-RESULTS.md
[proof-code]: https://github.com/ml-circuits-research/goal-to-tool/blob/436b3494c32d51ea61e9d59eae2a37f5f75c002f/skills/proof-schemata/index.mjs
[proof-tests]: https://github.com/ml-circuits-research/goal-to-tool/blob/436b3494c32d51ea61e9d59eae2a37f5f75c002f/skills/proof-schemata/proof-schemata.test.mjs
[proof-schema]: https://github.com/ml-circuits-research/goal-to-tool/blob/436b3494c32d51ea61e9d59eae2a37f5f75c002f/skills/proof-schemata/schema.sop
[planner]: https://github.com/ml-circuits-research/goal-to-tool/blob/436b3494c32d51ea61e9d59eae2a37f5f75c002f/lib/planner.mjs
[contracts]: https://github.com/ml-circuits-research/goal-to-tool/blob/436b3494c32d51ea61e9d59eae2a37f5f75c002f/lib/contracts.mjs
[composition]: https://github.com/ml-circuits-research/goal-to-tool/blob/436b3494c32d51ea61e9d59eae2a37f5f75c002f/skills/compositional-query/index.mjs
[projection]: https://github.com/ml-circuits-research/goal-to-tool/blob/436b3494c32d51ea61e9d59eae2a37f5f75c002f/skills/typed-obligations/projection.mjs
[collection-contracts]: https://github.com/ml-circuits-research/goal-to-tool/blob/436b3494c32d51ea61e9d59eae2a37f5f75c002f/skills/typed-obligations/contracts.mjs
[observations]: https://github.com/ml-circuits-research/goal-to-tool/blob/436b3494c32d51ea61e9d59eae2a37f5f75c002f/lib/observations.mjs
[hypotheses]: https://github.com/ml-circuits-research/goal-to-tool/blob/436b3494c32d51ea61e9d59eae2a37f5f75c002f/skills/property-hypotheses/README.md
[legacy-labels]: https://github.com/ml-circuits-research/goal-to-tool/blob/436b3494c32d51ea61e9d59eae2a37f5f75c002f/lib/intuition/dataset.mjs
[R1]: https://arxiv.org/abs/2006.08381
[R2]: https://arxiv.org/abs/2211.16605
[R3]: https://aclanthology.org/P17-1003/
[R4]: https://proceedings.neurips.cc/paper/2018/hash/f4e369c0a468d3aeeda0593ba90b5e55-Abstract.html
[R5]: https://aclanthology.org/P16-1003/
[R6]: https://people.csail.mit.edu/asolar/papers/Solar-LezamaTBSS06.pdf
[R7]: https://arxiv.org/abs/2005.02259
[R8]: https://ijcai.org/proceedings/2021/254
[D1]: https://aclanthology.org/2021.findings-acl.317.pdf
[D2]: https://aristo-data-public.s3.amazonaws.com/proofwriter/proofwriter-dataset-V2020.12.3.zip
[D3]: https://github.com/allenai/ruletaker
[D4]: https://aclanthology.org/2022.acl-long.422/
[D5]: https://github.com/shijx12/KQAPro_Baselines
[D6]: https://github.com/THU-KEG/KoPL
[D7]: https://aclanthology.org/2021.emnlp-main.300/
[D8]: https://github.com/czyssrs/FinQA
[D9]: https://github.com/allenai/Break
[D10]: https://github.com/google-research/google-research/blob/master/cfq/README.md
[D11]: https://textworld.readthedocs.io/en/stable/textworld.html
[D12]: https://github.com/Farama-Foundation/Minigrid
