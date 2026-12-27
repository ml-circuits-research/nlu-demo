# Drawing requests for starts162

[English](#english) · [Română](#română)

## English

Evaluation only. Never train on these files. Each line has the board before the request, the text, and the nodes and arrows expected after it. Only the board and the text are given to the model.

| File | Requests | Status |
| --- | ---: | --- |
| `graph-requests.jsonl` | 200 | Written separately from training. Read totals only. It has been used to choose between candidates, so a final claim needs new requests. |
| `taught-phrasings.jsonl` | 268 | Wordings from training with names never used there. Shows whether taught patterns were learned. Development. |
| `typed-arrows.jsonl` | 60 | Arrows typed on a keyboard. Development: failures were read, and similar wordings are now taught. |
| `references.jsonl` | 160 | A node referred to without its name: it, both, the first and the last, the other one, the new one, a node described through an arrow, there; 20 of each and 20 controls with every node named. One to three messages a case. Written by an Opus agent that saw no training file. Independent so far: read totals per group only. |
| `turns.jsonl` | 160 | Two messages on a prepared drawing; the second points back at the first: it after a mention, it after a change, a remark then a command, both, an ordinal, the other one, the same again; 20 of each and 20 controls with every node named. Colours and shapes are checked. Written by Opus 5.5 from a brief without training text. Development: asked for by the review of 23 December as a gate; failures are read. |
| `remark-pairs.jsonl` | 160 | 80 pairs on one board each: a remark that asks for nothing and, in nearly the same words, a request. Eight kinds of ten: how it used to be, a liking or doubt, what someone else said, it is right as it is, what could be done some day, a fact about the real thing, thinking aloud, a question. A remark passes when the drawing is unchanged, a request when it is as asked. Written on 27 December by an Opus agent that opened no file, after the review of 08:10 found that remarks change the drawing. Development: failures are read; the wordings are never shown to a writer. |
| `heldout-wordings.jsonl` | 261 | The written requests of the batch `starts162` that no fit trains on (one in twelve), with names filled in by `heldout.py` in wireVM-webmeet; graphs of five nodes or more are a group of their own. Development: failures are read. |

Run with `tools/simulation/starts162/evaluate.sh` in wireVM-webmeet. The training batch is `starts162` in sop-llm-dataset.

## Română

Numai pentru evaluare. Nu se antrenează pe aceste fișiere. Fiecare linie conține desenul dinainte, textul și nodurile și săgețile așteptate. Modelul primește doar desenul și textul.

| Fișier | Cereri | Stare |
| --- | ---: | --- |
| `graph-requests.jsonl` | 200 | Scrise separat de antrenare. Se citesc doar totalurile. A fost folosit la alegerea între candidați, deci o concluzie finală cere cereri noi. |
| `taught-phrasings.jsonl` | 268 | Formulări din antrenare cu nume nefolosite acolo. Arată dacă tiparele predate au fost învățate. Dezvoltare. |
| `typed-arrows.jsonl` | 60 | Săgeți scrise de la tastatură. Dezvoltare: greșelile au fost citite, iar formulări asemănătoare se predau acum. |
| `references.jsonl` | 160 | Un nod la care se face trimitere fără nume: it, both, the first and the last, the other one, the new one, un nod descris printr-o săgeată, there; câte 20 și 20 de control cu toate nodurile numite. Unul până la trei mesaje pe caz. Scrise de un agent Opus care nu a văzut niciun fișier de antrenare. Deocamdată independent: se citesc doar totalurile pe grup. |
| `turns.jsonl` | 160 | Două mesaje pe un desen pregătit; al doilea trimite înapoi la primul: it după o pomenire, it după o schimbare, o remarcă apoi o comandă, both, un ordinal, the other one, the same again; câte 20 și 20 de control cu toate nodurile numite. Culorile și formele se verifică. Scrise de Opus 5.5 dintr-o cerere fără text de antrenare. Dezvoltare: cerut de review-ul din 23 decembrie ca prag; eșecurile se citesc. |
| `remark-pairs.jsonl` | 160 | 80 de perechi, fiecare pe același desen: o vorbă care nu cere nimic și, aproape cu aceleași cuvinte, o cerere. Opt feluri, câte zece: cum era înainte, o părere sau o îndoială, ce a spus altcineva, e bine așa cum e, ce s-ar putea face cândva, un fapt despre lucrul real, gândit cu voce tare, o întrebare. Vorba trece dacă desenul rămâne neschimbat, cererea dacă desenul iese cum s-a cerut. Scrise pe 27 decembrie de un agent Opus care nu a deschis niciun fișier, după ce review-ul de la 08:10 a găsit că vorbele schimbă desenul. Dezvoltare: eșecurile se citesc; formulările nu se arată niciunui scriitor. |
| `heldout-wordings.jsonl` | 261 | Cererile scrise din lotul `starts162` pe care nicio antrenare nu le vede (una din douăsprezece), cu nume puse de `heldout.py` din wireVM-webmeet; grafurile de cinci noduri sau mai multe sunt grup separat. Dezvoltare: eșecurile se citesc. |

Se rulează cu `tools/simulation/starts162/evaluate.sh` din wireVM-webmeet. Lotul de antrenare este `starts162` din sop-llm-dataset.
