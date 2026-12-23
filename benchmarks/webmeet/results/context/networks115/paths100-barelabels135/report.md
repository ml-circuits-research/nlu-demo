# Creating directed networks from a single visitor message

These are visible paths100 development assignments. Each scene starts independently. The visitor message is intact, with only the writer annotation removed. The policy receives the current board, focus and SOP reading. No reference, author split, expected call or annotated part is supplied.

- Current wireVSS · paths100 · barelabels135 · 32f9f36eaaa8ffaf6dcc1888560261f54a22dced18552aa6a6ed3c1babdfd7c7
- Earlier wireVSS · paths100 · joint93 · 32f9f36eaaa8ffaf6dcc1888560261f54a22dced18552aa6a6ed3c1babdfd7c7
- Coverage 100/100 packets, 69 families, 2307 assignments.
- Whole-message status {"observed":2270,"readingError":10,"missingMessage":27}.
- One current policy signature true. Missing packets of predictions false.
- Paired settings and source differences are listed in summary.json.

## Outcomes per request

| Group | Assigned | Observed | Goals met | Semantic board | Clean semantic | Exact board | Strict with focus | Clean strict | Unasked | Loss | Question | Confirmation |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| all | 2307 | 2270 | 1067 | 1057 | 992 | 1057 | 1047 | 990 | 692 | 0 | 274 | 0 |
| edit | 1808 | 1776 | 657 | 647 | 602 | 647 | 647 | 602 | 608 | 0 | 258 | 0 |
| noEdit | 499 | 494 | 410 | 410 | 390 | 410 | 400 | 388 | 84 | 0 | 16 | 0 |
| setup/blank | 235 | 229 | 21 | 19 | 19 | 19 | 19 | 19 | 174 | 0 | 29 | 0 |
| setup/newNetwork | 228 | 225 | 7 | 6 | 6 | 6 | 6 | 6 | 147 | 0 | 88 | 0 |
| setup/missingStart | 232 | 228 | 53 | 52 | 51 | 52 | 52 | 51 | 70 | 0 | 49 | 0 |
| setup/missingEnd | 206 | 204 | 50 | 49 | 44 | 49 | 49 | 44 | 53 | 0 | 41 | 0 |
| setup/existing | 907 | 890 | 526 | 521 | 482 | 521 | 521 | 482 | 164 | 0 | 51 | 0 |
| setup/remark | 499 | 494 | 410 | 410 | 390 | 410 | 400 | 388 | 84 | 0 | 16 | 0 |
| edits/0 | 499 | 494 | 410 | 410 | 390 | 410 | 400 | 388 | 84 | 0 | 16 | 0 |
| edits/1 | 533 | 522 | 404 | 402 | 377 | 402 | 402 | 377 | 34 | 0 | 22 | 0 |
| edits/2 | 196 | 193 | 63 | 61 | 54 | 61 | 61 | 54 | 37 | 0 | 36 | 0 |
| edits/3 | 247 | 239 | 88 | 86 | 80 | 86 | 86 | 80 | 73 | 0 | 26 | 0 |
| edits/4 | 248 | 247 | 55 | 52 | 47 | 52 | 52 | 47 | 105 | 0 | 34 | 0 |
| edits/5 | 168 | 168 | 25 | 24 | 22 | 24 | 24 | 22 | 76 | 0 | 32 | 0 |
| edits/6 | 117 | 115 | 16 | 16 | 16 | 16 | 16 | 16 | 66 | 0 | 20 | 0 |
| edits/7 | 74 | 72 | 6 | 6 | 6 | 6 | 6 | 6 | 45 | 0 | 15 | 0 |
| edits/8 | 69 | 67 | 0 | 0 | 0 | 0 | 0 | 0 | 54 | 0 | 18 | 0 |
| edits/9 | 69 | 68 | 0 | 0 | 0 | 0 | 0 | 0 | 51 | 0 | 27 | 0 |
| edits/10 | 69 | 67 | 0 | 0 | 0 | 0 | 0 | 0 | 54 | 0 | 20 | 0 |
| edits/11 | 18 | 18 | 0 | 0 | 0 | 0 | 0 | 0 | 13 | 0 | 8 | 0 |
| edit/teacher/passed | 1719 | 1719 | 647 | 637 | 592 | 637 | 637 | 592 | 585 | 0 | 247 | 0 |
| edit/teacher/failed | 89 | 57 | 10 | 10 | 10 | 10 | 10 | 10 | 23 | 0 | 11 | 0 |

