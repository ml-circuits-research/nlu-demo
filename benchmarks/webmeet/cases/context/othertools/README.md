# The tools that the training data left out

[English](#english) · [Română](#română)

## English

Evaluation only. Never train on these files, and never show them to a writer. Requests for the operations of the drawing that no written training file held before 26 December 2026: undo, redo, clear, turning an arrow round, giving it another end, swapping two nodes, placing one beside another, a small move, a copy, a size in numbers, groups, help. The format is that of the training batch `starts162`: the drawing before, the message cut into segments, the declared operations.

| File | Status |
| --- | --- |
| `own.jsonl`, 28 conversations | Development material. Written by the session that builds the training data, before that data; the wordings were tried on 3.0.174 and their failures were read. |
| `heldout.jsonl` | Independent of the training data. Written by Opus 5.6 on 26 December 2026 in six calls, from the operations and the paragraph of each kind, without the lines of real speech that the training writers get. The training files are written by Haiku 5.5 and Sonnet 5.6. The texts were not read; only counts are looked at. Conversations that `check.mjs` finds malformed are left out. |
| `outside.jsonl` | As `heldout.jsonl`, one call: requests that no tool serves ("cannot"), among ordinary ones. The right answer changes nothing and says so. |

The training batch is kept apart from all three files with `apart.py`.

One sentence of `outside.jsonl`, u009, also stood in the training batch, in a file written on an earlier day (conversation w042). It was found on 26 December at 04:16 and is left out of every fit that starts after that. The models fitted before, up to v35, had seen it: their count on the 40 requests may hold one too many.

Measured with `messages.mjs` of wireVM-webmeet: `build.mjs` runs the declared operations in the real editor and gives the drawing before and after each message; the model gets the drawing before and the message, and its drawing is compared with the declared one, places and sizes included. A conversation that the editor cannot carry out as declared is not counted. `manifest.json` holds the hash and the rows of each file.

## Română

Numai pentru evaluare. Nu se antrenează pe aceste fișiere și nu se arată unui agent care scrie date. Cereri pentru operațiile desenului care lipseau din datele de antrenare până la 26 decembrie 2026: anulare, refacere, golire, întoarcerea unei săgeți, alt capăt pentru o săgeată, schimbarea locurilor a două noduri, așezarea lângă alt nod, o mutare mică, o copie, o mărime în cifre, grupuri, ajutor.

| Fișier | Stare |
| --- | --- |
| `own.jsonl`, 28 de conversații | Material de dezvoltare: formulările au fost încercate pe 3.0.174, iar greșelile au fost citite. |
| `heldout.jsonl` | Independent de datele de antrenare: scris de Opus 5.6, fără să fi fost citit; se privesc doar numerele. |
| `outside.jsonl` | La fel: cereri pe care nicio unealtă nu le poate îndeplini. Răspunsul bun nu schimbă nimic și spune asta. |

O propoziție din `outside.jsonl`, u009, se afla și în datele de antrenare (conversația w042). A fost găsită pe 26 decembrie la 04:16 și este scoasă din antrenările care încep după aceea. Modelele de dinainte, până la v35, o văzuseră.

Se măsoară cu `messages.mjs` din wireVM-webmeet: modelul primește desenul dinainte și mesajul, iar desenul lui se compară cu cel declarat.
