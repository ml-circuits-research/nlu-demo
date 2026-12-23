# Creating directed networks from a single visitor message

These are visible paths100 development assignments. Each scene starts independently. The visitor message is intact, with only the writer annotation removed. The policy receives the current board, focus and SOP reading. No reference, author split, expected call or annotated part is supplied.

- Current wireVSS · blend86 · joint93 · acdc41676d8abe9d8d7cc6b1192d003e8c325727df5829ad7e1ca92201ab16a9
- Coverage 100/100 packets, 69 families, 2307 assignments.
- Whole-message status {"observed":2270,"readingError":10,"missingMessage":27}.
- One current policy signature true. Missing packets of predictions false.
- Paired settings and source differences are listed in summary.json.

## Outcomes per request

| Group | Assigned | Observed | Goals met | Semantic board | Clean semantic | Exact board | Strict with focus | Clean strict | Unasked | Loss | Question | Confirmation |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| all | 2307 | 2270 | 599 | 596 | 389 | 593 | 485 | 343 | 716 | 9 | 807 | 9 |
| edit | 1808 | 1776 | 349 | 346 | 322 | 343 | 343 | 320 | 472 | 8 | 729 | 8 |
| noEdit | 499 | 494 | 250 | 250 | 67 | 250 | 142 | 23 | 244 | 1 | 78 | 1 |
| setup/blank | 235 | 229 | 5 | 5 | 4 | 4 | 4 | 4 | 85 | 0 | 135 | 0 |
| setup/newNetwork | 228 | 225 | 0 | 0 | 0 | 0 | 0 | 0 | 40 | 1 | 205 | 1 |
| setup/missingStart | 232 | 228 | 2 | 2 | 1 | 2 | 2 | 1 | 75 | 2 | 139 | 2 |
| setup/missingEnd | 206 | 204 | 3 | 3 | 3 | 3 | 3 | 3 | 72 | 1 | 118 | 1 |
| setup/existing | 907 | 890 | 339 | 336 | 314 | 334 | 334 | 312 | 200 | 4 | 132 | 4 |
| setup/remark | 499 | 494 | 250 | 250 | 67 | 250 | 142 | 23 | 244 | 1 | 78 | 1 |
| edits/0 | 499 | 494 | 250 | 250 | 67 | 250 | 142 | 23 | 244 | 1 | 78 | 1 |
| edits/1 | 533 | 522 | 300 | 297 | 278 | 297 | 297 | 278 | 64 | 2 | 66 | 2 |
| edits/2 | 196 | 193 | 18 | 18 | 16 | 17 | 17 | 15 | 35 | 1 | 68 | 1 |
| edits/3 | 247 | 239 | 20 | 20 | 18 | 19 | 19 | 18 | 70 | 1 | 100 | 1 |
| edits/4 | 248 | 247 | 10 | 10 | 9 | 9 | 9 | 8 | 100 | 2 | 86 | 2 |
| edits/5 | 168 | 168 | 1 | 1 | 1 | 1 | 1 | 1 | 61 | 0 | 97 | 0 |
| edits/6 | 117 | 115 | 0 | 0 | 0 | 0 | 0 | 0 | 51 | 1 | 68 | 1 |
| edits/7 | 74 | 72 | 0 | 0 | 0 | 0 | 0 | 0 | 24 | 0 | 51 | 0 |
| edits/8 | 69 | 67 | 0 | 0 | 0 | 0 | 0 | 0 | 23 | 0 | 52 | 0 |
| edits/9 | 69 | 68 | 0 | 0 | 0 | 0 | 0 | 0 | 15 | 0 | 61 | 0 |
| edits/10 | 69 | 67 | 0 | 0 | 0 | 0 | 0 | 0 | 25 | 1 | 62 | 1 |
| edits/11 | 18 | 18 | 0 | 0 | 0 | 0 | 0 | 0 | 4 | 0 | 18 | 0 |
| edit/teacher/passed | 1719 | 1719 | 345 | 342 | 318 | 339 | 339 | 316 | 454 | 7 | 698 | 7 |
| edit/teacher/failed | 89 | 57 | 4 | 4 | 4 | 4 | 4 | 4 | 18 | 1 | 31 | 1 |

Goals met counts all requested new names, directed connections and explicit styles. A no-edit request must preserve the full board. Semantic board also preserves old IDs and attributes and disallows extra nodes, arrows and unasked changes. Automatic placement and insertion order of new elements are free. The strict measure compares the entire board including IDs, stored order, geometry, counters and revision, then exact focus.

