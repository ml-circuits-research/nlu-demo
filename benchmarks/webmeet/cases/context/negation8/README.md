# Negations, and the Auto-draw box by words

[English](#english) · [Română](#română)

## English

Evaluation only. Never train on this file. Each line is a conversation in the format of the training batch `starts162`: the drawing before, the message cut into segments, the operations a careful person would expect, and `keep`: the nodes that the message rules out or protects and that must look afterwards as before. Only the drawing and the message are given to the model.

| File | Conversations | Status |
| --- | ---: | --- |
| `dev.jsonl` | 89 | Written by Opus 5.5 on 24 December 2026 from the brief of the batch, in one call that saw no training file, after the review of 21:08 found that the change a message rules out was made in 15 of 72 hidden messages. Kinds: `forbid` 8, `beside` 10, `allbut` 12, `notthat` 7, `instead` 8, `butnot` 8, `only` 6, `nolonger` 6, `mind` 6, `auto` 18. One of the 90 written was left out with `apart.py`: its message shares three quarters of its words with a training message. Development: its failures are read. It is not the hidden set of the review. |

Measured with `tools/simulation/starts162/negated.mjs` in wireVM-webmeet: the drawing after the message exact or not, and whether a node of `keep` was changed. With `QUESTION=1` every conversation starts with a question of the interview open, as on the page.

## Română

Numai pentru evaluare. Nu se antrenează niciodată pe acest fișier. Fiecare linie e o conversație în formatul lotului `starts162`: desenul dinainte, mesajul, operațiile așteptate și `keep`: nodurile pe care mesajul le exclude sau le protejează și care trebuie să arate la fel după mesaj. Modelul primește doar desenul și mesajul.

`dev.jsonl`, 89 conversații, scrise de Opus 5.5 pe 24 decembrie 2026 într-un apel care nu a văzut niciun fișier de antrenare, după review-ul de la 21:08. Material de dezvoltare: eșecurile lui se citesc. Nu e setul ascuns al review-ului.

Se măsoară cu `tools/simulation/starts162/negated.mjs` din wireVM-webmeet; cu `QUESTION=1` fiecare conversație pornește cu o întrebare a interviului deschisă, ca pe pagină.
