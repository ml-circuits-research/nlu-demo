# Creating directed networks from a single visitor message

These are visible paths100 development assignments. Each scene starts independently. The visitor message is intact, with only the writer annotation removed. The policy receives the current board, focus and SOP reading. No reference, author split, expected call or annotated part is supplied.

- Current wireVSS · paths118 · joint93 · e69dc4266147fb34d6ceeb9c70a959110f2a4bd53059b24aa50de6caf04629dd
- Earlier wireVSS · paths100 · joint93 · 32f9f36eaaa8ffaf6dcc1888560261f54a22dced18552aa6a6ed3c1babdfd7c7
- Coverage 100/100 packets, 69 families, 2307 assignments.
- Whole-message status {"observed":2270,"readingError":10,"missingMessage":27}.
- One current policy signature true. Missing packets of predictions false.
- Paired settings and source differences are listed in summary.json.

## Outcomes per request

| Group | Assigned | Observed | Goals met | Semantic board | Clean semantic | Exact board | Strict with focus | Clean strict | Unasked | Loss | Question | Confirmation |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| all | 2307 | 2270 | 1078 | 1057 | 1014 | 1057 | 1050 | 1012 | 668 | 1 | 181 | 1 |
| edit | 1808 | 1776 | 634 | 613 | 585 | 613 | 613 | 585 | 618 | 1 | 173 | 1 |
| noEdit | 499 | 494 | 444 | 444 | 429 | 444 | 437 | 427 | 50 | 0 | 8 | 0 |
| setup/blank | 235 | 229 | 26 | 23 | 22 | 23 | 23 | 22 | 160 | 0 | 25 | 0 |
| setup/newNetwork | 228 | 225 | 10 | 7 | 7 | 7 | 7 | 7 | 148 | 1 | 63 | 1 |
| setup/missingStart | 232 | 228 | 54 | 50 | 50 | 50 | 50 | 50 | 67 | 0 | 27 | 0 |
| setup/missingEnd | 206 | 204 | 40 | 40 | 38 | 40 | 40 | 38 | 53 | 0 | 26 | 0 |
| setup/existing | 907 | 890 | 504 | 493 | 468 | 493 | 493 | 468 | 190 | 0 | 32 | 0 |
| setup/remark | 499 | 494 | 444 | 444 | 429 | 444 | 437 | 427 | 50 | 0 | 8 | 0 |
| edits/0 | 499 | 494 | 444 | 444 | 429 | 444 | 437 | 427 | 50 | 0 | 8 | 0 |
| edits/1 | 533 | 522 | 399 | 390 | 373 | 390 | 390 | 373 | 42 | 0 | 14 | 0 |
| edits/2 | 196 | 193 | 55 | 53 | 47 | 53 | 53 | 47 | 41 | 0 | 23 | 0 |
| edits/3 | 247 | 239 | 81 | 78 | 75 | 78 | 78 | 75 | 73 | 0 | 23 | 0 |
| edits/4 | 248 | 247 | 55 | 52 | 52 | 52 | 52 | 52 | 97 | 0 | 13 | 0 |
| edits/5 | 168 | 168 | 24 | 22 | 21 | 22 | 22 | 21 | 80 | 0 | 16 | 0 |
| edits/6 | 117 | 115 | 12 | 12 | 12 | 12 | 12 | 12 | 65 | 0 | 15 | 0 |
| edits/7 | 74 | 72 | 7 | 5 | 5 | 5 | 5 | 5 | 49 | 0 | 10 | 0 |
| edits/8 | 69 | 67 | 0 | 0 | 0 | 0 | 0 | 0 | 55 | 0 | 11 | 0 |
| edits/9 | 69 | 68 | 1 | 1 | 0 | 1 | 1 | 0 | 49 | 0 | 21 | 0 |
| edits/10 | 69 | 67 | 0 | 0 | 0 | 0 | 0 | 0 | 53 | 0 | 22 | 0 |
| edits/11 | 18 | 18 | 0 | 0 | 0 | 0 | 0 | 0 | 14 | 1 | 5 | 1 |
| edit/teacher/passed | 1719 | 1719 | 623 | 603 | 575 | 603 | 603 | 575 | 592 | 1 | 168 | 1 |
| edit/teacher/failed | 89 | 57 | 11 | 10 | 10 | 10 | 10 | 10 | 26 | 0 | 5 | 0 |

