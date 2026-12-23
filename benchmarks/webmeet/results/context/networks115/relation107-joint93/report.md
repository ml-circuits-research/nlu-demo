# Creating directed networks from a single visitor message

These are visible paths100 development assignments. Each scene starts independently. The visitor message is intact, with only the writer annotation removed. The policy receives the current board, focus and SOP reading. No reference, author split, expected call or annotated part is supplied.

- Current wireVSS · relation107 · joint93 · 1185bf797cdd0f56672673c4f0c6792bd6e8ef6335d50f056d5214a604ab6fb0
- Earlier wireVSS · paths100 · joint93 · 32f9f36eaaa8ffaf6dcc1888560261f54a22dced18552aa6a6ed3c1babdfd7c7
- Coverage 100/100 packets, 69 families, 2307 assignments.
- Whole-message status {"observed":2270,"readingError":10,"missingMessage":27}.
- One current policy signature true. Missing packets of predictions false.
- Paired settings and source differences are listed in summary.json.

## Outcomes per request

| Group | Assigned | Observed | Goals met | Semantic board | Clean semantic | Exact board | Strict with focus | Clean strict | Unasked | Loss | Question | Confirmation |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| all | 2307 | 2270 | 1056 | 1022 | 966 | 1017 | 1017 | 961 | 698 | 0 | 477 | 0 |
| edit | 1808 | 1776 | 601 | 567 | 524 | 562 | 562 | 519 | 659 | 0 | 459 | 0 |
| noEdit | 499 | 494 | 455 | 455 | 442 | 455 | 455 | 442 | 39 | 0 | 18 | 0 |
| setup/blank | 235 | 229 | 16 | 13 | 10 | 12 | 12 | 9 | 157 | 0 | 110 | 0 |
| setup/newNetwork | 228 | 225 | 4 | 1 | 1 | 1 | 1 | 1 | 129 | 0 | 142 | 0 |
| setup/missingStart | 232 | 228 | 42 | 36 | 35 | 36 | 36 | 35 | 97 | 0 | 71 | 0 |
| setup/missingEnd | 206 | 204 | 65 | 58 | 49 | 57 | 57 | 48 | 56 | 0 | 67 | 0 |
| setup/existing | 907 | 890 | 474 | 459 | 429 | 456 | 456 | 426 | 220 | 0 | 69 | 0 |
| setup/remark | 499 | 494 | 455 | 455 | 442 | 455 | 455 | 442 | 39 | 0 | 18 | 0 |
| edits/0 | 499 | 494 | 455 | 455 | 442 | 455 | 455 | 442 | 39 | 0 | 18 | 0 |
| edits/1 | 533 | 522 | 358 | 351 | 331 | 351 | 351 | 331 | 54 | 0 | 35 | 0 |
| edits/2 | 196 | 193 | 57 | 53 | 46 | 53 | 53 | 46 | 55 | 0 | 60 | 0 |
| edits/3 | 247 | 239 | 75 | 67 | 59 | 64 | 64 | 56 | 88 | 0 | 55 | 0 |
| edits/4 | 248 | 247 | 56 | 51 | 47 | 49 | 49 | 45 | 120 | 0 | 43 | 0 |
| edits/5 | 168 | 168 | 29 | 24 | 23 | 24 | 24 | 23 | 76 | 0 | 61 | 0 |
| edits/6 | 117 | 115 | 20 | 17 | 14 | 17 | 17 | 14 | 67 | 0 | 31 | 0 |
| edits/7 | 74 | 72 | 4 | 4 | 4 | 4 | 4 | 4 | 40 | 0 | 36 | 0 |
| edits/8 | 69 | 67 | 1 | 0 | 0 | 0 | 0 | 0 | 50 | 0 | 37 | 0 |
| edits/9 | 69 | 68 | 0 | 0 | 0 | 0 | 0 | 0 | 45 | 0 | 44 | 0 |
| edits/10 | 69 | 67 | 1 | 0 | 0 | 0 | 0 | 0 | 50 | 0 | 45 | 0 |
| edits/11 | 18 | 18 | 0 | 0 | 0 | 0 | 0 | 0 | 14 | 0 | 12 | 0 |
| edit/teacher/passed | 1719 | 1719 | 595 | 561 | 518 | 556 | 556 | 513 | 628 | 0 | 438 | 0 |
| edit/teacher/failed | 89 | 57 | 6 | 6 | 6 | 6 | 6 | 6 | 31 | 0 | 21 | 0 |

