# Creating directed networks from a single visitor message

These are visible paths100 development assignments. Each scene starts independently. The visitor message is intact, with only the writer annotation removed. The policy receives the current board, focus and SOP reading. No reference, author split, expected call or annotated part is supplied.

- Current wireVSS · paths100 · joint93 · 32f9f36eaaa8ffaf6dcc1888560261f54a22dced18552aa6a6ed3c1babdfd7c7
- Earlier wireVSS · blend86 · joint93 · acdc41676d8abe9d8d7cc6b1192d003e8c325727df5829ad7e1ca92201ab16a9
- Coverage 100/100 packets, 69 families, 2307 assignments.
- Whole-message status {"observed":2270,"readingError":10,"missingMessage":27}.
- One current policy signature true. Missing packets of predictions false.
- Paired settings and source differences are listed in summary.json.

## Outcomes per request

| Group | Assigned | Observed | Goals met | Semantic board | Clean semantic | Exact board | Strict with focus | Clean strict | Unasked | Loss | Question | Confirmation |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| all | 2307 | 2270 | 1074 | 1064 | 998 | 1064 | 1054 | 996 | 667 | 0 | 276 | 0 |
| edit | 1808 | 1776 | 664 | 654 | 608 | 654 | 654 | 608 | 583 | 0 | 260 | 0 |
| noEdit | 499 | 494 | 410 | 410 | 390 | 410 | 400 | 388 | 84 | 0 | 16 | 0 |
| setup/blank | 235 | 229 | 22 | 20 | 20 | 20 | 20 | 20 | 161 | 0 | 31 | 0 |
| setup/newNetwork | 228 | 225 | 8 | 7 | 6 | 7 | 7 | 6 | 141 | 0 | 88 | 0 |
| setup/missingStart | 232 | 228 | 55 | 54 | 53 | 54 | 54 | 53 | 69 | 0 | 49 | 0 |
| setup/missingEnd | 206 | 204 | 53 | 52 | 47 | 52 | 52 | 47 | 48 | 0 | 41 | 0 |
| setup/existing | 907 | 890 | 526 | 521 | 482 | 521 | 521 | 482 | 164 | 0 | 51 | 0 |
| setup/remark | 499 | 494 | 410 | 410 | 390 | 410 | 400 | 388 | 84 | 0 | 16 | 0 |
| edits/0 | 499 | 494 | 410 | 410 | 390 | 410 | 400 | 388 | 84 | 0 | 16 | 0 |
| edits/1 | 533 | 522 | 404 | 402 | 377 | 402 | 402 | 377 | 34 | 0 | 22 | 0 |
| edits/2 | 196 | 193 | 63 | 61 | 54 | 61 | 61 | 54 | 37 | 0 | 36 | 0 |
| edits/3 | 247 | 239 | 90 | 88 | 82 | 88 | 88 | 82 | 71 | 0 | 26 | 0 |
| edits/4 | 248 | 247 | 58 | 55 | 50 | 55 | 55 | 50 | 101 | 0 | 34 | 0 |
| edits/5 | 168 | 168 | 25 | 24 | 22 | 24 | 24 | 22 | 73 | 0 | 32 | 0 |
| edits/6 | 117 | 115 | 18 | 18 | 17 | 18 | 18 | 17 | 59 | 0 | 20 | 0 |
| edits/7 | 74 | 72 | 6 | 6 | 6 | 6 | 6 | 6 | 44 | 0 | 15 | 0 |
| edits/8 | 69 | 67 | 0 | 0 | 0 | 0 | 0 | 0 | 50 | 0 | 19 | 0 |
| edits/9 | 69 | 68 | 0 | 0 | 0 | 0 | 0 | 0 | 49 | 0 | 27 | 0 |
| edits/10 | 69 | 67 | 0 | 0 | 0 | 0 | 0 | 0 | 52 | 0 | 21 | 0 |
| edits/11 | 18 | 18 | 0 | 0 | 0 | 0 | 0 | 0 | 13 | 0 | 8 | 0 |
| edit/teacher/passed | 1719 | 1719 | 654 | 644 | 598 | 644 | 644 | 598 | 560 | 0 | 249 | 0 |
| edit/teacher/failed | 89 | 57 | 10 | 10 | 10 | 10 | 10 | 10 | 23 | 0 | 11 | 0 |

