# Creating directed networks from a single visitor message

These are visible paths100 development assignments. Each scene starts independently. The visitor message is intact, with only the writer annotation removed. The policy receives the current board, focus and SOP reading. No reference, author split, expected call or annotated part is supplied.

- Current wireVSS · paths100 · sharedspanlookup99 · 32f9f36eaaa8ffaf6dcc1888560261f54a22dced18552aa6a6ed3c1babdfd7c7
- Earlier wireVSS · paths100 · joint93 · 32f9f36eaaa8ffaf6dcc1888560261f54a22dced18552aa6a6ed3c1babdfd7c7
- Coverage 100/100 packets, 69 families, 2307 assignments.
- Whole-message status {"observed":2270,"readingError":10,"missingMessage":27}.
- One current policy signature true. Missing packets of predictions false.
- Paired settings and source differences are listed in summary.json.

## Outcomes per request

| Group | Assigned | Observed | Goals met | Semantic board | Clean semantic | Exact board | Strict with focus | Clean strict | Unasked | Loss | Question | Confirmation |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| all | 2307 | 2270 | 1000 | 992 | 969 | 987 | 979 | 962 | 707 | 0 | 220 | 0 |
| edit | 1808 | 1776 | 583 | 575 | 563 | 570 | 570 | 558 | 630 | 0 | 217 | 0 |
| noEdit | 499 | 494 | 417 | 417 | 406 | 417 | 409 | 404 | 77 | 0 | 3 | 0 |
| setup/blank | 235 | 229 | 21 | 19 | 19 | 18 | 18 | 18 | 150 | 0 | 27 | 0 |
| setup/newNetwork | 228 | 225 | 8 | 5 | 5 | 4 | 4 | 4 | 137 | 0 | 76 | 0 |
| setup/missingStart | 232 | 228 | 37 | 37 | 35 | 36 | 36 | 34 | 84 | 0 | 63 | 0 |
| setup/missingEnd | 206 | 204 | 29 | 28 | 26 | 28 | 28 | 26 | 65 | 0 | 37 | 0 |
| setup/existing | 907 | 890 | 488 | 486 | 478 | 484 | 484 | 476 | 194 | 0 | 14 | 0 |
| setup/remark | 499 | 494 | 417 | 417 | 406 | 417 | 409 | 404 | 77 | 0 | 3 | 0 |
| edits/0 | 499 | 494 | 417 | 417 | 406 | 417 | 409 | 404 | 77 | 0 | 3 | 0 |
| edits/1 | 533 | 522 | 405 | 404 | 398 | 404 | 404 | 398 | 32 | 0 | 5 | 0 |
| edits/2 | 196 | 193 | 57 | 56 | 55 | 56 | 56 | 55 | 40 | 0 | 25 | 0 |
| edits/3 | 247 | 239 | 77 | 74 | 72 | 73 | 73 | 71 | 76 | 0 | 26 | 0 |
| edits/4 | 248 | 247 | 29 | 28 | 26 | 26 | 26 | 24 | 125 | 0 | 33 | 0 |
| edits/5 | 168 | 168 | 8 | 7 | 6 | 7 | 7 | 6 | 77 | 0 | 33 | 0 |
| edits/6 | 117 | 115 | 2 | 2 | 2 | 1 | 1 | 1 | 72 | 0 | 28 | 0 |
| edits/7 | 74 | 72 | 4 | 4 | 4 | 3 | 3 | 3 | 48 | 0 | 12 | 0 |
| edits/8 | 69 | 67 | 1 | 0 | 0 | 0 | 0 | 0 | 51 | 0 | 15 | 0 |
| edits/9 | 69 | 68 | 0 | 0 | 0 | 0 | 0 | 0 | 47 | 0 | 18 | 0 |
| edits/10 | 69 | 67 | 0 | 0 | 0 | 0 | 0 | 0 | 50 | 0 | 18 | 0 |
| edits/11 | 18 | 18 | 0 | 0 | 0 | 0 | 0 | 0 | 12 | 0 | 4 | 0 |
| edit/teacher/passed | 1719 | 1719 | 573 | 565 | 553 | 560 | 560 | 548 | 603 | 0 | 209 | 0 |
| edit/teacher/failed | 89 | 57 | 10 | 10 | 10 | 10 | 10 | 10 | 27 | 0 | 8 | 0 |

