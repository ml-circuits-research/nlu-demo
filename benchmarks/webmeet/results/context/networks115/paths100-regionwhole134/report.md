# Creating directed networks from a single visitor message

These are visible paths100 development assignments. Each scene starts independently. The visitor message is intact, with only the writer annotation removed. The policy receives the current board, focus and SOP reading. No reference, author split, expected call or annotated part is supplied.

- Current wireVSS · paths100 · regionwhole134 · 32f9f36eaaa8ffaf6dcc1888560261f54a22dced18552aa6a6ed3c1babdfd7c7
- Earlier wireVSS · paths100 · joint93 · 32f9f36eaaa8ffaf6dcc1888560261f54a22dced18552aa6a6ed3c1babdfd7c7
- Coverage 100/100 packets, 69 families, 2307 assignments.
- Whole-message status {"observed":2270,"readingError":10,"missingMessage":27}.
- One current policy signature true. Missing packets of predictions false.
- Paired settings and source differences are listed in summary.json.

## Outcomes per request

| Group | Assigned | Observed | Goals met | Semantic board | Clean semantic | Exact board | Strict with focus | Clean strict | Unasked | Loss | Question | Confirmation |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| all | 2307 | 2270 | 991 | 985 | 963 | 980 | 974 | 956 | 775 | 0 | 98 | 0 |
| edit | 1808 | 1776 | 573 | 567 | 554 | 562 | 562 | 549 | 699 | 0 | 96 | 0 |
| noEdit | 499 | 494 | 418 | 418 | 409 | 418 | 412 | 407 | 76 | 0 | 2 | 0 |
| setup/blank | 235 | 229 | 18 | 17 | 17 | 16 | 16 | 16 | 178 | 0 | 2 | 0 |
| setup/newNetwork | 228 | 225 | 6 | 5 | 5 | 4 | 4 | 4 | 156 | 0 | 31 | 0 |
| setup/missingStart | 232 | 228 | 37 | 36 | 35 | 36 | 36 | 35 | 91 | 0 | 29 | 0 |
| setup/missingEnd | 206 | 204 | 36 | 34 | 29 | 34 | 34 | 29 | 60 | 0 | 24 | 0 |
| setup/existing | 907 | 890 | 476 | 475 | 468 | 472 | 472 | 465 | 214 | 0 | 10 | 0 |
| setup/remark | 499 | 494 | 418 | 418 | 409 | 418 | 412 | 407 | 76 | 0 | 2 | 0 |
| edits/0 | 499 | 494 | 418 | 418 | 409 | 418 | 412 | 407 | 76 | 0 | 2 | 0 |
| edits/1 | 533 | 522 | 404 | 404 | 399 | 404 | 404 | 399 | 32 | 0 | 4 | 0 |
| edits/2 | 196 | 193 | 54 | 52 | 51 | 52 | 52 | 51 | 39 | 0 | 26 | 0 |
| edits/3 | 247 | 239 | 89 | 87 | 82 | 86 | 86 | 81 | 72 | 0 | 13 | 0 |
| edits/4 | 248 | 247 | 19 | 18 | 16 | 15 | 15 | 13 | 149 | 0 | 20 | 0 |
| edits/5 | 168 | 168 | 3 | 3 | 3 | 3 | 3 | 3 | 98 | 0 | 14 | 0 |
| edits/6 | 117 | 115 | 2 | 2 | 2 | 1 | 1 | 1 | 75 | 0 | 5 | 0 |
| edits/7 | 74 | 72 | 1 | 1 | 1 | 1 | 1 | 1 | 55 | 0 | 3 | 0 |
| edits/8 | 69 | 67 | 1 | 0 | 0 | 0 | 0 | 0 | 53 | 0 | 3 | 0 |
| edits/9 | 69 | 68 | 0 | 0 | 0 | 0 | 0 | 0 | 56 | 0 | 6 | 0 |
| edits/10 | 69 | 67 | 0 | 0 | 0 | 0 | 0 | 0 | 55 | 0 | 1 | 0 |
| edits/11 | 18 | 18 | 0 | 0 | 0 | 0 | 0 | 0 | 15 | 0 | 1 | 0 |
| edit/teacher/passed | 1719 | 1719 | 562 | 556 | 543 | 551 | 551 | 538 | 670 | 0 | 93 | 0 |
| edit/teacher/failed | 89 | 57 | 11 | 11 | 11 | 11 | 11 | 11 | 29 | 0 | 3 | 0 |

