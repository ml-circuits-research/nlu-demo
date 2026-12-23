# Creating directed networks from a single visitor message

These are visible paths100 development assignments. Each scene starts independently. The visitor message is intact, with only the writer annotation removed. The policy receives the current board, focus and SOP reading. No reference, author split, expected call or annotated part is supplied.

- Current wireVSS · sketch127 · joint93 · 03322cd3b0e11e3f9440052d2ac454914229269edccdb8f90f850bb758d1891b
- Earlier wireVSS · paths100 · joint93 · 32f9f36eaaa8ffaf6dcc1888560261f54a22dced18552aa6a6ed3c1babdfd7c7
- Coverage 100/100 packets, 69 families, 2307 assignments.
- Whole-message status {"observed":2270,"readingError":10,"missingMessage":27}.
- One current policy signature true. Missing packets of predictions false.
- Paired settings and source differences are listed in summary.json.

## Outcomes per request

| Group | Assigned | Observed | Goals met | Semantic board | Clean semantic | Exact board | Strict with focus | Clean strict | Unasked | Loss | Question | Confirmation |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| all | 2307 | 2270 | 1019 | 987 | 888 | 982 | 973 | 884 | 716 | 0 | 232 | 0 |
| edit | 1808 | 1776 | 609 | 577 | 521 | 572 | 572 | 518 | 632 | 0 | 219 | 0 |
| noEdit | 499 | 494 | 410 | 410 | 367 | 410 | 401 | 366 | 84 | 0 | 13 | 0 |
| setup/blank | 235 | 229 | 42 | 35 | 32 | 31 | 31 | 30 | 159 | 0 | 27 | 0 |
| setup/newNetwork | 228 | 225 | 16 | 13 | 12 | 12 | 12 | 11 | 152 | 0 | 75 | 0 |
| setup/missingStart | 232 | 228 | 56 | 51 | 50 | 51 | 51 | 50 | 71 | 0 | 44 | 0 |
| setup/missingEnd | 206 | 204 | 53 | 50 | 47 | 50 | 50 | 47 | 69 | 0 | 20 | 0 |
| setup/existing | 907 | 890 | 442 | 428 | 380 | 428 | 428 | 380 | 181 | 0 | 53 | 0 |
| setup/remark | 499 | 494 | 410 | 410 | 367 | 410 | 401 | 366 | 84 | 0 | 13 | 0 |
| edits/0 | 499 | 494 | 410 | 410 | 367 | 410 | 401 | 366 | 84 | 0 | 13 | 0 |
| edits/1 | 533 | 522 | 323 | 317 | 286 | 317 | 317 | 286 | 47 | 0 | 23 | 0 |
| edits/2 | 196 | 193 | 63 | 61 | 51 | 61 | 61 | 51 | 40 | 0 | 27 | 0 |
| edits/3 | 247 | 239 | 97 | 82 | 76 | 82 | 82 | 76 | 85 | 0 | 29 | 0 |
| edits/4 | 248 | 247 | 71 | 70 | 66 | 69 | 69 | 65 | 90 | 0 | 22 | 0 |
| edits/5 | 168 | 168 | 32 | 27 | 24 | 24 | 24 | 23 | 84 | 0 | 28 | 0 |
| edits/6 | 117 | 115 | 15 | 13 | 11 | 12 | 12 | 10 | 71 | 0 | 16 | 0 |
| edits/7 | 74 | 72 | 5 | 4 | 4 | 4 | 4 | 4 | 44 | 0 | 12 | 0 |
| edits/8 | 69 | 67 | 0 | 0 | 0 | 0 | 0 | 0 | 53 | 0 | 15 | 0 |
| edits/9 | 69 | 68 | 2 | 2 | 2 | 2 | 2 | 2 | 48 | 0 | 21 | 0 |
| edits/10 | 69 | 67 | 1 | 1 | 1 | 1 | 1 | 1 | 57 | 0 | 20 | 0 |
| edits/11 | 18 | 18 | 0 | 0 | 0 | 0 | 0 | 0 | 13 | 0 | 6 | 0 |
| edit/teacher/passed | 1719 | 1719 | 600 | 569 | 514 | 564 | 564 | 511 | 599 | 0 | 208 | 0 |
| edit/teacher/failed | 89 | 57 | 9 | 8 | 7 | 8 | 8 | 7 | 33 | 0 | 11 | 0 |