Goals met counts all requested new names, directed connections and explicit styles. A no-edit request must preserve the full board. Semantic board also preserves old IDs and attributes and disallows extra nodes, arrows and unasked changes. Automatic placement and insertion order of new elements are free. The strict measure compares the entire board including IDs, stored order, geometry, counters and revision, then exact focus.

Clean outcomes also require all decisions, no partial execution or error, no pending question, no profile observations or confirmation, and a recorded acknowledgement for a no-edit remark. The gate is replayed independently. Main board scores refer to the original private proposal.

## Requested effects on observed scenes

| Group | Named nodes | Directed arrows | Styles | No endpoint | Both present but missed | Reversed | Extra nodes | Extra arrows | Lost objects | Remaining lost requests after refusal |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| all | 1196/2129 | 1482/4083 | 197/451 | 1070 | 1531 | 166 | 359 | 949 | 0 | 0 |
| edit | 1196/2129 | 1482/4083 | 197/451 | 1070 | 1531 | 166 | 357 | 876 | 0 | 0 |
| noEdit | – | – | – | 0 | 0 | 0 | 2 | 73 | 0 | 0 |
| setup/blank | 568/829 | 143/629 | 42/115 | 298 | 188 | 14 | 169 | 218 | 0 | 0 |
| setup/newNetwork | 425/868 | 59/677 | 35/118 | 442 | 176 | 12 | 146 | 246 | 0 | 0 |
| setup/missingStart | 110/228 | 152/553 | 68/122 | 171 | 230 | 18 | 15 | 87 | 0 | 0 |
| setup/missingEnd | 93/204 | 138/496 | 52/96 | 157 | 201 | 13 | 18 | 65 | 0 | 0 |
| setup/existing | – | 990/1728 | – | 2 | 736 | 109 | 9 | 260 | 0 | 0 |
| setup/remark | – | – | – | 0 | 0 | 0 | 2 | 73 | 0 | 0 |
| edits/0 | – | – | – | 0 | 0 | 0 | 2 | 73 | 0 | 0 |
| edits/1 | – | 405/522 | – | 0 | 117 | 27 | 4 | 29 | 0 | 0 |
| edits/2 | 28/89 | 134/297 | – | 62 | 101 | 16 | 6 | 39 | 0 | 0 |
| edits/3 | 112/184 | 219/460 | 43/73 | 76 | 165 | 21 | 28 | 66 | 0 | 0 |
| edits/4 | 75/149 | 297/763 | 39/76 | 99 | 367 | 43 | 25 | 157 | 0 | 0 |
| edits/5 | 122/234 | 164/566 | 19/40 | 136 | 266 | 25 | 36 | 127 | 0 | 0 |
| edits/6 | 134/219 | 97/370 | 50/101 | 107 | 166 | 10 | 33 | 69 | 0 | 0 |
| edits/7 | 151/240 | 61/248 | 10/16 | 91 | 96 | 7 | 52 | 106 | 0 | 0 |
| edits/8 | 157/268 | 38/216 | 14/52 | 121 | 57 | 5 | 51 | 84 | 0 | 0 |
| edits/9 | 170/321 | 36/272 | 5/19 | 165 | 71 | 6 | 57 | 90 | 0 | 0 |
| edits/10 | 188/335 | 22/279 | 14/56 | 170 | 87 | 4 | 52 | 74 | 0 | 0 |
| edits/11 | 59/90 | 9/90 | 3/18 | 43 | 38 | 2 | 13 | 35 | 0 | 0 |
| edit/teacher/passed | 1167/2045 | 1445/3922 | 191/425 | 1009 | 1468 | 158 | 338 | 843 | 0 | 0 |
| edit/teacher/failed | 29/84 | 37/161 | 6/26 | 61 | 63 | 8 | 19 | 33 | 0 | 0 |

