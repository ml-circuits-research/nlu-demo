# Creating directed networks from a single visitor message

These are visible paths100 development assignments. Each scene starts independently. The visitor message is intact, with only the writer annotation removed. The policy receives the current board, focus and SOP reading. No reference, author split, expected call or annotated part is supplied.

- Current wireVSS · repair112 · joint93 · 850429283a01207bc0bfbac30364a723a9b910ab122e565f413335e5e8368a1b
- Earlier wireVSS · paths100 · joint93 · 32f9f36eaaa8ffaf6dcc1888560261f54a22dced18552aa6a6ed3c1babdfd7c7
- Coverage 100/100 packets, 69 families, 2307 assignments.
- Whole-message status {"observed":2270,"readingError":10,"missingMessage":27}.
- One current policy signature true. Missing packets of predictions false.
- Paired settings and source differences are listed in summary.json.

## Outcomes per request

| Group | Assigned | Observed | Goals met | Semantic board | Clean semantic | Exact board | Strict with focus | Clean strict | Unasked | Loss | Question | Confirmation |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| all | 2307 | 2270 | 687 | 679 | 577 | 678 | 587 | 519 | 667 | 23 | 546 | 23 |
| edit | 1808 | 1776 | 283 | 275 | 249 | 274 | 274 | 248 | 577 | 22 | 521 | 22 |
| noEdit | 499 | 494 | 404 | 404 | 328 | 404 | 313 | 271 | 90 | 1 | 25 | 1 |
| setup/blank | 235 | 229 | 8 | 7 | 7 | 6 | 6 | 6 | 111 | 0 | 107 | 0 |
| setup/newNetwork | 228 | 225 | 0 | 0 | 0 | 0 | 0 | 0 | 86 | 9 | 170 | 9 |
| setup/missingStart | 232 | 228 | 2 | 1 | 1 | 1 | 1 | 1 | 93 | 4 | 94 | 4 |
| setup/missingEnd | 206 | 204 | 1 | 1 | 1 | 1 | 1 | 1 | 79 | 1 | 83 | 1 |
| setup/existing | 907 | 890 | 272 | 266 | 240 | 266 | 266 | 240 | 208 | 8 | 67 | 8 |
| setup/remark | 499 | 494 | 404 | 404 | 328 | 404 | 313 | 271 | 90 | 1 | 25 | 1 |
| edits/0 | 499 | 494 | 404 | 404 | 328 | 404 | 313 | 271 | 90 | 1 | 25 | 1 |
| edits/1 | 533 | 522 | 232 | 227 | 209 | 227 | 227 | 209 | 71 | 3 | 38 | 3 |
| edits/2 | 196 | 193 | 22 | 22 | 18 | 22 | 22 | 18 | 35 | 1 | 36 | 1 |
| edits/3 | 247 | 239 | 15 | 13 | 10 | 13 | 13 | 10 | 93 | 0 | 70 | 0 |
| edits/4 | 248 | 247 | 9 | 8 | 7 | 7 | 7 | 6 | 109 | 5 | 51 | 5 |
| edits/5 | 168 | 168 | 4 | 4 | 4 | 4 | 4 | 4 | 67 | 2 | 63 | 2 |
| edits/6 | 117 | 115 | 1 | 1 | 1 | 1 | 1 | 1 | 57 | 2 | 53 | 2 |
| edits/7 | 74 | 72 | 0 | 0 | 0 | 0 | 0 | 0 | 35 | 2 | 38 | 2 |
| edits/8 | 69 | 67 | 0 | 0 | 0 | 0 | 0 | 0 | 36 | 2 | 45 | 2 |
| edits/9 | 69 | 68 | 0 | 0 | 0 | 0 | 0 | 0 | 21 | 2 | 57 | 2 |
| edits/10 | 69 | 67 | 0 | 0 | 0 | 0 | 0 | 0 | 40 | 1 | 53 | 1 |
| edits/11 | 18 | 18 | 0 | 0 | 0 | 0 | 0 | 0 | 13 | 2 | 17 | 2 |
| edit/teacher/passed | 1719 | 1719 | 278 | 270 | 244 | 269 | 269 | 243 | 554 | 20 | 501 | 20 |
| edit/teacher/failed | 89 | 57 | 5 | 5 | 5 | 5 | 5 | 5 | 23 | 2 | 20 | 2 |

