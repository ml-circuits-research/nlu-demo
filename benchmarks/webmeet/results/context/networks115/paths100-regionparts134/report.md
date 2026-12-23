# Creating directed networks from a single visitor message

These are visible paths100 development assignments. Each scene starts independently. The visitor message is intact, with only the writer annotation removed. The policy receives the current board, focus and SOP reading. No reference, author split, expected call or annotated part is supplied.

- Current wireVSS · paths100 · regionparts134 · 32f9f36eaaa8ffaf6dcc1888560261f54a22dced18552aa6a6ed3c1babdfd7c7
- Earlier wireVSS · paths100 · joint93 · 32f9f36eaaa8ffaf6dcc1888560261f54a22dced18552aa6a6ed3c1babdfd7c7
- Coverage 100/100 packets, 69 families, 2307 assignments.
- Whole-message status {"observed":2270,"readingError":10,"missingMessage":27}.
- One current policy signature true. Missing packets of predictions false.
- Paired settings and source differences are listed in summary.json.

## Outcomes per request

| Group | Assigned | Observed | Goals met | Semantic board | Clean semantic | Exact board | Strict with focus | Clean strict | Unasked | Loss | Question | Confirmation |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| all | 2307 | 2270 | 1167 | 1106 | 795 | 1100 | 1060 | 780 | 704 | 7 | 731 | 7 |
| edit | 1808 | 1776 | 821 | 760 | 536 | 754 | 749 | 530 | 558 | 6 | 628 | 6 |
| noEdit | 499 | 494 | 346 | 346 | 259 | 346 | 311 | 250 | 146 | 1 | 103 | 1 |
| setup/blank | 235 | 229 | 50 | 45 | 41 | 41 | 41 | 37 | 123 | 0 | 84 | 0 |
| setup/newNetwork | 228 | 225 | 24 | 19 | 17 | 18 | 18 | 16 | 118 | 2 | 142 | 2 |
| setup/missingStart | 232 | 228 | 60 | 58 | 51 | 57 | 57 | 50 | 73 | 1 | 101 | 1 |
| setup/missingEnd | 206 | 204 | 61 | 58 | 46 | 58 | 58 | 46 | 62 | 2 | 80 | 2 |
| setup/existing | 907 | 890 | 626 | 580 | 381 | 580 | 575 | 381 | 182 | 1 | 221 | 1 |
| setup/remark | 499 | 494 | 346 | 346 | 259 | 346 | 311 | 250 | 146 | 1 | 103 | 1 |
| edits/0 | 499 | 494 | 346 | 346 | 259 | 346 | 311 | 250 | 146 | 1 | 103 | 1 |
| edits/1 | 533 | 522 | 418 | 385 | 253 | 385 | 382 | 253 | 74 | 1 | 128 | 1 |
| edits/2 | 196 | 193 | 102 | 95 | 68 | 95 | 94 | 68 | 40 | 1 | 68 | 1 |
| edits/3 | 247 | 239 | 107 | 99 | 71 | 99 | 98 | 71 | 67 | 1 | 73 | 1 |
| edits/4 | 248 | 247 | 92 | 87 | 64 | 87 | 87 | 64 | 86 | 1 | 76 | 1 |
| edits/5 | 168 | 168 | 42 | 40 | 31 | 40 | 40 | 31 | 69 | 1 | 66 | 1 |
| edits/6 | 117 | 115 | 25 | 24 | 22 | 23 | 23 | 21 | 61 | 1 | 52 | 1 |
| edits/7 | 74 | 72 | 16 | 14 | 13 | 13 | 13 | 12 | 30 | 0 | 37 | 0 |
| edits/8 | 69 | 67 | 6 | 4 | 3 | 3 | 3 | 2 | 43 | 0 | 35 | 0 |
| edits/9 | 69 | 68 | 8 | 7 | 6 | 6 | 6 | 5 | 32 | 0 | 43 | 0 |
| edits/10 | 69 | 67 | 4 | 4 | 4 | 2 | 2 | 2 | 45 | 0 | 40 | 0 |
| edits/11 | 18 | 18 | 1 | 1 | 1 | 1 | 1 | 1 | 11 | 0 | 10 | 0 |
| edit/teacher/passed | 1719 | 1719 | 810 | 750 | 529 | 744 | 739 | 523 | 530 | 6 | 601 | 6 |
| edit/teacher/failed | 89 | 57 | 11 | 10 | 7 | 10 | 10 | 7 | 28 | 0 | 27 | 0 |