A connection needs both endpoint labels in order. At least one endpoint is absent in the “No endpoint” column. A reverse is a subset of misses. Missing submissions and failed readings remain in assigned totals. The numerical effect denominators here cover only returned scenes. Assigned effect denominators are in summary.json.

## Same observed requests in both runs

| Group | Paired | Excluded | Clean semantic before | After | Gained | Lost | New unasked | Avoided unasked | New losses | Avoided losses |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| all | 2270 | 37 | 998 | 969 | 84 | 113 | 177 | 137 | 0 | 0 |
| edit | 1776 | 32 | 608 | 563 | 65 | 110 | 175 | 128 | 0 | 0 |
| noEdit | 494 | 5 | 390 | 406 | 19 | 3 | 2 | 9 | 0 | 0 |
| setup/blank | 229 | 6 | 20 | 19 | 5 | 6 | 27 | 38 | 0 | 0 |
| setup/newNetwork | 225 | 3 | 6 | 5 | 0 | 1 | 21 | 25 | 0 | 0 |
| setup/missingStart | 228 | 4 | 53 | 35 | 5 | 23 | 34 | 19 | 0 | 0 |
| setup/missingEnd | 204 | 2 | 47 | 26 | 4 | 25 | 32 | 15 | 0 | 0 |
| setup/existing | 890 | 17 | 482 | 478 | 51 | 55 | 61 | 31 | 0 | 0 |
| setup/remark | 494 | 5 | 390 | 406 | 19 | 3 | 2 | 9 | 0 | 0 |
| edits/0 | 494 | 5 | 390 | 406 | 19 | 3 | 2 | 9 | 0 | 0 |
| edits/1 | 522 | 11 | 377 | 398 | 22 | 1 | 0 | 2 | 0 | 0 |
| edits/2 | 193 | 3 | 54 | 55 | 7 | 6 | 4 | 1 | 0 | 0 |
| edits/3 | 239 | 8 | 82 | 72 | 16 | 26 | 23 | 18 | 0 | 0 |
| edits/4 | 247 | 1 | 50 | 26 | 13 | 37 | 50 | 26 | 0 | 0 |
| edits/5 | 168 | 0 | 22 | 6 | 4 | 20 | 29 | 25 | 0 | 0 |
| edits/6 | 115 | 2 | 17 | 2 | 1 | 16 | 30 | 17 | 0 | 0 |
| edits/7 | 72 | 2 | 6 | 4 | 2 | 4 | 12 | 8 | 0 | 0 |
| edits/8 | 67 | 2 | 0 | 0 | 0 | 0 | 10 | 9 | 0 | 0 |
| edits/9 | 68 | 1 | 0 | 0 | 0 | 0 | 9 | 11 | 0 | 0 |
| edits/10 | 67 | 2 | 0 | 0 | 0 | 0 | 6 | 8 | 0 | 0 |
| edits/11 | 18 | 0 | 0 | 0 | 0 | 0 | 2 | 3 | 0 | 0 |
| edit/teacher/passed | 1719 | 0 | 598 | 553 | 63 | 108 | 166 | 123 | 0 | 0 |
| edit/teacher/failed | 57 | 32 | 10 | 10 | 2 | 2 | 9 | 5 | 0 | 0 |

## What could flatter these results

Authors wrote from assigned plans. Similar words and topics can occur in other collections. A writer can omit a goal or phrase it differently. A missing answer from a writer, reader or runtime can make an observed-only rate look better. These requests share families. The scores do not estimate generalization to a sealed population.

The table counts effects and board differences, with typed questions and confirmation events separate. A correct diagram can follow a different plan. Partial policy decisions, failed attempts and temporary changes remain in the raw predictions. No counterfactual refusal or teacher execution contributes a correct policy answer.
