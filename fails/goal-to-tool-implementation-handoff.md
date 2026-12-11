# Instrucțiuni de implementare: obligații semantice compozabile în goal-to-tool

**Destinatar:** sesiunea de coding care lucrează pe `goal-to-tool` și `nlu-demo`.

**Obiectiv:** implementează legătura dintre restricțiile explicite din semantic-goal și precondițiile/efectele toolurilor, integreaz-o în bucla existentă de chat și măsoară costul căutării. Documentul este suficient pentru a reimplementa extensia; arhiva prototipului anterior este opțională.

**Ordinea de lucru:** reprezentare și contracte → compoziție verificată → integrare în sesiunea de chat → optimizare structurală a căutării. La final trebuie să existe cod, teste, urme SOP și documentație, nu doar o propunere.

## 1. Context și mandat

Repository-uri:

- [goal-to-tool](https://github.com/ml-circuits-research/goal-to-tool): biblioteca și motorul de execuție.
- [nlu-demo](https://github.com/ml-circuits-research/nlu-demo): aplicația de chat.
- [Handoff-ul care descrie blocajul](https://github.com/ml-circuits-research/nlu-demo/blob/634d7d132e4c94593268c1a0d67e45feb0e0fd90/fail-proposal/planner-iteration-handoff.md).

Review-ul anterior a inspectat `goal-to-tool` la `bee7b2730171fc5fa1e4a2e03d9c80f2bf4831b7`. Acesta este un reper, **nu o instrucțiune de a reveni la acel commit**. Citește `AGENTS.md`, verifică `git status`, `HEAD` și schimbările apărute între timp. Păstrează munca existentă și implementează într-un worktree separat dacă este necesar. Nu înlocui implementarea refăcută cu MVP-ul vechi.

Separă explicit aceste trei stări:

| Stare | Ce se știe |
|---|---|
| Demonstrat în prototip | Un query cu clasă, relație, condiție temporală și extremum poate fi rezolvat prin tooluri compuse de plannerul existent. |
| De integrat în aplicație | Proiecția și contractele trebuie conectate la ciclul existent de conversație, stare, execuție și prezentare. |
| De optimizat și evaluat | Numărul alternativelor de furnizori poate epuiza căutarea, chiar pentru un plan fezabil și o colecție mică. |

Nu folosi întrebările și răspunsurile panelului Mintaka păstrat pentru evaluare drept date de dezvoltare, reguli, exemple de inferență sau antrenare. Construiește surse finite independente, cu valori și identificatori variați.

## 2. Diagnosticul care trebuie păstrat

În versiunea inspectată, `lowerCompositionalQuery` păstrează o parte din restricții într-un `criteria: Record`. Păstrarea lor este utilă pentru trasabilitate, însă plannerul nu interpretează automat conținutul acelui record ca operații de filtrare, comparație și agregare.

Motorul are deja regresie peste contracte, unificare, porturi de ieșire, reutilizarea faptelor și replănificare după observații. Pentru familia de mai jos, prototipul a funcționat fără schimbarea `lib/planner.mjs` sau `lib/engine.mjs`.

**Intervenția inițială:** expune condițiile cererii ca roluri independente în faptele cerute și în contractele operatorilor. Nu muta condițiile într-un alt record opac și nu introduce un tool care primește întreaga cerere și execută intern secvența prestabilită.

Puncte de cod de verificat în versiunea curentă:

| Fișier/modul | Rol în intervenție |
|---|---|
| `lib/semantic-goal.mjs` | Verificarea circuitului original și păstrarea naturii lexicale a valorilor. |
| `lib/goals.mjs` | `goal.intent`, `goal.want`, query bindings și legarea valorilor. |
| `tools/default/catalog.mjs` | `buildToolCatalog`, `registerToolDefinitions`, `parameterOnly`, `parameterNeeds`, efecte și outcomes. |
| `tools/default/semantic-tool.mjs` | Împachetarea rezultatului toolului ca observație SOP. |
| `lib/planner.mjs` | `planNext`, regresie, bugete, suporturi și circuite de apel. |
| `lib/engine.mjs` | Apel, validare observație, actualizare stare, replănificare. |
| `lib/partial-frontier.mjs` | Progres pe premise disponibile ale scopului rămas deschis. |
| `lib/investigation.mjs` | Descoperire de candidați păstrând scopul original. |
| `lib/thinking-session.mjs`, `lib/dialogue.mjs` | Ciclul conversației și continuitatea stării. |
| `skills/compositional-query/`, `skills/typed-comparison/` | Capabilități existente de reutilizat, fără a le dubla inutil. |

## 3. Familia inițială și exemplul de acceptare

Implementează întâi această familie: **selectează toate înregistrările care ating minimul/maximul temporal, după filtrare de clasă și de timp, într-o relație și o versiune de sursă precisă**.

Intrarea este deja semantic-goal. Citirea textului NL rămâne în layerul existent.

```sop
@answer semantic-goal.query concept="report" property=$event most="late"
@event semantic-goal.info concept="publish" agent=$owner time=$window
@owner semantic-goal.query name="Linden"
@window semantic-goal.info concept="date" relation=after theme="2020-01-01"
```

Pentru nume cu mai multe cuvinte, respectă schema fixată de toolkit:

```sop
@owner semantic-goal.query name="Linden" name="Research"
```

Metadatele de sens trebuie să fie SOP declarativ, fără nume de tooluri:

```sop
@published qo.frame predicate="publish" anchor_role="agent" answer_role="theme" relation="published" orientation="forward" date_field="publication-date"
@report qo.class term="report" class_key="report"
@latest qo.order key="most" term="late" direction="max"
@earliest qo.order key="least" term="late" direction="min"
@after qo.temporal relation="after" comparison="after"
@since qo.temporal relation="since" comparison="since"
@before qo.temporal relation="before" comparison="before"
@until qo.temporal relation="until" comparison="until"
```

Declară și validează schema acestor patru tipuri. `qo.frame` are șase câmpuri string obligatorii; `qo.class` are `term`, `class_key`; `qo.order` are `key`, `term`, `direction`; `qo.temporal` are `relation`, `comparison`. Impune câmpuri închise și verificări semantice: roluri participante distincte, orientare `forward`/`inverse`, ordonare `min`/`max`, comparații din lista acceptată.

`publish` este legat de data publicării. Nu echivala implicit data scrierii, creării și publicării. Metadatele stabilesc o convenție semantică de domeniu, care trebuie revizuită la import.

Sursa și versiunea se furnizează explicit din contextul de execuție. Nu inventa o versiune și nu presupune că „ultima” versiune este aceeași pe tot parcursul mai multor citiri.

## 4. Proiecția: obligații independente și contabilizarea sloturilor

Creează un proiector care întoarce:

- originalul SG, păstrat exact;
- lista sloturilor consumate și lista sloturilor pending, identificate prin fir și poziție;
- diagnosticele pentru sens lipsă, ambiguitate, legătură lipsă sau precizie neimplementată;
- obligația cu zece roluri scalare;
- cererea nativă executabilă, numai dacă toate condițiile sunt interpretate;
- opțional, un circuit de diagnostic al dependențelor semantice.

Cele zece roluri sunt: `source`, `revision`, `label`, `relation`, `orientation`, `classKey`, `dateField`, `comparison`, `bound`, `order`.

În prima implementare, acceptă un singur fir query principal, un eveniment de relație, o ancoră numită, o clasă, o limită temporală de precizie zi și o ordonare pe data declarată a evenimentului. Verifică forma structural, prin referințe și sloturi. Nu selecta o strategie după textul întrebării sau numele entității.

Un slot suplimentar, inclusiv negație, localizare sau o a doua condiție, trebuie interpretat explicit ori păstrat pending. Nu îl elimina ca să faci cererea compatibilă cu familia implementată. Pentru sloturi precum `theme=asked`, păstrează distincția dintre atomul `asked` și stringul `"asked"`.

Maparea de scop demonstrată în prototip este:

```sop
@qo_intent goal.intent concept="answer.typed-collection-extremum" description="Establish the extremum of the explicitly constrained source collection."
@qo_wanted kb.pattern concept="qo-verified-extremum" source=?source revision=?location label=?topic relation=?property orientation=?manner classKey=?theme dateField=?instrument comparison=?condition bound=?time order=?most
@qo_want goal.want intent=$qo_intent pattern=$qo_wanted order=1
```

Această mapare folosește rolurile acceptate de cererea executabilă existentă: `topic→label`, `property→relation`, `manner→orientation`, `theme→classKey`, `instrument→dateField`, `condition→comparison`, `time→bound`, `most→order`, `source→source`, `location→revision`.

**Convenția `location→revision` este internă adaptorului nativ.** Nu schimba sensul geografic al lui `location` în SG original. Dacă versiunea curentă are o interfață nativă mai potrivită, folosește-o și documentează echivalența; păstrează separat originalul și rolurile expuse plannerului.

Circuitul opțional de obligații pentru diagnostic nu este planul de execuție. Alegerea toolurilor trebuie să rezulte din `goal.want`, `tool.provide`, `tool.need`, faptele active și politicile existente. Nu interpreta graful de diagnostic ca o listă fixă de apeluri.

## 5. Contractele canonice ale faptelor

În tabelele de mai jos, abrevierile sunt numai notație de documentare. Generează în catalog câmpurile complete; nu crea un câmp opac numit `S` sau `Q`.

- **S:** `source`, `revision`, `anchor`, `relation`, `orientation`, toate string.
- **Q:** `classKey`, `dateField`, `comparison`, `bound`, toate string.
- **R:** `source`, `revision`, `label`, `relation`, `orientation`, cele patru câmpuri Q și `order`.
- **E:** `QOEntities`, listă de identități string distincte; maximum 256 de membri în această etapă.

| Concept | Câmpuri complete prin extinderea notației |
|---|---|
| `qo-identity` | `source`, `revision`, `label`, `anchor` |
| `qo-enumerated-set` | S, `items:E`, `enumerationComplete:boolean` |
| `qo-scope` | S, `scopeVerified:boolean` |
| `qo-class-evidence` | S, `items:E`, `classKey:string`, `decisions:QOClassDecisions` |
| `qo-date-evidence` | S, `items:E`, `dateField:string`, `dates:QODates` |
| `qo-class-set` | S, `items:E`, `classKey:string`, `classMembers:E`, `classUnknown:E` |
| `qo-temporal-set` | S, `items:E`, `dateField`, `comparison`, `bound`, `timeMembers:E`, `timeUnknown:E`, `dates:QODates` |
| `qo-qualified-set` | S, `items:E`, Q, `qualified:E`, `pending:E`, `dates:QODates` |
| `qo-recorded-extremum` | S, `items:E`, Q, `order`, `winners:E`, `bestDate:string`, `unknown:E`, `decidable:boolean` |
| `qo-verified-extremum` | R, `anchor`, `winners:E`, `bestDate:string`, `empty:boolean` |
| `qo-obstruction` | S, `stage`, `reason`, `detail`; opțional câmpurile Q și `order` aplicabile etapei |

Câmpurile fără tip explicit în tabel sunt string. Numele conceptelor pot fi adaptate convențiilor curente, dar sensul, rolurile și separarea candidat/verificat trebuie păstrate.

Declară tipurile de transport în sistemul existent, astfel:

```sop
@membership type.spec name="QOMembership" kind="scalar" base="string"
@membership_yes type.enum of=$membership value="member"
@membership_no type.enum of=$membership value="excluded"
@membership_unknown type.enum of=$membership value="unknown"
@precision type.spec name="QOPrecision" kind="scalar" base="string"
@precision_day type.enum of=$precision value="day"
@precision_year type.enum of=$precision value="year"
@precision_unknown type.enum of=$precision value="unknown"
@entities type.spec name="QOEntities" kind="list" item="string" minimum=0 maximum=256
@decision type.spec name="QOClassDecision" kind="record" closed=true
@decision_entity type.field of=$decision name="entity" datatype="string" required=true
@decision_membership type.field of=$decision name="membership" datatype="QOMembership" required=true
@decision_evidence type.field of=$decision name="evidence" datatype="string" required=true
@decisions type.spec name="QOClassDecisions" kind="list" item="QOClassDecision" minimum=0 maximum=256
@date type.spec name="QODate" kind="record" closed=true
@date_entity type.field of=$date name="entity" datatype="string" required=true
@date_value type.field of=$date name="value" datatype="string" required=true
@date_precision type.field of=$date name="precision" datatype="QOPrecision" required=true
@date_evidence type.field of=$date name="evidence" datatype="string" required=true
@dates type.spec name="QODates" kind="list" item="QODate" minimum=0 maximum=256
```

Validează suplimentar unicitatea identităților și apartenența rândurilor la colecție. Tipul string nu garantează o dată calendaristică validă. Cheia `evidence` identifică evidența furnizorului; nu autentifică singură sursa.

Transportul listelor rămâne SOP nativ, de exemplu:

```sop
@collection kb.fact concept="qo-enumerated-set" source="archive-a" revision="r1" anchor="person-a" relation="published" orientation="forward" items=$items enumerationComplete=true polarity="positive"
@items semantic-goal.info concept="value-list" quantity=2 theme=$i1 theme=$i2
@i1 semantic-goal.info concept="value-item" quantity=1 theme="report-a"
@i2 semantic-goal.info concept="value-item" quantity=2 theme="report-b"
```

Propagă aceeași valoare `items` între operațiile pe colecție. Nu combina un tabel de clase pentru un set cu un tabel de date pentru alt set doar fiindcă ancora coincide. Dacă introduci ulterior handle-uri de colecție, identitatea lor trebuie să includă domeniul și snapshotul.

## 6. Cele nouă capabilități, cu algoritmi preciși

Folosește `semanticTool`, `buildToolCatalog` și mecanismul existent de binding. Pentru aceste capabilități, declară `parameterOnly:true`, `nativeParameters:true`, intrări separate, `parameterNeeds`, ieșiri și `observedFacts`. Fiecare parametru obligatoriu trebuie legat de cerere, premise sau o ieșire anterioară.

### 6.1 Patru adaptoare de sursă

| Capabilitate | Intrări | Premise | Efecte observate |
|---|---|---|---|
| Identificare | `source`, `revision`, `label` | Metadatele proprii sursei, dacă sunt necesare | `qo-identity` cu `anchor` |
| Enumerare | S | Identitatea ancorei este deja legată prin regresie | `qo-enumerated-set` și, separat, `qo-scope` |
| Citire clase | S, `items`, `classKey` | `qo-enumerated-set` pentru aceleași S și `items` | `qo-class-evidence` |
| Citire date | S, `items`, `dateField` | `qo-enumerated-set` pentru aceleași S și `items` | `qo-date-evidence` |

Adaptoarele nu primesc întreaga cerere, comparația temporală, ordonarea sau răspunsul așteptat. Ele citesc informații din sursa proprie. Pentru identificare ambiguă, nu alege primul rezultat; folosește diagnosticul sau mecanismul de clarificare existent.

`enumerationComplete` declară terminarea enumerării. `scopeVerified` declară că domeniul enumerat este cel cerut de relație și orientare. Sunt afirmații diferite. O pagină goală nu este, singură, dovada lor. Snapshotul trebuie să fie coerent între citiri.

### 6.2 Filtrare de clasă

Primește `qo-class-evidence`. Verifică rândurile: identități unice din `items`, valori de membership permise, evidență nevidă pentru `member` și `excluded`.

Produce:

- `classMembers`: membrii cu decizie `member`;
- `classUnknown`: cei cu decizie `unknown` sau fără rând;
- ceilalți membri ai colecției sunt excluși prin deciziile explicite.

Lipsa rândului nu înseamnă excludere. Duplicatele și identitățile străine produc obstrucție, fără fapt de filtrare pretins valid.

### 6.3 Filtrare temporală

Primește `qo-date-evidence`, `comparison` și `bound`. Acceptă pentru decizii exacte numai zile ISO calendaristice valide între anii 0001 și 9999, cu evidență și precizie `day`.

Semantica comparațiilor:

| Comparație | Condiție |
|---|---|
| `after` | data este strict mai mare decât limita |
| `since` | data este mai mare sau egală cu limita |
| `before` | data este strict mai mică decât limita |
| `until` | data este mai mică sau egală cu limita |

Produce `timeMembers` și `timeUnknown`. O dată lipsă, invalidă sau doar de precizie an rămâne necunoscută. Nu folosi conversii permisive care transformă o zi inexistentă în luna următoare și nu transforma un an în 1 ianuarie.

### 6.4 Intersecție cu necunoscute

Primește `qo-class-set` și `qo-temporal-set`, cu același domeniu și aceeași colecție. Aplică:

| Clasă | Timp | Rezultat |
|---|---|---|
| adevărat | adevărat | calificat |
| fals | orice | exclus |
| orice | fals | exclus |
| necunoscut | adevărat sau necunoscut | pending |
| adevărat | necunoscut | pending |

Produce `qo-qualified-set`, cu `qualified`, `pending` și tabelul de date. Necunoașterea clasei nu blochează un membru exclus deja sigur de timp, și invers.

### 6.5 Extremum înregistrat

Primește `qo-qualified-set` și `order`. Calculează minimul sau maximul dintre membrii confirmați cu date exacte. Păstrează **toți** membrii cu aceeași dată extremă, într-o ordine deterministă de prezentare.

`unknown` cuprinde membrii pending și membrii confirmați pentru care data necesară comparației rămâne insuficientă. `decidable` este adevărat numai când această listă este goală. `bestDate` este string gol când nu există martor stabilit; nu introduce o dată artificială.

Produce `qo-recorded-extremum`. Acesta este un rezultat intermediar utilizabil, nu încă dovada exhaustivă a răspunsului.

### 6.6 Închiderea domeniului

Contractul cere `qo-identity`, `qo-enumerated-set`, `qo-scope`, `qo-qualified-set` și `qo-recorded-extremum`, legate prin aceleași valori de domeniu și condiții.

Recalculează martorul din setul calificat și verifică acordul cu extremul înregistrat. Emite `qo-verified-extremum` numai dacă:

1. identitatea și toate conexiunile de domeniu corespund cererii;
2. `scopeVerified` este adevărat;
3. `enumerationComplete` este adevărat;
4. martorul recalculat coincide cu cel declarat;
5. `decidable` este adevărat și nu există membri nedeciși;
6. proiecția nu a omis nicio condiție originală.

Cu domeniu complet și zero membri eligibili, emite un rezultat verificat cu `empty=true`. Pentru incompletețe sau incertitudine, emite `qo-obstruction`, fără faptul verificat. Nu inventa un răspuns scalar unic în cazul egalităților.

## 7. Integrarea în execuția și conversația existente

### 7.1 Înregistrare și cunoaștere

Înregistrează contractele și implementările prin mecanismul curent. Include tipurile și declarația de scop în catalog. Include în starea inițială atât cunoașterea statică a furnizorilor, cât și contextul apelantului.

**Regresie importantă:** `registerToolDefinitions` expune `registered.domainContextText`, care include `compiled.knowledgeText` și eventual metadate de workspace. Un wrapper care transmite motorului numai contextul utilizatorului poate pierde `catalogFacts`, deși acestea au fost compilate corect. În conversația persistentă, folosește mecanismul existent de inițializare/actualizare a contextului; nu reintroduce ca informație proaspătă aceeași revizie la fiecare mesaj.

Un furnizor nou trebuie instalat cu propria descriere, implementare și cunoaștere de capabilitate. Nu modifica maparea scopului sau furnizorii existenți pentru a-l introduce într-o listă.

### 7.2 Aceeași buclă după observație

Păstrează ciclul: planificare → un apel admisibil → observație SOP validată → actualizare a stării → replănificare pentru obligația încă deschisă.

Ieșirile promise de un plan sunt muchii de date viitoare, nu fapte observate. După un miss sau rezultat parțial, utilizarea altui furnizor trebuie să rezulte din contracte și noua stare, în aceeași execuție. Nu crea în host un task separat cu o secvență de recuperare.

În versiunea inspectată:

- un read poate continua după `not-found` dacă declară `continueOnMiss:true`;
- un outcome `partial` poate aduce fapte numai dacă efectele respective sunt declarate pentru acel outcome;
- `not-found` pe un operator pur este un outcome de oprire; pentru insuficiența dovezilor, operatorii puri trebuie să producă `partial` și diagnostic.

Verifică aceste semantici în codul curent înainte de integrare.

### 7.3 Limita query/task

Transformarea unei întrebări într-un task intern de răspuns nu trebuie să permită automat scrieri. Pentru această familie de interogări, păstrează politica de citire, de exemplu prin `readOnly:true` în runnerul izolat sau politica echivalentă a sesiunii. Testează și un furnizor declarat `write`, aparent compatibil și mai ieftin: trebuie să rămână neapelat, iar o alternativă `read` să poată fi aleasă.

### 7.4 Integrarea în chat

Prototipul anterior avea un `runTypedObligation` care crea un catalog și un run proaspete pentru fiecare experiment. **Nu îl folosi drept nou motor persistent al chatului.** Instalează proiecția și contractele în lifecycle-ul actual al conversației, păstrând istoricul, starea validată, jurnalul, anularea, clarificările și identitatea operațiilor.

Hostul rămâne responsabil de încărcare, input, anulare, afișare și trace. Sensul scopului și eligibilitatea furnizorilor rămân în layerul bibliotecii și în contracte. La un SG neacceptat de această extensie, păstrează diagnosticul și traseele generice existente; nu elimina restricțiile pentru a forța acceptarea.

Prezentarea exactă trebuie să folosească un `qo-verified-extremum` activ, potrivit tuturor rolurilor cererii curente și suporturilor sale. `status="ok"` al unui tool sau existența unui candidat nu sunt criterii suficiente. Conflictele între rezultate stabilite se prezintă ca atare.

Pentru CNL în engleză, rezultatul parțial poate avea forma: “I found candidate records, but the source enumeration is incomplete.” Pentru o ambiguitate reală, folosește mecanismul de clarificare existent și alternative semantice explicite. Nu pune un plan executabil în alegerea de clarificare.

Corelează obstrucțiile cu sursa, versiunea, ancora, relația, orientarea și condițiile aplicabile. O obstrucție pentru o limită temporală veche nu trebuie să explice întrebarea curentă.

## 8. Testele de acceptare, independente de planul ales

Construiește sursa înainte de cerere. Evaluatorul de referință trebuie să calculeze direct din sursă și să nu apeleze operatorii testați. Rezultatul său nu intră în contextul plannerului. Verifică răspunsul și suporturile, nu o ordine obligatorie a numelor de tooluri.

Un caz elementar:

| Identitate | Clasa report | Data publicării |
|---|---|---|
| A | member | 2021-04-01 |
| B | member | 2024-08-12 |
| C | member | 2016-03-02 |
| D | excluded | 2029-01-01 |

Pentru `after 2020-01-01`, `max`, răspunsul este B. Într-un experiment separat, schimbarea datei lui A în `2028-01-01` trebuie să dea A; schimbarea clasei lui D în `member` trebuie să dea D. În sesiuni reale cu stare păstrată, schimbarea sursei trebuie însoțită de revizie nouă și invalidarea suporturilor relevante.

Acoperă cel puțin:

| Test | Criteriu de acceptare |
|---|---|
| Valori, nume și ID-uri generate | Rezultatul coincide cu evaluatorul independent. |
| Furnizori noi, redenumiți și reordonați | Aceeași mapare de scop și aceiași operatori continuă să funcționeze. |
| Distractori cu altă dimensiune | Nu pot stabili obligația temporală cerută. |
| Colecție și domeniu existente | Enumerarea redundantă este evitată. |
| Read cu miss, apoi alternativă | Se obține progres în aceeași execuție. |
| Read cu fapte parțiale, apoi alternativă completă | Se închide scopul folosind observația nouă, fără fallback nominal. |
| Operator temporal sau selector absent | Scopul rămâne deschis, cu diagnostic și premise utile când frontiera permite. |
| Enumerare incompletă sau domeniu neverificat | Nu apare faptul verificat. |
| Clasă/date necunoscute; date anuale/invalide | Nu apar excluderi sau comparații inventate. |
| Necunoscut exclus sigur de cealaltă condiție | Nu blochează inutil răspunsul. |
| Egalități și set gol | Toți martorii egali; set gol numai cu dovadă completă. |
| Limita exactă pentru after/since/before/until | Strict/inclusiv respectat. |
| Rânduri duplicate sau membri străini | Observația/calculul este respins sau rămâne parțial, fără răspuns exact. |
| Două fapte `qo-identity` cu aceleași sursă, revizie și nume, dar ancore diferite | Păstrează ambiguitatea sau clarifică; nu închide prima ramură găsită. |
| Altă sursă, versiune, colecție sau limită | Fără join sau prezentare greșită. |
| Vocabular nou și orientare inversă | Operatorii și maparea nativă de scop rămân aceiași. |
| `catalogFacts` proprii unui furnizor | Sunt utilizate; eliminarea lor lasă premisa neîndeplinită. |
| Query și furnizor write compatibil | Scrierea nu este apelată; alternativa read rămâne eligibilă. |
| Buget, anulare și continuare | Fără răspuns exact fictiv și fără efecte repetate nejustificate. |
| Slot original neimplementat | Vizibil ca pending, fără compilare exactă. |

Adaugă în `nlu-demo` un test de integrare a lifecycle-ului cu SG injectat direct, pentru a izola compilatorul de reader. Măsoară separat eventualele teste NL→SG→răspuns.

## 9. Referința de performanță și optimizarea următoare

Rezultate istorice ale prototipului, pe CPU AMD EPYC 9V45, Node v24.24.0, trei repetări secvențiale per configurație. O familie are patru furnizori alternativi: identificare, enumerare, clase și date. Cele cinci operații pure sunt instalate o singură dată.

| Membri | Familii | Plafon de expansiuni/invocare | Rezultat | Apeluri | Expansiuni principale cumulate | Timp total median |
|---:|---:|---:|---|---:|---:|---:|
| 4 | 1 | 4096 | 3/3 solved | 9 | 534 | 176 ms |
| 16 | 1 | 4096 | 3/3 solved | 9 | 534 | 183 ms |
| 64 | 1 | 4096 | 3/3 solved | 9 | 534 | 401 ms |
| 256 | 1 | 4096 | 3/3 solved | 9 | 534 | 1422 ms |
| 16 | 2 | 4096 | 3/3 solved | 9 | 3114 | 214 ms |
| 16 | 3 | 4096 | 3/3 budget | 0 | 4096 | 186 ms |
| 16 | 3 | 15000 | 3/3 solved | 9 | 14522 | 529 ms |
| 16 | 4 | 15000 | 3/3 budget | 0 | 15000 | 571 ms |

Cele 18 răspunsuri complete au coincis cu evaluatorul independent; șase rulări au epuizat bugetul. Expansiunile cumulate sunt suma contoarelor planificărilor principale, nu includ căutarea auxiliară a frontierei și nu trebuie confundate cu plafonul per invocare. Timpul include proiecția, catalogul, citirile finite, validarea și serializarea. Nu este benchmark de bază de date sau de browser.

Reproduce întâi matricea pe implementarea curentă. Apoi profilează combinațiile repetitive de furnizori și subscopurile comune. Prima optimizare recomandată este memoizarea/partajarea **în interiorul unei singure invocări a plannerului**, cu stare fixă.

Condiții pentru implementare:

1. Canonicalizează obligațiile după substituțiile curente, păstrând tipurile și relațiile de identitate dintre variabile. Nu confunda două variabile independente cu aceeași variabilă repetată.
2. Nu reutiliza între ramuri același mediu de unificare mutabil. Instanțiază proaspăt substituțiile și referințele de ieșire.
3. Poți partaja o subdovadă și noduri de apel compatibile; nu transforma efectele promise ale unui apel în fapte observate.
4. Păstrează alternativele care pot deveni utile după miss/partial. Aceeași semnătură nu face două implementări interschimbabile în toate execuțiile.
5. Păstrează evitarea ciclurilor, costurile apelurilor partajate, ordinea dependențelor și verificarea politicilor. Reutilizarea trebuie să respecte și contextul strămoșilor și adâncimea de regresie disponibilă; reverifică aciclicitatea și adâncimea unei subdovezi memorate. Eșecul într-o ramură blocată de un strămoș nu este un rezultat negativ global.
6. Nu memora `budget` ca „nu există plan”. Un rezultat negativ presupune explorare completă în același context.
7. Pentru cache între iterații, include sau invalidează după revizia stării, catalog, politici, scopul query/task, furnizori indisponibili, acțiuni excluse, prospețime și suporturi retractate. Începe cu cache local până când aceste reguli sunt testate.

Ținta utilă de îmbunătățire este cazul cu patru familii și 16 membri: găsirea și executarea planului sub plafonul de 15.000, fără rutare pe nume și fără pierderea recuperării după observații parțiale. Raportează rezultatul măsurat; nu ascunde epuizarea prin creșterea automată a plafonului.

Compară separat orice macro compus cu ordinary search, pe surse și furnizori noi. Macro-ul nu trebuie să fixeze furnizori și nu înlocuiește dovada de compoziție generală.

## 10. Scara cunoașterii și limitele acestei etape

Nu încărca milioane de fire în contextul fiecărui run. Folosește interfața de stocare existentă și cereri cu roluri legate pentru a aduce numai premisele relevante. Indexarea după concept, sursă, revizie, ancoră, relație și alte roluri selective trebuie separată de spațiul alternativelor de planificare.

Această familie materializează maximum 256 de membri. Pentru colecții mai mari, o extensie distinctă trebuie să definească handle-uri de snapshot, pagini/iteratoare, agregare incrementală și dovadă de acoperire. Creșterea plafonului unei liste nu constituie demonstrație de scalare la miliarde de fapte.

Nu declara implementate join-uri arbitrare, mai multe câmpuri temporale independente, durate, negație de clasă, top-k sau cuantificări imbricate doar pentru că schema permite noi concepte. Fiecare familie nouă are nevoie de semantică declarată, operatori și teste independente.

Un model de relevanță poate ordona candidatele de căutare. Nu poate furniza dovezile lipsă pentru clasă, timp, domeniu sau exhaustivitate.

## 11. Organizarea implementării și livrabilul cerut

Poți crea `skills/typed-obligations/` sau adapta structura actuală echivalentă:

| Fișier | Responsabilitate |
|---|---|
| `contracts.mjs` | Tipuri și scheme canonice de fapte, partajate de furnizori și operatori. |
| `schema.sop`, `vocabulary.sop` | Schema metadatelor semantice și vocabularul demonstrativ. |
| `goals.sop` | Maparea scopului, independentă de furnizori. |
| `projection.mjs` | Validare SG, slot accounting, roluri independente, diagnostice. |
| `operators.mjs` | Cei cinci algoritmi puri și contractele lor. |
| `index.mjs` | Înregistrare și runner izolat de verificare; integrarea persistentă folosește lifecycle-ul existent. |
| `fixtures.mjs` | Surse generate exclusiv pentru teste/demo, fără a fi importate în inferența aplicației. |
| `*.test.mjs` | Proiecție, compoziție, transfer, static knowledge, politici și cache dacă este introdus. |
| `scripts/typed-obligations-demo.mjs` | Experiment reproductibil și exportul dovezilor SOP. |

Ține documentația livrată în `docs/`, organizată într-un singur subfolder pentru această iterație. Include schema, explicațiile de sens, modul de adăugare a unui furnizor, integrarea în chat, diagnosticele, limitele și rezultatele. Exemplele și dovezile publice rămân SOP, fără JSON.

Exportă cel puțin o execuție cu răspuns nevid: sursa, SG original, proiecția, cererea nativă, catalogul, bindings, fiecare plan ales, fiecare observație, suporturile și faptul final. Păstrează și cazurile de buget/incompletețe. Răspunsurile evaluatorului sunt artefacte de evaluare, nu cunoaștere pentru motor.

Comenzi de verificare, după adaptarea la checkoutul curent:

```sh
node --test skills/typed-obligations/*.test.mjs
node scripts/typed-obligations-demo.mjs
npm test
npm run verify
```

Verifică separat bundle-ul pentru browser. Declară testele omise și dependențele externe lipsă. Nu modifica așteptările testelor pentru a ascunde o regresie.

Ca reper istoric, prototipul anterior a avut 26 de teste noi, cu 53 de execuții de motor; suita repository-ului a avut 1.027 teste trecute, zero eșecuri și 13 omise. Aceste numere nu sunt ținte de numărare pentru noua versiune și nu demonstrează fluență generală în chat.

## 12. Criteriul de finalizare pentru cealaltă sesiune

Livrarea trebuie să răspundă concret la următoarele:

- Ce restricții SG au devenit obligații executabile și ce rămâne pending?
- Care sunt contractele și cum se instalează un furnizor nou fără modificarea scopului?
- Există o execuție completă, cu răspuns necunoscut în input, calculat și verificat din observații?
- Schimbarea sursei, a furnizorilor și a observațiilor schimbă corect planul și răspunsul?
- Un miss sau partial poate conduce la progres în aceeași execuție?
- Integrarea păstrează starea conversației și permisiunile întrebării?
- Ce s-a îmbunătățit măsurabil în căutare și ce cazuri încă ating bugetul?
- Care sunt testele și dovezile pentru fiecare afirmație?

Începe prin a reproduce blocajul și familia pozitivă cu ordinary search. Termină cu o implementare revizuibilă și rezultate calibrate. Explică separat ce este demonstrat pe surse finite, ce este integrat în chat și ce rămâne de generalizat.