Goals met counts all requested new names, directed connections and explicit styles. A no-edit request must preserve the full board. Semantic board also preserves old IDs and attributes and disallows extra nodes, arrows and unasked changes. Automatic placement and insertion order of new elements are free. The strict measure compares the entire board including IDs, stored order, geometry, counters and revision, then exact focus.

Clean outcomes also require all decisions, no partial execution or error, no pending question, no profile observations or confirmation, and a recorded acknowledgement for a no-edit remark. The gate is replayed independently. Main board scores refer to the original private proposal.

## Requested effects on observed scenes

| Group | Named nodes | Directed arrows | Styles | No endpoint | Both present but missed | Reversed | Extra nodes | Extra arrows | Lost objects | Remaining lost requests after refusal |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| all | 1122/2129 | 2341/4083 | 204/451 | 1105 | 637 | 178 | 307 | 554 | 7 | 0 |
| edit | 1122/2129 | 2341/4083 | 204/451 | 1105 | 637 | 178 | 280 | 416 | 6 | 0 |
| noEdit | – | – | – | 0 | 0 | 0 | 27 | 138 | 1 | 0 |
| setup/blank | 536/829 | 252/629 | 41/115 | 325 | 52 | 12 | 117 | 76 | 0 | 0 |
| setup/newNetwork | 376/868 | 178/677 | 43/118 | 449 | 50 | 5 | 82 | 64 | 2 | 0 |
| setup/missingStart | 111/228 | 276/553 | 68/122 | 178 | 99 | 24 | 31 | 63 | 1 | 0 |
| setup/missingEnd | 99/204 | 268/496 | 52/96 | 149 | 79 | 18 | 19 | 40 | 2 | 0 |
| setup/existing | – | 1367/1728 | – | 4 | 357 | 119 | 31 | 173 | 1 | 0 |
| setup/remark | – | – | – | 0 | 0 | 0 | 27 | 138 | 1 | 0 |
| edits/0 | – | – | – | 0 | 0 | 0 | 27 | 138 | 1 | 0 |
| edits/1 | – | 418/522 | – | 1 | 103 | 30 | 22 | 54 | 1 | 0 |
| edits/2 | 34/89 | 199/297 | – | 55 | 43 | 18 | 14 | 26 | 1 | 0 |
| edits/3 | 106/184 | 306/460 | 42/73 | 78 | 76 | 28 | 34 | 47 | 1 | 0 |
| edits/4 | 85/149 | 519/763 | 40/76 | 90 | 154 | 42 | 20 | 80 | 1 | 0 |
| edits/5 | 124/234 | 323/566 | 24/40 | 129 | 114 | 30 | 37 | 71 | 1 | 0 |
| edits/6 | 124/219 | 195/370 | 43/101 | 120 | 55 | 15 | 33 | 47 | 1 | 0 |
| edits/7 | 129/240 | 105/248 | 8/16 | 115 | 28 | 5 | 22 | 25 | 0 | 0 |
| edits/8 | 142/268 | 67/216 | 12/52 | 132 | 17 | 4 | 33 | 20 | 0 | 0 |
| edits/9 | 147/321 | 85/272 | 8/19 | 169 | 18 | 3 | 29 | 16 | 0 | 0 |
| edits/10 | 177/335 | 90/279 | 20/56 | 169 | 20 | 2 | 29 | 23 | 0 | 0 |
| edits/11 | 54/90 | 34/90 | 7/18 | 47 | 9 | 1 | 7 | 7 | 0 | 0 |
| edit/teacher/passed | 1089/2045 | 2268/3922 | 197/425 | 1049 | 605 | 169 | 259 | 397 | 6 | 0 |
| edit/teacher/failed | 33/84 | 73/161 | 7/26 | 56 | 32 | 9 | 21 | 19 | 0 | 0 |

