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

Run with `tools/simulation/starts162/evaluate.sh` in wireVM-webmeet. The training batch is `starts162` in sop-llm-dataset.

## Română

Numai pentru evaluare. Nu se antrenează pe aceste fișiere. Fiecare linie conține desenul dinainte, textul și nodurile și săgețile așteptate. Modelul primește doar desenul și textul.

| Fișier | Cereri | Stare |
| --- | ---: | --- |
| `graph-requests.jsonl` | 200 | Scrise separat de antrenare. Se citesc doar totalurile. A fost folosit la alegerea între candidați, deci o concluzie finală cere cereri noi. |
| `taught-phrasings.jsonl` | 268 | Formulări din antrenare cu nume nefolosite acolo. Arată dacă tiparele predate au fost învățate. Dezvoltare. |
| `typed-arrows.jsonl` | 60 | Săgeți scrise de la tastatură. Dezvoltare: greșelile au fost citite, iar formulări asemănătoare se predau acum. |
| `references.jsonl` | 160 | Un nod la care se face trimitere fără nume: it, both, the first and the last, the other one, the new one, un nod descris printr-o săgeată, there; câte 20 și 20 de control cu toate nodurile numite. Unul până la trei mesaje pe caz. Scrise de un agent Opus care nu a văzut niciun fișier de antrenare. Deocamdată independent: se citesc doar totalurile pe grup. |

Se rulează cu `tools/simulation/starts162/evaluate.sh` din wireVM-webmeet. Lotul de antrenare este `starts162` din sop-llm-dataset.