Goals met counts all requested new names, directed connections and explicit styles. A no-edit request must preserve the full board. Semantic board also preserves old IDs and attributes and disallows extra nodes, arrows and unasked changes. Automatic placement and insertion order of new elements are free. The strict measure compares the entire board including IDs, stored order, geometry, counters and revision, then exact focus.

Clean outcomes also require all decisions, no partial execution or error, no pending question, no profile observations or confirmation, and a recorded acknowledgement for a no-edit remark. The gate is replayed independently. Main board scores refer to the original private proposal.

## Requested effects on observed scenes

| Group | Named nodes | Directed arrows | Styles | No endpoint | Both present but missed | Reversed | Extra nodes | Extra arrows | Lost objects | Remaining lost requests after refusal |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| all | 1304/2129 | 2003/4083 | 242/451 | 941 | 1139 | 165 | 382 | 638 | 0 | 0 |
| edit | 1304/2129 | 2003/4083 | 242/451 | 941 | 1139 | 165 | 376 | 557 | 0 | 0 |
| noEdit | – | – | – | 0 | 0 | 0 | 6 | 81 | 0 | 0 |
| setup/blank | 612/829 | 216/629 | 48/115 | 257 | 156 | 10 | 183 | 136 | 0 | 0 |
| setup/newNetwork | 467/868 | 166/677 | 46/118 | 389 | 122 | 9 | 153 | 118 | 0 | 0 |
| setup/missingStart | 120/228 | 246/553 | 83/122 | 155 | 152 | 28 | 23 | 70 | 0 | 0 |
| setup/missingEnd | 105/204 | 243/496 | 65/96 | 138 | 115 | 20 | 10 | 44 | 0 | 0 |
| setup/existing | – | 1132/1728 | – | 2 | 594 | 98 | 7 | 189 | 0 | 0 |
| setup/remark | – | – | – | 0 | 0 | 0 | 6 | 81 | 0 | 0 |
| edits/0 | – | – | – | 0 | 0 | 0 | 6 | 81 | 0 | 0 |
| edits/1 | – | 404/522 | – | 0 | 118 | 27 | 5 | 30 | 0 | 0 |
| edits/2 | 28/89 | 140/297 | – | 61 | 96 | 15 | 5 | 36 | 0 | 0 |
| edits/3 | 117/184 | 255/460 | 49/73 | 74 | 131 | 22 | 31 | 54 | 0 | 0 |
| edits/4 | 91/149 | 413/763 | 46/76 | 76 | 274 | 43 | 23 | 105 | 0 | 0 |
| edits/5 | 133/234 | 254/566 | 26/40 | 123 | 189 | 29 | 46 | 96 | 0 | 0 |
| edits/6 | 153/219 | 188/370 | 55/101 | 85 | 97 | 11 | 46 | 43 | 0 | 0 |
| edits/7 | 158/240 | 107/248 | 12/16 | 79 | 62 | 6 | 46 | 65 | 0 | 0 |
| edits/8 | 161/268 | 50/216 | 18/52 | 117 | 49 | 5 | 51 | 38 | 0 | 0 |
| edits/9 | 188/321 | 72/272 | 9/19 | 145 | 55 | 1 | 58 | 42 | 0 | 0 |
| edits/10 | 217/335 | 92/279 | 20/56 | 137 | 50 | 5 | 49 | 41 | 0 | 0 |
| edits/11 | 58/90 | 28/90 | 7/18 | 44 | 18 | 1 | 16 | 7 | 0 | 0 |
| edit/teacher/passed | 1271/2045 | 1947/3922 | 232/425 | 886 | 1089 | 159 | 350 | 537 | 0 | 0 |
| edit/teacher/failed | 33/84 | 56/161 | 10/26 | 55 | 50 | 6 | 26 | 20 | 0 | 0 |