A connection needs both endpoint labels in order. At least one endpoint is absent in the “No endpoint” column. A reverse is a subset of misses. Missing submissions and failed readings remain in assigned totals. The numerical effect denominators here cover only returned scenes. Assigned effect denominators are in summary.json.

## Same observed requests in both runs

| Group | Paired | Excluded | Clean semantic before | After | Gained | Lost | New unasked | Avoided unasked | New losses | Avoided losses |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| all | 2270 | 37 | 998 | 795 | 145 | 348 | 246 | 209 | 7 | 0 |
| edit | 1776 | 32 | 608 | 536 | 145 | 217 | 176 | 201 | 6 | 0 |
| noEdit | 494 | 5 | 390 | 259 | 0 | 131 | 70 | 8 | 1 | 0 |
| setup/blank | 229 | 6 | 20 | 41 | 30 | 9 | 22 | 60 | 0 | 0 |
| setup/newNetwork | 225 | 3 | 6 | 17 | 13 | 2 | 23 | 46 | 2 | 0 |
| setup/missingStart | 228 | 4 | 53 | 51 | 14 | 16 | 21 | 17 | 1 | 0 |
| setup/missingEnd | 204 | 2 | 47 | 46 | 17 | 18 | 30 | 16 | 2 | 0 |
| setup/existing | 890 | 17 | 482 | 381 | 71 | 172 | 80 | 62 | 1 | 0 |
| setup/remark | 494 | 5 | 390 | 259 | 0 | 131 | 70 | 8 | 1 | 0 |
| edits/0 | 494 | 5 | 390 | 259 | 0 | 131 | 70 | 8 | 1 | 0 |
| edits/1 | 522 | 11 | 377 | 253 | 1 | 125 | 42 | 2 | 1 | 0 |
| edits/2 | 193 | 3 | 54 | 68 | 32 | 18 | 20 | 17 | 1 | 0 |
| edits/3 | 239 | 8 | 82 | 71 | 23 | 34 | 24 | 28 | 1 | 0 |
| edits/4 | 247 | 1 | 50 | 64 | 40 | 26 | 27 | 42 | 1 | 0 |
| edits/5 | 168 | 0 | 22 | 31 | 16 | 7 | 16 | 20 | 1 | 0 |
| edits/6 | 115 | 2 | 17 | 22 | 10 | 5 | 19 | 17 | 1 | 0 |
| edits/7 | 72 | 2 | 6 | 13 | 9 | 2 | 6 | 20 | 0 | 0 |
| edits/8 | 67 | 2 | 0 | 3 | 3 | 0 | 6 | 13 | 0 | 0 |
| edits/9 | 68 | 1 | 0 | 6 | 6 | 0 | 6 | 23 | 0 | 0 |
| edits/10 | 67 | 2 | 0 | 4 | 4 | 0 | 7 | 14 | 0 | 0 |
| edits/11 | 18 | 0 | 0 | 1 | 1 | 0 | 3 | 5 | 0 | 0 |
| edit/teacher/passed | 1719 | 0 | 598 | 529 | 144 | 213 | 168 | 198 | 6 | 0 |
| edit/teacher/failed | 57 | 32 | 10 | 7 | 1 | 4 | 8 | 3 | 0 | 0 |

## What could flatter these results

Authors wrote from assigned plans. Similar words and topics can occur in other collections. A writer can omit a goal or phrase it differently. A missing answer from a writer, reader or runtime can make an observed-only rate look better. These requests share families. The scores do not estimate generalization to a sealed population.

The table counts effects and board differences, with typed questions and confirmation events separate. A correct diagram can follow a different plan. Partial policy decisions, failed attempts and temporary changes remain in the raw predictions. No counterfactual refusal or teacher execution contributes a correct policy answer.
