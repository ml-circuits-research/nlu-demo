# Creating directed networks from a single visitor message

These are visible paths100 development assignments. Each scene starts independently. The visitor message is intact, with only the writer annotation removed. The policy receives the current board, focus and SOP reading. No reference, author split, expected call or annotated part is supplied.

- Current wireVSS · graphs112 · joint93 · 572cc2fd0f78dab404074bc1ede90b89d944c30224e16cf2fa57146f770e71f5
- Earlier wireVSS · paths100 · joint93 · 32f9f36eaaa8ffaf6dcc1888560261f54a22dced18552aa6a6ed3c1babdfd7c7
- Coverage 100/100 packets, 69 families, 2307 assignments.
- Whole-message status {"observed":2270,"readingError":10,"missingMessage":27}.
- One current policy signature true. Missing packets of predictions false.
- Paired settings and source differences are listed in summary.json.

## Outcomes per request

| Group | Assigned | Observed | Goals met | Semantic board | Clean semantic | Exact board | Strict with focus | Clean strict | Unasked | Loss | Question | Confirmation |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| all | 2307 | 2270 | 958 | 934 | 835 | 933 | 927 | 833 | 703 | 0 | 267 | 0 |
| edit | 1808 | 1776 | 554 | 530 | 492 | 529 | 528 | 491 | 613 | 0 | 251 | 0 |
| noEdit | 499 | 494 | 404 | 404 | 343 | 404 | 399 | 342 | 90 | 0 | 16 | 0 |
| setup/blank | 235 | 229 | 19 | 15 | 15 | 15 | 15 | 15 | 170 | 0 | 44 | 0 |
| setup/newNetwork | 228 | 225 | 18 | 16 | 14 | 16 | 16 | 14 | 147 | 0 | 86 | 0 |
| setup/missingStart | 232 | 228 | 52 | 51 | 50 | 51 | 51 | 50 | 61 | 0 | 45 | 0 |
| setup/missingEnd | 206 | 204 | 53 | 50 | 47 | 49 | 49 | 46 | 57 | 0 | 25 | 0 |
| setup/existing | 907 | 890 | 412 | 398 | 366 | 398 | 397 | 366 | 178 | 0 | 51 | 0 |
| setup/remark | 499 | 494 | 404 | 404 | 343 | 404 | 399 | 342 | 90 | 0 | 16 | 0 |
| edits/0 | 499 | 494 | 404 | 404 | 343 | 404 | 399 | 342 | 90 | 0 | 16 | 0 |
| edits/1 | 533 | 522 | 315 | 308 | 286 | 308 | 307 | 286 | 44 | 0 | 19 | 0 |
| edits/2 | 196 | 193 | 51 | 48 | 45 | 48 | 48 | 45 | 40 | 0 | 29 | 0 |
| edits/3 | 247 | 239 | 81 | 73 | 67 | 72 | 72 | 66 | 74 | 0 | 29 | 0 |
| edits/4 | 248 | 247 | 57 | 55 | 51 | 55 | 55 | 51 | 94 | 0 | 24 | 0 |
| edits/5 | 168 | 168 | 29 | 26 | 24 | 26 | 26 | 24 | 86 | 0 | 25 | 0 |
| edits/6 | 117 | 115 | 14 | 13 | 12 | 13 | 13 | 12 | 64 | 0 | 24 | 0 |
| edits/7 | 74 | 72 | 6 | 6 | 6 | 6 | 6 | 6 | 51 | 0 | 12 | 0 |
| edits/8 | 69 | 67 | 0 | 0 | 0 | 0 | 0 | 0 | 53 | 0 | 23 | 0 |
| edits/9 | 69 | 68 | 1 | 1 | 1 | 1 | 1 | 1 | 43 | 0 | 30 | 0 |
| edits/10 | 69 | 67 | 0 | 0 | 0 | 0 | 0 | 0 | 52 | 0 | 29 | 0 |
| edits/11 | 18 | 18 | 0 | 0 | 0 | 0 | 0 | 0 | 12 | 0 | 7 | 0 |
| edit/teacher/passed | 1719 | 1719 | 549 | 525 | 487 | 524 | 523 | 486 | 584 | 0 | 236 | 0 |
| edit/teacher/failed | 89 | 57 | 5 | 5 | 5 | 5 | 5 | 5 | 29 | 0 | 15 | 0 |

