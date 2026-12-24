# Conversations for the three tools that version 8 of execution appends

[English](#english) · [Română](#română)

## English

Evaluation only. Never train on this file. Each line is a conversation in the format of the training batch `starts162`: the drawing before, the messages cut into segments, and for each segment the operations a careful person would expect. Only the drawing and the messages are given to the model; the operations stay with the measuring program.

| File | Conversations | Status |
| --- | ---: | --- |
| `dev.jsonl` | 53 | Written by Opus 5.5 on 24 December 2026 from the brief of the batch, in one call that saw no training file, asked for worlds and wordings other writers would not choose. 121 messages: all the nodes connected at once (`links`, 10), a whole diagram in a shape (`shape`, 9), drawing from the discussion switched off and on (`switch`, 7), stories (`told`, 18) and stories with drawing orders in them (`mixed`, 9). 80 sketches, 20 connections of everything and 9 switches are declared, and 38 segments ask for nothing. 7 of the 60 written conversations were left out because one of their messages is also a training message, word for word once the names are taken out. Development: its failures are read. |

Nine conversations state a number of nodes in words ("four nodes", "nine boxes"), which the node tool did not read when the file was written.

Measured by steps with `tools/simulation/starts162/appended.mjs` in wireVM-webmeet: a step is done, ignored or wrong, and sketches nobody declared are counted apart. The training batch is `starts162` in sop-llm-dataset; its own held-out part is not in this file.

## Română

Numai pentru evaluare. Nu se antrenează niciodată pe acest fișier. Fiecare linie e o conversație în formatul lotului de antrenare `starts162`: desenul dinainte, mesajele tăiate în segmente și, pentru fiecare segment, operațiile pe care le-ar aștepta un om atent. Modelul primește doar desenul și mesajele; operațiile rămân la programul de măsurare.

| Fișier | Conversații | Stare |
| --- | ---: | --- |
| `dev.jsonl` | 53 | Scris de Opus 5.5 pe 24 decembrie 2026 după instrucțiunile lotului, într-un singur apel care nu a văzut niciun fișier de antrenare. 121 de mesaje: legarea tuturor nodurilor (`links`, 10), o diagramă întreagă într-o formă (`shape`, 9), comutatorul desenului din discuție (`switch`, 7), povești (`told`, 18) și povești cu comenzi de desen (`mixed`, 9). Sunt declarate 80 de schițe, 20 de legări și 9 comutări, iar 38 de segmente nu cer nimic. 7 din cele 60 de conversații scrise au fost scoase fiindcă un mesaj al lor e și mesaj de antrenare. Material de dezvoltare: eșecurile lui se citesc. |

Nouă conversații spun numărul de noduri în cuvinte („four nodes”), pe care unealta de noduri nu îl citea când a fost scris fișierul.

Se măsoară pe pași cu `tools/simulation/starts162/appended.mjs` din wireVM-webmeet.
