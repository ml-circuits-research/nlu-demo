# Same reply, different interview question

[English](#english) · [Română](#română)

## English

[questions.jsonl](questions.jsonl) contains 16 visible development pairs. A single short English reply answers two different public questions. For example, a permanent job with a pension is something the speaker might give up in one exchange and want to keep in the other. Only the preceding question changes.

All 32 question instances match the public `question` entries in `sop-llm-dataset/worlds/profiling/discovery/axes.json` verbatim. The author used this source alone to write the replies and their intended interpretations. No training or sealed material was consulted. No model was run to choose these cases.

- Each side records the relevant axis and one intended direction. A value of 1 points toward the named pole and −1 toward the low pole. The label says nothing about strength.
- All 16 pairs change the relevant axis. Three also change direction within the pair. Of the 19 distinct questions, 12 occur with both directions across different replies. Across the 32 sides there are 19 positive and 13 negative directions.
- Give each side an independent interview state with the corresponding question already asked. Keep the reply, prior history, reader and policy identical. Keep the expected axis, direction, explanation and other side outside the inference input. Preserve whatever public identifiers the ordinary question tool emits.
- Record whether the policy scored the intended axis, whether its direction agreed, and whether both sides succeeded. Keep omissions, balanced estimates and reader failures visible. Other dimensions have no labels here.

This small, purposively selected set probes interpretation under a supplied question. Several replies support more than one observation, and the public question itself can identify a relevant dimension. In some pairs the reply also suggests a direction on its own. Report the three direction changes separately. These cases cannot establish general profile accuracy, independent personality truth, the quality of question selection or the benefit of a longer context window.

## Română

[questions.jsonl](questions.jsonl) conține 16 perechi publice de dezvoltare. Același răspuns scurt în engleză urmează după două întrebări publice diferite. De exemplu, un loc de muncă permanent cu pensie poate fi lucrul la care persoana ar renunța într-un schimb și cel pe care ar vrea să îl păstreze în celălalt. Se schimbă doar întrebarea anterioară.

Toate cele 32 de întrebări din perechi reproduc exact câmpul `question` din `sop-llm-dataset/worlds/profiling/discovery/axes.json`. Autorul a folosit doar această sursă pentru răspunsuri și interpretările urmărite. Nu a consultat material de antrenare sau cazuri sigilate și nu a rulat vreun model pentru selecție.

- Fiecare parte indică axa urmărită și o direcție. Valoarea 1 indică polul din `name`, iar −1 indică polul din `low`. Intensitatea rămâne neetichetată.
- Axa se schimbă în toate cele 16 perechi. În trei se schimbă și direcția. Dintre cele 19 întrebări distincte, 12 apar cu ambele direcții la răspunsuri diferite. Cele 32 de interpretări includ 19 direcții pozitive și 13 negative.
- Fiecare parte pornește cu o stare independentă în care unealta a pus întrebarea respectivă. Se păstrează identice răspunsul, istoricul anterior, cititorul și politica. Axa așteptată, direcția, explicația și cealaltă parte rămân în afara intrării modelului. Se păstrează identificatorii publici emiși în mod obișnuit de unealtă.
- Se înregistrează dacă politica a estimat axa cerută, dacă a indicat direcția urmărită și dacă ambele părți au reușit. Omisiunile, estimările neutre și erorile cititorului rămân vizibile. Celelalte axe nu au etichete aici.

Acest set mic, ales intenționat, verifică interpretarea în contextul unei întrebări date. Unele răspunsuri susțin mai multe observații, iar întrebarea poate dezvălui chiar ea dimensiunea relevantă. Uneori răspunsul singur sugerează direcția. Cele trei schimbări de direcție se raportează separat. Cazurile nu stabilesc acuratețea generală a profilului, personalitatea reală a unei persoane, calitatea alegerii întrebărilor sau avantajul unei ferestre de context mai lungi.

## SHA-256

| File | Digest |
| --- | --- |
| `axes.json` | `20b6e5db9979a7e79392c73a5f4403fe538db723d04fe0fe1e582a22ade3ab93` |
| `questions.jsonl` | `cd462fb6eebfcd0342ac71cbba9d49b756f42b2aec00c9aafc0c8fed2dcb23c7` |