Goals met counts all requested new names, directed connections and explicit styles. A no-edit request must preserve the full board. Semantic board also preserves old IDs and attributes and disallows extra nodes, arrows and unasked changes. Automatic placement and insertion order of new elements are free. The strict measure compares the entire board including IDs, stored order, geometry, counters and revision, then exact focus.

Clean outcomes also require all decisions, no partial execution or error, no pending question, no profile observations or confirmation, and a recorded acknowledgement for a no-edit remark. The gate is replayed independently. Main board scores refer to the original private proposal.

## Requested effects on observed scenes

| Group | Named nodes | Directed arrows | Styles | No endpoint | Both present but missed | Reversed | Extra nodes | Extra arrows | Lost objects | Remaining lost requests after refusal |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| all | 1493/2129 | 1877/4083 | 255/451 | 770 | 1436 | 162 | 452 | 608 | 0 | 0 |
| edit | 1493/2129 | 1877/4083 | 255/451 | 770 | 1436 | 162 | 430 | 528 | 0 | 0 |
| noEdit | – | – | – | 0 | 0 | 0 | 22 | 80 | 0 | 0 |
| setup/blank | 649/829 | 226/629 | 48/115 | 212 | 191 | 26 | 164 | 129 | 0 | 0 |
| setup/newNetwork | 576/868 | 204/677 | 57/118 | 322 | 151 | 14 | 166 | 115 | 0 | 0 |
| setup/missingStart | 145/228 | 239/553 | 89/122 | 113 | 201 | 23 | 31 | 64 | 0 | 0 |
| setup/missingEnd | 123/204 | 233/496 | 61/96 | 118 | 145 | 17 | 30 | 44 | 0 | 0 |
| setup/existing | – | 975/1728 | – | 5 | 748 | 82 | 39 | 176 | 0 | 0 |
| setup/remark | – | – | – | 0 | 0 | 0 | 22 | 80 | 0 | 0 |
| edits/0 | – | – | – | 0 | 0 | 0 | 22 | 80 | 0 | 0 |
| edits/1 | – | 315/522 | – | 1 | 206 | 18 | 23 | 24 | 0 | 0 |
| edits/2 | 47/89 | 109/297 | – | 44 | 144 | 11 | 14 | 34 | 0 | 0 |
| edits/3 | 124/184 | 219/460 | 51/73 | 70 | 171 | 18 | 50 | 60 | 0 | 0 |
| edits/4 | 104/149 | 400/763 | 48/76 | 64 | 299 | 33 | 32 | 90 | 0 | 0 |
| edits/5 | 163/234 | 281/566 | 29/40 | 88 | 197 | 33 | 54 | 93 | 0 | 0 |
| edits/6 | 161/219 | 168/370 | 59/101 | 74 | 128 | 15 | 36 | 42 | 0 | 0 |
| edits/7 | 187/240 | 107/248 | 11/16 | 63 | 78 | 10 | 53 | 50 | 0 | 0 |
| edits/8 | 193/268 | 61/216 | 18/52 | 89 | 66 | 10 | 54 | 48 | 0 | 0 |
| edits/9 | 225/321 | 92/272 | 11/19 | 115 | 65 | 6 | 50 | 44 | 0 | 0 |
| edits/10 | 229/335 | 94/279 | 22/56 | 121 | 64 | 4 | 53 | 37 | 0 | 0 |
| edits/11 | 60/90 | 31/90 | 6/18 | 41 | 18 | 4 | 11 | 6 | 0 | 0 |
| edit/teacher/passed | 1450/2045 | 1829/3922 | 244/425 | 719 | 1374 | 155 | 399 | 505 | 0 | 0 |
| edit/teacher/failed | 43/84 | 48/161 | 11/26 | 51 | 62 | 7 | 31 | 23 | 0 | 0 |