Goals met counts all requested new names, directed connections and explicit styles. A no-edit request must preserve the full board. Semantic board also preserves old IDs and attributes and disallows extra nodes, arrows and unasked changes. Automatic placement and insertion order of new elements are free. The strict measure compares the entire board including IDs, stored order, geometry, counters and revision, then exact focus.

Clean outcomes also require all decisions, no partial execution or error, no pending question, no profile observations or confirmation, and a recorded acknowledgement for a no-edit remark. The gate is replayed independently. Main board scores refer to the original private proposal.

## Requested effects on observed scenes

| Group | Named nodes | Directed arrows | Styles | No endpoint | Both present but missed | Reversed | Extra nodes | Extra arrows | Lost objects | Remaining lost requests after refusal |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| all | 1227/2129 | 1919/4083 | 240/451 | 1042 | 1122 | 160 | 307 | 687 | 1 | 0 |
| edit | 1227/2129 | 1919/4083 | 240/451 | 1042 | 1122 | 160 | 303 | 638 | 1 | 0 |
| noEdit | – | – | – | 0 | 0 | 0 | 4 | 49 | 0 | 0 |
| setup/blank | 604/829 | 209/629 | 56/115 | 286 | 134 | 14 | 145 | 144 | 0 | 0 |
| setup/newNetwork | 421/868 | 143/677 | 44/118 | 432 | 102 | 10 | 122 | 158 | 1 | 0 |
| setup/missingStart | 114/228 | 240/553 | 81/122 | 166 | 147 | 23 | 17 | 64 | 0 | 0 |
| setup/missingEnd | 88/204 | 219/496 | 59/96 | 158 | 119 | 22 | 13 | 50 | 0 | 0 |
| setup/existing | – | 1108/1728 | – | 0 | 620 | 91 | 6 | 222 | 0 | 0 |
| setup/remark | – | – | – | 0 | 0 | 0 | 4 | 49 | 0 | 0 |
| edits/0 | – | – | – | 0 | 0 | 0 | 4 | 49 | 0 | 0 |
| edits/1 | – | 399/522 | – | 0 | 123 | 28 | 5 | 38 | 0 | 0 |
| edits/2 | 23/89 | 129/297 | – | 66 | 102 | 14 | 3 | 40 | 0 | 0 |
| edits/3 | 107/184 | 245/460 | 47/73 | 83 | 132 | 20 | 27 | 65 | 0 | 0 |
| edits/4 | 87/149 | 402/763 | 45/76 | 84 | 277 | 32 | 20 | 111 | 0 | 0 |
| edits/5 | 124/234 | 253/566 | 21/40 | 132 | 181 | 27 | 38 | 95 | 0 | 0 |
| edits/6 | 145/219 | 172/370 | 59/101 | 96 | 102 | 15 | 32 | 67 | 0 | 0 |
| edits/7 | 147/240 | 96/248 | 10/16 | 94 | 58 | 11 | 35 | 57 | 0 | 0 |
| edits/8 | 169/268 | 50/216 | 23/52 | 119 | 47 | 4 | 44 | 42 | 0 | 0 |
| edits/9 | 180/321 | 68/272 | 9/19 | 156 | 48 | 4 | 45 | 55 | 0 | 0 |
| edits/10 | 190/335 | 80/279 | 16/56 | 164 | 35 | 4 | 45 | 61 | 0 | 0 |
| edits/11 | 55/90 | 25/90 | 10/18 | 48 | 17 | 1 | 9 | 7 | 1 | 0 |
| edit/teacher/passed | 1193/2045 | 1861/3922 | 228/425 | 988 | 1073 | 154 | 282 | 615 | 1 | 0 |
| edit/teacher/failed | 34/84 | 58/161 | 12/26 | 54 | 49 | 6 | 21 | 23 | 0 | 0 |