Goals met counts all requested new names, directed connections and explicit styles. A no-edit request must preserve the full board. Semantic board also preserves old IDs and attributes and disallows extra nodes, arrows and unasked changes. Automatic placement and insertion order of new elements are free. The strict measure compares the entire board including IDs, stored order, geometry, counters and revision, then exact focus.

Clean outcomes also require all decisions, no partial execution or error, no pending question, no profile observations or confirmation, and a recorded acknowledgement for a no-edit remark. The gate is replayed independently. Main board scores refer to the original private proposal.

## Requested effects on observed scenes

| Group | Named nodes | Directed arrows | Styles | No endpoint | Both present but missed | Reversed | Extra nodes | Extra arrows | Lost objects | Remaining lost requests after refusal |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| all | 331/2129 | 981/4083 | 37/451 | 1953 | 1149 | 79 | 76 | 323 | 32 | 0 |
| edit | 331/2129 | 981/4083 | 37/451 | 1953 | 1149 | 79 | 76 | 265 | 31 | 0 |
| noEdit | – | – | – | 0 | 0 | 0 | 0 | 58 | 1 | 0 |
| setup/blank | 287/829 | 53/629 | 32/115 | 556 | 20 | 9 | 61 | 82 | 0 | 0 |
| setup/newNetwork | 20/868 | 3/677 | 1/118 | 673 | 1 | 0 | 2 | 25 | 12 | 0 |
| setup/missingStart | 14/228 | 103/553 | 3/122 | 324 | 126 | 9 | 5 | 20 | 4 | 0 |
| setup/missingEnd | 10/204 | 94/496 | 1/96 | 285 | 117 | 5 | 6 | 15 | 3 | 0 |
| setup/existing | – | 728/1728 | – | 115 | 885 | 56 | 2 | 123 | 12 | 0 |
| setup/remark | – | – | – | 0 | 0 | 0 | 0 | 58 | 1 | 0 |
| edits/0 | – | – | – | 0 | 0 | 0 | 0 | 58 | 1 | 0 |
| edits/1 | – | 232/522 | – | 24 | 266 | 22 | 1 | 26 | 3 | 0 |
| edits/2 | 4/89 | 88/297 | – | 97 | 112 | 7 | 3 | 16 | 3 | 0 |
| edits/3 | 27/184 | 132/460 | 0/73 | 173 | 155 | 8 | 11 | 31 | 0 | 0 |
| edits/4 | 26/149 | 254/763 | 8/76 | 192 | 317 | 18 | 10 | 60 | 7 | 0 |
| edits/5 | 35/234 | 140/566 | 0/40 | 247 | 179 | 12 | 5 | 34 | 4 | 0 |
| edits/6 | 47/219 | 84/370 | 12/101 | 207 | 79 | 5 | 8 | 17 | 2 | 0 |
| edits/7 | 41/240 | 29/248 | 1/16 | 190 | 29 | 3 | 9 | 19 | 3 | 0 |
| edits/8 | 57/268 | 8/216 | 7/52 | 205 | 3 | 2 | 13 | 25 | 3 | 0 |
| edits/9 | 40/321 | 6/272 | 1/19 | 261 | 5 | 1 | 7 | 14 | 2 | 0 |
| edits/10 | 47/335 | 7/279 | 7/56 | 268 | 4 | 1 | 7 | 19 | 1 | 0 |
| edits/11 | 7/90 | 1/90 | 1/18 | 89 | 0 | 0 | 2 | 4 | 3 | 0 |
| edit/teacher/passed | 324/2045 | 960/3922 | 37/425 | 1864 | 1098 | 78 | 71 | 259 | 29 | 0 |
| edit/teacher/failed | 7/84 | 21/161 | 0/26 | 89 | 51 | 1 | 5 | 6 | 2 | 0 |