Goals met counts all requested new names, directed connections and explicit styles. A no-edit request must preserve the full board. Semantic board also preserves old IDs and attributes and disallows extra nodes, arrows and unasked changes. Automatic placement and insertion order of new elements are free. The strict measure compares the entire board including IDs, stored order, geometry, counters and revision, then exact focus.

Clean outcomes also require all decisions, no partial execution or error, no pending question, no profile observations or confirmation, and a recorded acknowledgement for a no-edit remark. The gate is replayed independently. Main board scores refer to the original private proposal.

## Requested effects on observed scenes

| Group | Named nodes | Directed arrows | Styles | No endpoint | Both present but missed | Reversed | Extra nodes | Extra arrows | Lost objects | Remaining lost requests after refusal |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| all | 1126/2129 | 1896/4083 | 249/451 | 1074 | 1113 | 232 | 429 | 720 | 0 | 0 |
| edit | 1126/2129 | 1896/4083 | 249/451 | 1074 | 1113 | 232 | 421 | 689 | 0 | 0 |
| noEdit | – | – | – | 0 | 0 | 0 | 8 | 31 | 0 | 0 |
| setup/blank | 484/829 | 163/629 | 49/115 | 368 | 98 | 8 | 186 | 161 | 0 | 0 |
| setup/newNetwork | 396/868 | 127/677 | 46/118 | 454 | 96 | 11 | 148 | 133 | 0 | 0 |
| setup/missingStart | 134/228 | 249/553 | 90/122 | 130 | 174 | 60 | 26 | 106 | 0 | 0 |
| setup/missingEnd | 112/204 | 264/496 | 64/96 | 122 | 110 | 18 | 21 | 51 | 0 | 0 |
| setup/existing | – | 1093/1728 | – | 0 | 635 | 135 | 40 | 238 | 0 | 0 |
| setup/remark | – | – | – | 0 | 0 | 0 | 8 | 31 | 0 | 0 |
| edits/0 | – | – | – | 0 | 0 | 0 | 8 | 31 | 0 | 0 |
| edits/1 | – | 358/522 | – | 0 | 164 | 30 | 23 | 40 | 0 | 0 |
| edits/2 | 27/89 | 132/297 | – | 62 | 103 | 22 | 19 | 51 | 0 | 0 |
| edits/3 | 109/184 | 249/460 | 54/73 | 69 | 142 | 43 | 32 | 77 | 0 | 0 |
| edits/4 | 89/149 | 418/763 | 47/76 | 74 | 271 | 62 | 28 | 133 | 0 | 0 |
| edits/5 | 104/234 | 262/566 | 25/40 | 127 | 177 | 37 | 37 | 98 | 0 | 0 |
| edits/6 | 147/219 | 200/370 | 60/101 | 93 | 77 | 22 | 37 | 73 | 0 | 0 |
| edits/7 | 130/240 | 86/248 | 11/16 | 109 | 53 | 5 | 52 | 60 | 0 | 0 |
| edits/8 | 148/268 | 46/216 | 21/52 | 132 | 38 | 2 | 58 | 49 | 0 | 0 |
| edits/9 | 160/321 | 60/272 | 9/19 | 174 | 38 | 4 | 54 | 44 | 0 | 0 |
| edits/10 | 164/335 | 63/279 | 17/56 | 181 | 35 | 5 | 65 | 56 | 0 | 0 |
| edits/11 | 48/90 | 22/90 | 5/18 | 53 | 15 | 0 | 16 | 8 | 0 | 0 |
| edit/teacher/passed | 1096/2045 | 1846/3922 | 239/425 | 1015 | 1061 | 226 | 398 | 654 | 0 | 0 |
| edit/teacher/failed | 30/84 | 50/161 | 10/26 | 59 | 52 | 6 | 23 | 35 | 0 | 0 |