Goals met counts all requested new names, directed connections and explicit styles. A no-edit request must preserve the full board. Semantic board also preserves old IDs and attributes and disallows extra nodes, arrows and unasked changes. Automatic placement and insertion order of new elements are free. The strict measure compares the entire board including IDs, stored order, geometry, counters and revision, then exact focus.

Clean outcomes also require all decisions, no partial execution or error, no pending question, no profile observations or confirmation, and a recorded acknowledgement for a no-edit remark. The gate is replayed independently. Main board scores refer to the original private proposal.

## Requested effects on observed scenes

| Group | Named nodes | Directed arrows | Styles | No endpoint | Both present but missed | Reversed | Extra nodes | Extra arrows | Lost objects | Remaining lost requests after refusal |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| all | 1525/2129 | 1980/4083 | 269/451 | 722 | 1381 | 203 | 389 | 858 | 0 | 0 |
| edit | 1525/2129 | 1980/4083 | 269/451 | 722 | 1381 | 203 | 376 | 780 | 0 | 0 |
| noEdit | – | – | – | 0 | 0 | 0 | 13 | 78 | 0 | 0 |
| setup/blank | 687/829 | 265/629 | 62/115 | 176 | 188 | 37 | 140 | 238 | 0 | 0 |
| setup/newNetwork | 557/868 | 191/677 | 54/118 | 330 | 156 | 29 | 133 | 197 | 0 | 0 |
| setup/missingStart | 146/228 | 248/553 | 87/122 | 117 | 188 | 19 | 35 | 77 | 0 | 0 |
| setup/missingEnd | 135/204 | 244/496 | 66/96 | 99 | 153 | 23 | 33 | 72 | 0 | 0 |
| setup/existing | – | 1032/1728 | – | 0 | 696 | 95 | 35 | 196 | 0 | 0 |
| setup/remark | – | – | – | 0 | 0 | 0 | 13 | 78 | 0 | 0 |
| edits/0 | – | – | – | 0 | 0 | 0 | 13 | 78 | 0 | 0 |
| edits/1 | – | 323/522 | – | 0 | 199 | 21 | 22 | 32 | 0 | 0 |
| edits/2 | 53/89 | 127/297 | – | 36 | 134 | 12 | 16 | 40 | 0 | 0 |
| edits/3 | 134/184 | 250/460 | 52/73 | 56 | 154 | 28 | 39 | 89 | 0 | 0 |
| edits/4 | 98/149 | 426/763 | 49/76 | 70 | 267 | 44 | 25 | 104 | 0 | 0 |
| edits/5 | 161/234 | 295/566 | 31/40 | 86 | 185 | 28 | 41 | 103 | 0 | 0 |
| edits/6 | 165/219 | 181/370 | 62/101 | 72 | 117 | 14 | 41 | 81 | 0 | 0 |
| edits/7 | 178/240 | 98/248 | 10/16 | 70 | 80 | 14 | 46 | 81 | 0 | 0 |
| edits/8 | 198/268 | 74/216 | 26/52 | 86 | 56 | 10 | 41 | 61 | 0 | 0 |
| edits/9 | 233/321 | 90/272 | 12/19 | 104 | 78 | 12 | 44 | 74 | 0 | 0 |
| edits/10 | 243/335 | 92/279 | 18/56 | 104 | 83 | 13 | 50 | 90 | 0 | 0 |
| edits/11 | 62/90 | 24/90 | 9/18 | 38 | 28 | 7 | 11 | 25 | 0 | 0 |
| edit/teacher/passed | 1481/2045 | 1922/3922 | 257/425 | 672 | 1328 | 195 | 344 | 740 | 0 | 0 |
| edit/teacher/failed | 44/84 | 58/161 | 12/26 | 50 | 53 | 8 | 32 | 40 | 0 | 0 |