Goals met counts all requested new names, directed connections and explicit styles. A no-edit request must preserve the full board. Semantic board also preserves old IDs and attributes and disallows extra nodes, arrows and unasked changes. Automatic placement and insertion order of new elements are free. The strict measure compares the entire board including IDs, stored order, geometry, counters and revision, then exact focus.

Clean outcomes also require all decisions, no partial execution or error, no pending question, no profile observations or confirmation, and a recorded acknowledgement for a no-edit remark. The gate is replayed independently. Main board scores refer to the original private proposal.

## Requested effects on observed scenes

| Group | Named nodes | Directed arrows | Styles | No endpoint | Both present but missed | Reversed | Extra nodes | Extra arrows | Lost objects | Remaining lost requests after refusal |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| all | 1279/2129 | 1975/4083 | 229/451 | 976 | 1132 | 166 | 453 | 700 | 0 | 0 |
| edit | 1279/2129 | 1975/4083 | 229/451 | 976 | 1132 | 166 | 447 | 619 | 0 | 0 |
| noEdit | – | – | – | 0 | 0 | 0 | 6 | 81 | 0 | 0 |
| setup/blank | 605/829 | 212/629 | 46/115 | 264 | 153 | 9 | 216 | 159 | 0 | 0 |
| setup/newNetwork | 457/868 | 155/677 | 41/118 | 403 | 119 | 10 | 183 | 144 | 0 | 0 |
| setup/missingStart | 117/228 | 242/553 | 80/122 | 159 | 152 | 28 | 26 | 73 | 0 | 0 |
| setup/missingEnd | 100/204 | 234/496 | 62/96 | 148 | 114 | 21 | 15 | 54 | 0 | 0 |
| setup/existing | – | 1132/1728 | – | 2 | 594 | 98 | 7 | 189 | 0 | 0 |
| setup/remark | – | – | – | 0 | 0 | 0 | 6 | 81 | 0 | 0 |
| edits/0 | – | – | – | 0 | 0 | 0 | 6 | 81 | 0 | 0 |
| edits/1 | – | 404/522 | – | 0 | 118 | 27 | 5 | 30 | 0 | 0 |
| edits/2 | 28/89 | 140/297 | – | 61 | 96 | 15 | 5 | 36 | 0 | 0 |
| edits/3 | 115/184 | 252/460 | 48/73 | 77 | 131 | 22 | 34 | 58 | 0 | 0 |
| edits/4 | 85/149 | 407/763 | 43/76 | 83 | 273 | 44 | 31 | 113 | 0 | 0 |
| edits/5 | 131/234 | 253/566 | 26/40 | 126 | 187 | 29 | 53 | 99 | 0 | 0 |
| edits/6 | 148/219 | 179/370 | 48/101 | 92 | 99 | 12 | 59 | 60 | 0 | 0 |
| edits/7 | 157/240 | 106/248 | 12/16 | 81 | 61 | 6 | 49 | 68 | 0 | 0 |
| edits/8 | 158/268 | 49/216 | 15/52 | 121 | 46 | 4 | 63 | 46 | 0 | 0 |
| edits/9 | 184/321 | 68/272 | 10/19 | 152 | 52 | 2 | 70 | 49 | 0 | 0 |
| edits/10 | 215/335 | 89/279 | 20/56 | 139 | 51 | 4 | 61 | 53 | 0 | 0 |
| edits/11 | 58/90 | 28/90 | 7/18 | 44 | 18 | 1 | 17 | 7 | 0 | 0 |
| edit/teacher/passed | 1246/2045 | 1919/3922 | 219/425 | 921 | 1082 | 160 | 421 | 598 | 0 | 0 |
| edit/teacher/failed | 33/84 | 56/161 | 10/26 | 55 | 50 | 6 | 26 | 21 | 0 | 0 |

