# Drawing requests for starts162

[English](#english) · [Română](#română)

## English

Evaluation only. Never train on these files. Each line has the board before the request, the text, and the nodes and arrows expected after it. Only the board and the text are given to the model.

| File | Requests | Status |
| --- | ---: | --- |
| `graph-requests.jsonl` | 200 | Written separately from training. Read totals only. It has been used to choose between candidates, so a final claim needs new requests. |
| `taught-phrasings.jsonl` | 268 | Wordings from training with names never used there. Shows whether taught patterns were learned. Development. |
| `typed-arrows.jsonl` | 60 | Arrows typed on a keyboard. Development: failures were read, and similar wordings are now taught. |

Run with `tools/simulation/starts162/evaluate.sh` in wireVM-webmeet. The training batch is `starts162` in sop-llm-dataset.

## Română

Numai pentru evaluare. Nu se antrenează pe aceste fișiere. Fiecare linie conține desenul dinainte, textul și nodurile și săgețile așteptate. Modelul primește doar desenul și textul.

| Fișier | Cereri | Stare |
| --- | ---: | --- |
| `graph-requests.jsonl` | 200 | Scrise separat de antrenare. Se citesc doar totalurile. A fost folosit la alegerea între candidați, deci o concluzie finală cere cereri noi. |
| `taught-phrasings.jsonl` | 268 | Formulări din antrenare cu nume nefolosite acolo. Arată dacă tiparele predate au fost învățate. Dezvoltare. |
| `typed-arrows.jsonl` | 60 | Săgeți scrise de la tastatură. Dezvoltare: greșelile au fost citite, iar formulări asemănătoare se predau acum. |

Se rulează cu `tools/simulation/starts162/evaluate.sh` din wireVM-webmeet. Lotul de antrenare este `starts162` din sop-llm-dataset.