A connection needs both endpoint labels in order. At least one endpoint is absent in the “No endpoint” column. A reverse is a subset of misses. Missing submissions and failed readings remain in assigned totals. The numerical effect denominators here cover only returned scenes. Assigned effect denominators are in summary.json.

## Same observed requests in both runs

| Group | Paired | Excluded | Clean semantic before | After | Gained | Lost | New unasked | Avoided unasked | New losses | Avoided losses |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| all | 2270 | 37 | 998 | 888 | 145 | 255 | 257 | 208 | 0 | 0 |
| edit | 1776 | 32 | 608 | 521 | 129 | 216 | 225 | 176 | 0 | 0 |
| noEdit | 494 | 5 | 390 | 367 | 16 | 39 | 32 | 32 | 0 | 0 |
| setup/blank | 229 | 6 | 20 | 32 | 20 | 8 | 38 | 40 | 0 | 0 |
| setup/newNetwork | 225 | 3 | 6 | 12 | 9 | 3 | 34 | 23 | 0 | 0 |
| setup/missingStart | 228 | 4 | 53 | 50 | 15 | 18 | 25 | 23 | 0 | 0 |
| setup/missingEnd | 204 | 2 | 47 | 47 | 22 | 22 | 37 | 16 | 0 | 0 |
| setup/existing | 890 | 17 | 482 | 380 | 63 | 165 | 91 | 74 | 0 | 0 |
| setup/remark | 494 | 5 | 390 | 367 | 16 | 39 | 32 | 32 | 0 | 0 |
| edits/0 | 494 | 5 | 390 | 367 | 16 | 39 | 32 | 32 | 0 | 0 |
| edits/1 | 522 | 11 | 377 | 286 | 29 | 120 | 30 | 17 | 0 | 0 |
| edits/2 | 193 | 3 | 54 | 51 | 20 | 23 | 21 | 18 | 0 | 0 |
| edits/3 | 239 | 8 | 82 | 76 | 24 | 30 | 36 | 22 | 0 | 0 |
| edits/4 | 247 | 1 | 50 | 66 | 33 | 17 | 40 | 51 | 0 | 0 |
| edits/5 | 168 | 0 | 22 | 24 | 13 | 11 | 31 | 20 | 0 | 0 |
| edits/6 | 115 | 2 | 17 | 11 | 5 | 11 | 25 | 13 | 0 | 0 |
| edits/7 | 72 | 2 | 6 | 4 | 2 | 4 | 11 | 11 | 0 | 0 |
| edits/8 | 67 | 2 | 0 | 0 | 0 | 0 | 11 | 8 | 0 | 0 |
| edits/9 | 68 | 1 | 0 | 2 | 2 | 0 | 8 | 9 | 0 | 0 |
| edits/10 | 67 | 2 | 0 | 1 | 1 | 0 | 11 | 6 | 0 | 0 |
| edits/11 | 18 | 0 | 0 | 0 | 0 | 0 | 1 | 1 | 0 | 0 |
| edit/teacher/passed | 1719 | 0 | 598 | 514 | 128 | 212 | 214 | 175 | 0 | 0 |
| edit/teacher/failed | 57 | 32 | 10 | 7 | 1 | 4 | 11 | 1 | 0 | 0 |

## What could flatter these results

Authors wrote from assigned plans. Similar words and topics can occur in other collections. A writer can omit a goal or phrase it differently. A missing answer from a writer, reader or runtime can make an observed-only rate look better. These requests share families. The scores do not estimate generalization to a sealed population.

The table counts effects and board differences, with typed questions and confirmation events separate. A correct diagram can follow a different plan. Partial policy decisions, failed attempts and temporary changes remain in the raw predictions. No counterfactual refusal or teacher execution contributes a correct policy answer.