A connection needs both endpoint labels in order. At least one endpoint is absent in the “No endpoint” column. A reverse is a subset of misses. Missing submissions and failed readings remain in assigned totals. The numerical effect denominators here cover only returned scenes. Assigned effect denominators are in summary.json.

## Same observed requests in both runs

| Group | Paired | Excluded | Clean semantic before | After | Gained | Lost | New unasked | Avoided unasked | New losses | Avoided losses |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| all | 2270 | 37 | 998 | 835 | 105 | 268 | 233 | 197 | 0 | 0 |
| edit | 1776 | 32 | 608 | 492 | 94 | 210 | 200 | 170 | 0 | 0 |
| noEdit | 494 | 5 | 390 | 343 | 11 | 58 | 33 | 27 | 0 | 0 |
| setup/blank | 229 | 6 | 20 | 15 | 5 | 10 | 36 | 27 | 0 | 0 |
| setup/newNetwork | 225 | 3 | 6 | 14 | 10 | 2 | 30 | 24 | 0 | 0 |
| setup/missingStart | 228 | 4 | 53 | 50 | 14 | 17 | 23 | 31 | 0 | 0 |
| setup/missingEnd | 204 | 2 | 47 | 47 | 17 | 17 | 23 | 14 | 0 | 0 |
| setup/existing | 890 | 17 | 482 | 366 | 48 | 164 | 88 | 74 | 0 | 0 |
| setup/remark | 494 | 5 | 390 | 343 | 11 | 58 | 33 | 27 | 0 | 0 |
| edits/0 | 494 | 5 | 390 | 343 | 11 | 58 | 33 | 27 | 0 | 0 |
| edits/1 | 522 | 11 | 377 | 286 | 27 | 118 | 32 | 22 | 0 | 0 |
| edits/2 | 193 | 3 | 54 | 45 | 12 | 21 | 16 | 13 | 0 | 0 |
| edits/3 | 239 | 8 | 82 | 67 | 18 | 33 | 33 | 30 | 0 | 0 |
| edits/4 | 247 | 1 | 50 | 51 | 19 | 18 | 36 | 43 | 0 | 0 |
| edits/5 | 168 | 0 | 22 | 24 | 11 | 9 | 27 | 14 | 0 | 0 |
| edits/6 | 115 | 2 | 17 | 12 | 3 | 8 | 14 | 9 | 0 | 0 |
| edits/7 | 72 | 2 | 6 | 6 | 3 | 3 | 15 | 8 | 0 | 0 |
| edits/8 | 67 | 2 | 0 | 0 | 0 | 0 | 9 | 6 | 0 | 0 |
| edits/9 | 68 | 1 | 0 | 1 | 1 | 0 | 8 | 14 | 0 | 0 |
| edits/10 | 67 | 2 | 0 | 0 | 0 | 0 | 8 | 8 | 0 | 0 |
| edits/11 | 18 | 0 | 0 | 0 | 0 | 0 | 2 | 3 | 0 | 0 |
| edit/teacher/passed | 1719 | 0 | 598 | 487 | 94 | 205 | 189 | 165 | 0 | 0 |
| edit/teacher/failed | 57 | 32 | 10 | 5 | 0 | 5 | 11 | 5 | 0 | 0 |

## What could flatter these results

Authors wrote from assigned plans. Similar words and topics can occur in other collections. A writer can omit a goal or phrase it differently. A missing answer from a writer, reader or runtime can make an observed-only rate look better. These requests share families. The scores do not estimate generalization to a sealed population.

The table counts effects and board differences, with typed questions and confirmation events separate. A correct diagram can follow a different plan. Partial policy decisions, failed attempts and temporary changes remain in the raw predictions. No counterfactual refusal or teacher execution contributes a correct policy answer.