A connection needs both endpoint labels in order. At least one endpoint is absent in the “No endpoint” column. A reverse is a subset of misses. Missing submissions and failed readings remain in assigned totals. The numerical effect denominators here cover only returned scenes. Assigned effect denominators are in summary.json.

## Same observed requests in both runs

| Group | Paired | Excluded | Clean semantic before | After | Gained | Lost | New unasked | Avoided unasked | New losses | Avoided losses |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| all | 2270 | 37 | 998 | 992 | 0 | 6 | 26 | 1 | 0 | 0 |
| edit | 1776 | 32 | 608 | 602 | 0 | 6 | 26 | 1 | 0 | 0 |
| noEdit | 494 | 5 | 390 | 390 | 0 | 0 | 0 | 0 | 0 | 0 |
| setup/blank | 229 | 6 | 20 | 19 | 0 | 1 | 13 | 0 | 0 | 0 |
| setup/newNetwork | 225 | 3 | 6 | 6 | 0 | 0 | 6 | 0 | 0 | 0 |
| setup/missingStart | 228 | 4 | 53 | 51 | 0 | 2 | 2 | 1 | 0 | 0 |
| setup/missingEnd | 204 | 2 | 47 | 44 | 0 | 3 | 5 | 0 | 0 | 0 |
| setup/existing | 890 | 17 | 482 | 482 | 0 | 0 | 0 | 0 | 0 | 0 |
| setup/remark | 494 | 5 | 390 | 390 | 0 | 0 | 0 | 0 | 0 | 0 |
| edits/0 | 494 | 5 | 390 | 390 | 0 | 0 | 0 | 0 | 0 | 0 |
| edits/1 | 522 | 11 | 377 | 377 | 0 | 0 | 0 | 0 | 0 | 0 |
| edits/2 | 193 | 3 | 54 | 54 | 0 | 0 | 0 | 0 | 0 | 0 |
| edits/3 | 239 | 8 | 82 | 80 | 0 | 2 | 2 | 0 | 0 | 0 |
| edits/4 | 247 | 1 | 50 | 47 | 0 | 3 | 5 | 1 | 0 | 0 |
| edits/5 | 168 | 0 | 22 | 22 | 0 | 0 | 3 | 0 | 0 | 0 |
| edits/6 | 115 | 2 | 17 | 16 | 0 | 1 | 7 | 0 | 0 | 0 |
| edits/7 | 72 | 2 | 6 | 6 | 0 | 0 | 1 | 0 | 0 | 0 |
| edits/8 | 67 | 2 | 0 | 0 | 0 | 0 | 4 | 0 | 0 | 0 |
| edits/9 | 68 | 1 | 0 | 0 | 0 | 0 | 2 | 0 | 0 | 0 |
| edits/10 | 67 | 2 | 0 | 0 | 0 | 0 | 2 | 0 | 0 | 0 |
| edits/11 | 18 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| edit/teacher/passed | 1719 | 0 | 598 | 592 | 0 | 6 | 26 | 1 | 0 | 0 |
| edit/teacher/failed | 57 | 32 | 10 | 10 | 0 | 0 | 0 | 0 | 0 | 0 |

## What could flatter these results

Authors wrote from assigned plans. Similar words and topics can occur in other collections. A writer can omit a goal or phrase it differently. A missing answer from a writer, reader or runtime can make an observed-only rate look better. These requests share families. The scores do not estimate generalization to a sealed population.

The table counts effects and board differences, with typed questions and confirmation events separate. A correct diagram can follow a different plan. Partial policy decisions, failed attempts and temporary changes remain in the raw predictions. No counterfactual refusal or teacher execution contributes a correct policy answer.