Goals met counts all requested new names, directed connections and explicit styles. A no-edit request must preserve the full board. Semantic board also preserves old IDs and attributes and disallows extra nodes, arrows and unasked changes. Automatic placement and insertion order of new elements are free. The strict measure compares the entire board including IDs, stored order, geometry, counters and revision, then exact focus.

Clean outcomes also require all decisions, no partial execution or error, no pending question, no profile observations or confirmation, and a recorded acknowledgement for a no-edit remark. The gate is replayed independently. Main board scores refer to the original private proposal.

## Requested effects on observed scenes

| Group | Named nodes | Directed arrows | Styles | No endpoint | Both present but missed | Reversed | Extra nodes | Extra arrows | Lost objects | Remaining lost requests after refusal |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| all | 1358/2129 | 1316/4083 | 212/451 | 927 | 1840 | 181 | 440 | 1182 | 0 | 0 |
| edit | 1358/2129 | 1316/4083 | 212/451 | 927 | 1840 | 181 | 439 | 1109 | 0 | 0 |
| noEdit | – | – | – | 0 | 0 | 0 | 1 | 73 | 0 | 0 |
| setup/blank | 622/829 | 126/629 | 38/115 | 247 | 256 | 17 | 218 | 303 | 0 | 0 |
| setup/newNetwork | 519/868 | 79/677 | 32/118 | 373 | 225 | 20 | 177 | 305 | 0 | 0 |
| setup/missingStart | 118/228 | 122/553 | 80/122 | 158 | 273 | 28 | 21 | 117 | 0 | 0 |
| setup/missingEnd | 99/204 | 114/496 | 62/96 | 148 | 234 | 17 | 13 | 77 | 0 | 0 |
| setup/existing | – | 875/1728 | – | 1 | 852 | 99 | 10 | 307 | 0 | 0 |
| setup/remark | – | – | – | 0 | 0 | 0 | 1 | 73 | 0 | 0 |
| edits/0 | – | – | – | 0 | 0 | 0 | 1 | 73 | 0 | 0 |
| edits/1 | – | 404/522 | – | 0 | 118 | 27 | 4 | 29 | 0 | 0 |
| edits/2 | 27/89 | 129/297 | – | 63 | 105 | 15 | 5 | 38 | 0 | 0 |
| edits/3 | 122/184 | 213/460 | 52/73 | 66 | 181 | 19 | 28 | 64 | 0 | 0 |
| edits/4 | 88/149 | 229/763 | 46/76 | 82 | 452 | 46 | 30 | 197 | 0 | 0 |
| edits/5 | 125/234 | 106/566 | 24/40 | 137 | 323 | 23 | 51 | 164 | 0 | 0 |
| edits/6 | 161/219 | 71/370 | 50/101 | 80 | 219 | 17 | 51 | 114 | 0 | 0 |
| edits/7 | 168/240 | 48/248 | 10/16 | 77 | 123 | 8 | 59 | 122 | 0 | 0 |
| edits/8 | 178/268 | 37/216 | 16/52 | 104 | 75 | 6 | 58 | 98 | 0 | 0 |
| edits/9 | 196/321 | 39/272 | 4/19 | 141 | 92 | 8 | 64 | 126 | 0 | 0 |
| edits/10 | 226/335 | 27/279 | 8/56 | 143 | 109 | 9 | 75 | 117 | 0 | 0 |
| edits/11 | 67/90 | 13/90 | 2/18 | 34 | 43 | 3 | 14 | 40 | 0 | 0 |
| edit/teacher/passed | 1324/2045 | 1280/3922 | 205/425 | 871 | 1771 | 173 | 419 | 1071 | 0 | 0 |
| edit/teacher/failed | 34/84 | 36/161 | 7/26 | 56 | 69 | 8 | 20 | 38 | 0 | 0 |