Clean outcomes also require all decisions, no partial execution or error, no pending question, no profile observations or confirmation, and a recorded acknowledgement for a no-edit remark. The gate is replayed independently. Main board scores refer to the original private proposal.

## Requested effects on observed scenes

| Group | Named nodes | Directed arrows | Styles | No endpoint | Both present but missed | Reversed | Extra nodes | Extra arrows | Lost objects | Remaining lost requests after refusal |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| all | 291/2129 | 1062/4083 | 34/451 | 1884 | 1137 | 117 | 76 | 468 | 12 | 0 |
| edit | 291/2129 | 1062/4083 | 34/451 | 1884 | 1137 | 117 | 71 | 270 | 9 | 0 |
| noEdit | – | – | – | 0 | 0 | 0 | 5 | 198 | 3 | 0 |
| setup/blank | 226/829 | 43/629 | 25/115 | 569 | 17 | 5 | 44 | 44 | 0 | 0 |
| setup/newNetwork | 27/868 | 2/677 | 3/118 | 673 | 2 | 0 | 6 | 16 | 1 | 0 |
| setup/missingStart | 21/228 | 113/553 | 4/122 | 304 | 136 | 15 | 8 | 30 | 2 | 0 |
| setup/missingEnd | 17/204 | 98/496 | 2/96 | 277 | 121 | 11 | 7 | 23 | 1 | 0 |
| setup/existing | – | 806/1728 | – | 61 | 861 | 86 | 6 | 157 | 5 | 0 |
| setup/remark | – | – | – | 0 | 0 | 0 | 5 | 198 | 3 | 0 |
| edits/0 | – | – | – | 0 | 0 | 0 | 5 | 198 | 3 | 0 |
| edits/1 | – | 300/522 | – | 15 | 207 | 26 | 4 | 34 | 2 | 0 |
| edits/2 | 5/89 | 87/297 | – | 89 | 121 | 9 | 2 | 22 | 1 | 0 |
| edits/3 | 25/184 | 152/460 | 2/73 | 157 | 151 | 13 | 13 | 29 | 2 | 0 |
| edits/4 | 23/149 | 238/763 | 10/76 | 174 | 351 | 29 | 9 | 68 | 2 | 0 |
| edits/5 | 35/234 | 146/566 | 1/40 | 229 | 191 | 24 | 7 | 47 | 0 | 0 |
| edits/6 | 40/219 | 90/370 | 6/101 | 206 | 74 | 12 | 9 | 23 | 1 | 0 |
| edits/7 | 46/240 | 34/248 | 1/16 | 183 | 31 | 2 | 3 | 15 | 0 | 0 |
| edits/8 | 46/268 | 5/216 | 8/52 | 206 | 5 | 1 | 6 | 14 | 0 | 0 |
| edits/9 | 33/321 | 4/272 | 2/19 | 263 | 5 | 1 | 7 | 6 | 0 | 0 |
| edits/10 | 32/335 | 5/279 | 4/56 | 273 | 1 | 0 | 11 | 9 | 1 | 0 |
| edits/11 | 6/90 | 1/90 | 0/18 | 89 | 0 | 0 | 0 | 3 | 0 | 0 |
| edit/teacher/passed | 283/2045 | 1039/3922 | 33/425 | 1799 | 1084 | 113 | 67 | 259 | 8 | 0 |
| edit/teacher/failed | 8/84 | 23/161 | 1/26 | 85 | 53 | 4 | 4 | 11 | 1 | 0 |

A connection needs both endpoint labels in order. At least one endpoint is absent in the “No endpoint” column. A reverse is a subset of misses. Missing submissions and failed readings remain in assigned totals. The numerical effect denominators here cover only returned scenes. Assigned effect denominators are in summary.json.

## What could flatter these results

Authors wrote from assigned plans. Similar words and topics can occur in other collections. A writer can omit a goal or phrase it differently. A missing answer from a writer, reader or runtime can make an observed-only rate look better. These requests share families. The scores do not estimate generalization to a sealed population.

The table counts effects and board differences, with typed questions and confirmation events separate. A correct diagram can follow a different plan. Partial policy decisions, failed attempts and temporary changes remain in the raw predictions. No counterfactual refusal or teacher execution contributes a correct policy answer.