A connection needs both endpoint labels in order. At least one endpoint is absent in the “No endpoint” column. A reverse is a subset of misses. Missing submissions and failed readings remain in assigned totals. The numerical effect denominators here cover only returned scenes. Assigned effect denominators are in summary.json.

## Same observed requests in both runs

| Group | Paired | Excluded | Clean semantic before | After | Gained | Lost | New unasked | Avoided unasked | New losses | Avoided losses |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| all | 2270 | 37 | 998 | 577 | 73 | 494 | 337 | 337 | 23 | 0 |
| edit | 1776 | 32 | 608 | 249 | 35 | 394 | 281 | 287 | 22 | 0 |
| noEdit | 494 | 5 | 390 | 328 | 38 | 100 | 56 | 50 | 1 | 0 |
| setup/blank | 229 | 6 | 20 | 7 | 4 | 17 | 21 | 71 | 0 | 0 |
| setup/newNetwork | 225 | 3 | 6 | 0 | 0 | 6 | 31 | 86 | 9 | 0 |
| setup/missingStart | 228 | 4 | 53 | 1 | 0 | 52 | 55 | 31 | 4 | 0 |
| setup/missingEnd | 204 | 2 | 47 | 1 | 0 | 46 | 54 | 23 | 1 | 0 |
| setup/existing | 890 | 17 | 482 | 240 | 31 | 273 | 120 | 76 | 8 | 0 |
| setup/remark | 494 | 5 | 390 | 328 | 38 | 100 | 56 | 50 | 1 | 0 |
| edits/0 | 494 | 5 | 390 | 328 | 38 | 100 | 56 | 50 | 1 | 0 |
| edits/1 | 522 | 11 | 377 | 209 | 21 | 189 | 58 | 21 | 3 | 0 |
| edits/2 | 193 | 3 | 54 | 18 | 6 | 42 | 23 | 25 | 1 | 0 |
| edits/3 | 239 | 8 | 82 | 10 | 3 | 75 | 51 | 29 | 0 | 0 |
| edits/4 | 247 | 1 | 50 | 7 | 5 | 48 | 54 | 46 | 5 | 0 |
| edits/5 | 168 | 0 | 22 | 4 | 0 | 18 | 33 | 39 | 2 | 0 |
| edits/6 | 115 | 2 | 17 | 1 | 0 | 16 | 27 | 29 | 2 | 0 |
| edits/7 | 72 | 2 | 6 | 0 | 0 | 6 | 13 | 22 | 2 | 0 |
| edits/8 | 67 | 2 | 0 | 0 | 0 | 0 | 7 | 21 | 2 | 0 |
| edits/9 | 68 | 1 | 0 | 0 | 0 | 0 | 3 | 31 | 2 | 0 |
| edits/10 | 67 | 2 | 0 | 0 | 0 | 0 | 8 | 20 | 1 | 0 |
| edits/11 | 18 | 0 | 0 | 0 | 0 | 0 | 4 | 4 | 2 | 0 |
| edit/teacher/passed | 1719 | 0 | 598 | 244 | 34 | 388 | 270 | 276 | 20 | 0 |
| edit/teacher/failed | 57 | 32 | 10 | 5 | 1 | 6 | 11 | 11 | 2 | 0 |

## What could flatter these results

Authors wrote from assigned plans. Similar words and topics can occur in other collections. A writer can omit a goal or phrase it differently. A missing answer from a writer, reader or runtime can make an observed-only rate look better. These requests share families. The scores do not estimate generalization to a sealed population.

The table counts effects and board differences, with typed questions and confirmation events separate. A correct diagram can follow a different plan. Partial policy decisions, failed attempts and temporary changes remain in the raw predictions. No counterfactual refusal or teacher execution contributes a correct policy answer.