A connection needs both endpoint labels in order. At least one endpoint is absent in the “No endpoint” column. A reverse is a subset of misses. Missing submissions and failed readings remain in assigned totals. The numerical effect denominators here cover only returned scenes. Assigned effect denominators are in summary.json.

## Same observed requests in both runs

| Group | Paired | Excluded | Clean semantic before | After | Gained | Lost | New unasked | Avoided unasked | New losses | Avoided losses |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| all | 2270 | 37 | 389 | 998 | 673 | 64 | 388 | 437 | 0 | 9 |
| edit | 1776 | 32 | 322 | 608 | 332 | 46 | 347 | 236 | 0 | 8 |
| noEdit | 494 | 5 | 67 | 390 | 341 | 18 | 41 | 201 | 0 | 1 |
| setup/blank | 229 | 6 | 4 | 20 | 18 | 2 | 93 | 17 | 0 | 0 |
| setup/newNetwork | 225 | 3 | 0 | 6 | 6 | 0 | 114 | 13 | 0 | 1 |
| setup/missingStart | 228 | 4 | 1 | 53 | 52 | 0 | 34 | 40 | 0 | 2 |
| setup/missingEnd | 204 | 2 | 3 | 47 | 45 | 1 | 24 | 48 | 0 | 1 |
| setup/existing | 890 | 17 | 314 | 482 | 211 | 43 | 82 | 118 | 0 | 4 |
| setup/remark | 494 | 5 | 67 | 390 | 341 | 18 | 41 | 201 | 0 | 1 |
| edits/0 | 494 | 5 | 67 | 390 | 341 | 18 | 41 | 201 | 0 | 1 |
| edits/1 | 522 | 11 | 278 | 377 | 134 | 35 | 24 | 54 | 0 | 2 |
| edits/2 | 193 | 3 | 16 | 54 | 41 | 3 | 21 | 19 | 0 | 1 |
| edits/3 | 239 | 8 | 18 | 82 | 69 | 5 | 40 | 39 | 0 | 1 |
| edits/4 | 247 | 1 | 9 | 50 | 44 | 3 | 50 | 49 | 0 | 2 |
| edits/5 | 168 | 0 | 1 | 22 | 21 | 0 | 38 | 26 | 0 | 0 |
| edits/6 | 115 | 2 | 0 | 17 | 17 | 0 | 30 | 22 | 0 | 1 |
| edits/7 | 72 | 2 | 0 | 6 | 6 | 0 | 31 | 11 | 0 | 0 |
| edits/8 | 67 | 2 | 0 | 0 | 0 | 0 | 33 | 6 | 0 | 0 |
| edits/9 | 68 | 1 | 0 | 0 | 0 | 0 | 36 | 2 | 0 | 0 |
| edits/10 | 67 | 2 | 0 | 0 | 0 | 0 | 34 | 7 | 0 | 1 |
| edits/11 | 18 | 0 | 0 | 0 | 0 | 0 | 10 | 1 | 0 | 0 |
| edit/teacher/passed | 1719 | 0 | 318 | 598 | 325 | 45 | 332 | 226 | 0 | 7 |
| edit/teacher/failed | 57 | 32 | 4 | 10 | 7 | 1 | 15 | 10 | 0 | 1 |

## What could flatter these results

Authors wrote from assigned plans. Similar words and topics can occur in other collections. A writer can omit a goal or phrase it differently. A missing answer from a writer, reader or runtime can make an observed-only rate look better. These requests share families. The scores do not estimate generalization to a sealed population.

The table counts effects and board differences, with typed questions and confirmation events separate. A correct diagram can follow a different plan. Partial policy decisions, failed attempts and temporary changes remain in the raw predictions. No counterfactual refusal or teacher execution contributes a correct policy answer.