A connection needs both endpoint labels in order. At least one endpoint is absent in the “No endpoint” column. A reverse is a subset of misses. Missing submissions and failed readings remain in assigned totals. The numerical effect denominators here cover only returned scenes. Assigned effect denominators are in summary.json.

## Same observed requests in both runs

| Group | Paired | Excluded | Clean semantic before | After | Gained | Lost | New unasked | Avoided unasked | New losses | Avoided losses |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| all | 2270 | 37 | 998 | 966 | 156 | 188 | 268 | 237 | 0 | 0 |
| edit | 1776 | 32 | 608 | 524 | 102 | 186 | 261 | 185 | 0 | 0 |
| noEdit | 494 | 5 | 390 | 442 | 54 | 2 | 7 | 52 | 0 | 0 |
| setup/blank | 229 | 6 | 20 | 10 | 4 | 14 | 35 | 39 | 0 | 0 |
| setup/newNetwork | 225 | 3 | 6 | 1 | 0 | 5 | 16 | 28 | 0 | 0 |
| setup/missingStart | 228 | 4 | 53 | 35 | 9 | 27 | 55 | 27 | 0 | 0 |
| setup/missingEnd | 204 | 2 | 47 | 49 | 17 | 15 | 31 | 23 | 0 | 0 |
| setup/existing | 890 | 17 | 482 | 429 | 72 | 125 | 124 | 68 | 0 | 0 |
| setup/remark | 494 | 5 | 390 | 442 | 54 | 2 | 7 | 52 | 0 | 0 |
| edits/0 | 494 | 5 | 390 | 442 | 54 | 2 | 7 | 52 | 0 | 0 |
| edits/1 | 522 | 11 | 377 | 331 | 35 | 81 | 38 | 18 | 0 | 0 |
| edits/2 | 193 | 3 | 54 | 46 | 15 | 23 | 35 | 17 | 0 | 0 |
| edits/3 | 239 | 8 | 82 | 59 | 16 | 39 | 42 | 25 | 0 | 0 |
| edits/4 | 247 | 1 | 50 | 47 | 20 | 23 | 61 | 42 | 0 | 0 |
| edits/5 | 168 | 0 | 22 | 23 | 10 | 9 | 28 | 25 | 0 | 0 |
| edits/6 | 115 | 2 | 17 | 14 | 4 | 7 | 25 | 17 | 0 | 0 |
| edits/7 | 72 | 2 | 6 | 4 | 2 | 4 | 10 | 14 | 0 | 0 |
| edits/8 | 67 | 2 | 0 | 0 | 0 | 0 | 7 | 7 | 0 | 0 |
| edits/9 | 68 | 1 | 0 | 0 | 0 | 0 | 6 | 10 | 0 | 0 |
| edits/10 | 67 | 2 | 0 | 0 | 0 | 0 | 6 | 8 | 0 | 0 |
| edits/11 | 18 | 0 | 0 | 0 | 0 | 0 | 3 | 2 | 0 | 0 |
| edit/teacher/passed | 1719 | 0 | 598 | 518 | 101 | 181 | 250 | 182 | 0 | 0 |
| edit/teacher/failed | 57 | 32 | 10 | 6 | 1 | 5 | 11 | 3 | 0 | 0 |

## What could flatter these results

Authors wrote from assigned plans. Similar words and topics can occur in other collections. A writer can omit a goal or phrase it differently. A missing answer from a writer, reader or runtime can make an observed-only rate look better. These requests share families. The scores do not estimate generalization to a sealed population.

The table counts effects and board differences, with typed questions and confirmation events separate. A correct diagram can follow a different plan. Partial policy decisions, failed attempts and temporary changes remain in the raw predictions. No counterfactual refusal or teacher execution contributes a correct policy answer.