A connection needs both endpoint labels in order. At least one endpoint is absent in the “No endpoint” column. A reverse is a subset of misses. Missing submissions and failed readings remain in assigned totals. The numerical effect denominators here cover only returned scenes. Assigned effect denominators are in summary.json.

## Same observed requests in both runs

| Group | Paired | Excluded | Clean semantic before | After | Gained | Lost | New unasked | Avoided unasked | New losses | Avoided losses |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| all | 2270 | 37 | 998 | 963 | 69 | 104 | 197 | 89 | 0 | 0 |
| edit | 1776 | 32 | 608 | 554 | 50 | 104 | 196 | 80 | 0 | 0 |
| noEdit | 494 | 5 | 390 | 409 | 19 | 0 | 1 | 9 | 0 | 0 |
| setup/blank | 229 | 6 | 20 | 17 | 3 | 6 | 30 | 13 | 0 | 0 |
| setup/newNetwork | 225 | 3 | 6 | 5 | 0 | 1 | 28 | 13 | 0 | 0 |
| setup/missingStart | 228 | 4 | 53 | 35 | 7 | 25 | 39 | 17 | 0 | 0 |
| setup/missingEnd | 204 | 2 | 47 | 29 | 3 | 21 | 24 | 12 | 0 | 0 |
| setup/existing | 890 | 17 | 482 | 468 | 37 | 51 | 75 | 25 | 0 | 0 |
| setup/remark | 494 | 5 | 390 | 409 | 19 | 0 | 1 | 9 | 0 | 0 |
| edits/0 | 494 | 5 | 390 | 409 | 19 | 0 | 1 | 9 | 0 | 0 |
| edits/1 | 522 | 11 | 377 | 399 | 22 | 0 | 0 | 2 | 0 | 0 |
| edits/2 | 193 | 3 | 54 | 51 | 3 | 6 | 3 | 1 | 0 | 0 |
| edits/3 | 239 | 8 | 82 | 82 | 18 | 18 | 18 | 17 | 0 | 0 |
| edits/4 | 247 | 1 | 50 | 16 | 3 | 37 | 63 | 15 | 0 | 0 |
| edits/5 | 168 | 0 | 22 | 3 | 2 | 21 | 37 | 12 | 0 | 0 |
| edits/6 | 115 | 2 | 17 | 2 | 1 | 16 | 26 | 10 | 0 | 0 |
| edits/7 | 72 | 2 | 6 | 1 | 1 | 6 | 15 | 4 | 0 | 0 |
| edits/8 | 67 | 2 | 0 | 0 | 0 | 0 | 11 | 8 | 0 | 0 |
| edits/9 | 68 | 1 | 0 | 0 | 0 | 0 | 10 | 3 | 0 | 0 |
| edits/10 | 67 | 2 | 0 | 0 | 0 | 0 | 9 | 6 | 0 | 0 |
| edits/11 | 18 | 0 | 0 | 0 | 0 | 0 | 4 | 2 | 0 | 0 |
| edit/teacher/passed | 1719 | 0 | 598 | 543 | 47 | 102 | 187 | 77 | 0 | 0 |
| edit/teacher/failed | 57 | 32 | 10 | 11 | 3 | 2 | 9 | 3 | 0 | 0 |

## What could flatter these results

Authors wrote from assigned plans. Similar words and topics can occur in other collections. A writer can omit a goal or phrase it differently. A missing answer from a writer, reader or runtime can make an observed-only rate look better. These requests share families. The scores do not estimate generalization to a sealed population.

The table counts effects and board differences, with typed questions and confirmation events separate. A correct diagram can follow a different plan. Partial policy decisions, failed attempts and temporary changes remain in the raw predictions. No counterfactual refusal or teacher execution contributes a correct policy answer.