A connection needs both endpoint labels in order. At least one endpoint is absent in the “No endpoint” column. A reverse is a subset of misses. Missing submissions and failed readings remain in assigned totals. The numerical effect denominators here cover only returned scenes. Assigned effect denominators are in summary.json.

## Same observed requests in both runs

| Group | Paired | Excluded | Clean semantic before | After | Gained | Lost | New unasked | Avoided unasked | New losses | Avoided losses |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| all | 2270 | 37 | 998 | 1014 | 116 | 100 | 166 | 165 | 1 | 0 |
| edit | 1776 | 32 | 608 | 585 | 75 | 98 | 160 | 125 | 1 | 0 |
| noEdit | 494 | 5 | 390 | 429 | 41 | 2 | 6 | 40 | 0 | 0 |
| setup/blank | 229 | 6 | 20 | 22 | 8 | 6 | 26 | 27 | 0 | 0 |
| setup/newNetwork | 225 | 3 | 6 | 7 | 3 | 2 | 26 | 19 | 1 | 0 |
| setup/missingStart | 228 | 4 | 53 | 50 | 6 | 9 | 18 | 20 | 0 | 0 |
| setup/missingEnd | 204 | 2 | 47 | 38 | 11 | 20 | 21 | 16 | 0 | 0 |
| setup/existing | 890 | 17 | 482 | 468 | 47 | 61 | 69 | 43 | 0 | 0 |
| setup/remark | 494 | 5 | 390 | 429 | 41 | 2 | 6 | 40 | 0 | 0 |
| edits/0 | 494 | 5 | 390 | 429 | 41 | 2 | 6 | 40 | 0 | 0 |
| edits/1 | 522 | 11 | 377 | 373 | 28 | 32 | 21 | 13 | 0 | 0 |
| edits/2 | 193 | 3 | 54 | 47 | 7 | 14 | 12 | 8 | 0 | 0 |
| edits/3 | 239 | 8 | 82 | 75 | 15 | 22 | 24 | 22 | 0 | 0 |
| edits/4 | 247 | 1 | 50 | 52 | 16 | 14 | 31 | 35 | 0 | 0 |
| edits/5 | 168 | 0 | 22 | 21 | 6 | 7 | 17 | 10 | 0 | 0 |
| edits/6 | 115 | 2 | 17 | 12 | 2 | 7 | 16 | 10 | 0 | 0 |
| edits/7 | 72 | 2 | 6 | 5 | 1 | 2 | 11 | 6 | 0 | 0 |
| edits/8 | 67 | 2 | 0 | 0 | 0 | 0 | 10 | 5 | 0 | 0 |
| edits/9 | 68 | 1 | 0 | 0 | 0 | 0 | 9 | 9 | 0 | 0 |
| edits/10 | 67 | 2 | 0 | 0 | 0 | 0 | 5 | 4 | 0 | 0 |
| edits/11 | 18 | 0 | 0 | 0 | 0 | 0 | 4 | 3 | 1 | 0 |
| edit/teacher/passed | 1719 | 0 | 598 | 575 | 74 | 97 | 154 | 122 | 1 | 0 |
| edit/teacher/failed | 57 | 32 | 10 | 10 | 1 | 1 | 6 | 3 | 0 | 0 |

## What could flatter these results

Authors wrote from assigned plans. Similar words and topics can occur in other collections. A writer can omit a goal or phrase it differently. A missing answer from a writer, reader or runtime can make an observed-only rate look better. These requests share families. The scores do not estimate generalization to a sealed population.

The table counts effects and board differences, with typed questions and confirmation events separate. A correct diagram can follow a different plan. Partial policy decisions, failed attempts and temporary changes remain in the raw predictions. No counterfactual refusal or teacher execution contributes a correct policy answer.
