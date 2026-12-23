# Creating directed networks from a single visitor message

These are visible paths100 development assignments. Each scene starts independently. The visitor message is intact, with only the writer annotation removed. The policy receives the current board, focus and SOP reading. No reference, author split, expected call or annotated part is supplied.

- Current wireVSS · pairs96 · joint93 · debc8ec233996e9bf281fabec1898ee6e1a35b2aa449d187ceaa617f1d07c124
- Earlier wireVSS · blend86 · joint93 · acdc41676d8abe9d8d7cc6b1192d003e8c325727df5829ad7e1ca92201ab16a9
- Coverage 100/100 packets, 69 families, 2307 assignments.
- Whole-message status {"observed":2270,"readingError":10,"missingMessage":27}.
- One current policy signature true. Missing packets of predictions false.
- Paired settings and source differences are listed in summary.json.

## Outcomes per request

| Group | Assigned | Observed | Goals met | Semantic board | Clean semantic | Exact board | Strict with focus | Clean strict | Unasked | Loss | Question | Confirmation |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| all | 2307 | 2270 | 715 | 710 | 631 | 710 | 642 | 583 | 525 | 9 | 673 | 9 |
| edit | 1808 | 1776 | 317 | 312 | 288 | 312 | 312 | 288 | 429 | 8 | 639 | 8 |
| noEdit | 499 | 494 | 398 | 398 | 343 | 398 | 330 | 295 | 96 | 1 | 34 | 1 |
| setup/blank | 235 | 229 | 5 | 5 | 5 | 5 | 5 | 5 | 72 | 0 | 124 | 0 |
| setup/newNetwork | 228 | 225 | 0 | 0 | 0 | 0 | 0 | 0 | 36 | 3 | 200 | 3 |
| setup/missingStart | 232 | 228 | 3 | 2 | 2 | 2 | 2 | 2 | 59 | 1 | 135 | 1 |
| setup/missingEnd | 206 | 204 | 1 | 1 | 1 | 1 | 1 | 1 | 62 | 1 | 88 | 1 |
| setup/existing | 907 | 890 | 308 | 304 | 280 | 304 | 304 | 280 | 200 | 3 | 92 | 3 |
| setup/remark | 499 | 494 | 398 | 398 | 343 | 398 | 330 | 295 | 96 | 1 | 34 | 1 |
| edits/0 | 499 | 494 | 398 | 398 | 343 | 398 | 330 | 295 | 96 | 1 | 34 | 1 |
| edits/1 | 533 | 522 | 266 | 262 | 244 | 262 | 262 | 244 | 55 | 2 | 50 | 2 |
| edits/2 | 196 | 193 | 22 | 22 | 18 | 22 | 22 | 18 | 34 | 0 | 55 | 0 |
| edits/3 | 247 | 239 | 16 | 16 | 14 | 16 | 16 | 14 | 65 | 1 | 91 | 1 |
| edits/4 | 248 | 247 | 11 | 10 | 10 | 10 | 10 | 10 | 102 | 1 | 64 | 1 |
| edits/5 | 168 | 168 | 1 | 1 | 1 | 1 | 1 | 1 | 51 | 0 | 80 | 0 |
| edits/6 | 117 | 115 | 1 | 1 | 1 | 1 | 1 | 1 | 43 | 1 | 66 | 1 |
| edits/7 | 74 | 72 | 0 | 0 | 0 | 0 | 0 | 0 | 20 | 0 | 56 | 0 |
| edits/8 | 69 | 67 | 0 | 0 | 0 | 0 | 0 | 0 | 20 | 1 | 48 | 1 |
| edits/9 | 69 | 68 | 0 | 0 | 0 | 0 | 0 | 0 | 13 | 2 | 58 | 2 |
| edits/10 | 69 | 67 | 0 | 0 | 0 | 0 | 0 | 0 | 21 | 0 | 54 | 0 |
| edits/11 | 18 | 18 | 0 | 0 | 0 | 0 | 0 | 0 | 5 | 0 | 17 | 0 |
| edit/teacher/passed | 1719 | 1719 | 312 | 307 | 283 | 307 | 307 | 283 | 415 | 7 | 613 | 7 |
| edit/teacher/failed | 89 | 57 | 5 | 5 | 5 | 5 | 5 | 5 | 14 | 1 | 26 | 1 |

Goals met counts all requested new names, directed connections and explicit styles. A no-edit request must preserve the full board. Semantic board also preserves old IDs and attributes and disallows extra nodes, arrows and unasked changes. Automatic placement and insertion order of new elements are free. The strict measure compares the entire board including IDs, stored order, geometry, counters and revision, then exact focus.

Clean outcomes also require all decisions, no partial execution or error, no pending question, no profile observations or confirmation, and a recorded acknowledgement for a no-edit remark. The gate is replayed independently. Main board scores refer to the original private proposal.

## Requested effects on observed scenes

| Group | Named nodes | Directed arrows | Styles | No endpoint | Both present but missed | Reversed | Extra nodes | Extra arrows | Lost objects | Remaining lost requests after refusal |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| all | 269/2129 | 1026/4083 | 35/451 | 1870 | 1187 | 105 | 48 | 331 | 12 | 0 |
| edit | 269/2129 | 1026/4083 | 35/451 | 1870 | 1187 | 105 | 47 | 254 | 10 | 0 |
| noEdit | – | – | – | 0 | 0 | 0 | 1 | 77 | 2 | 0 |
| setup/blank | 217/829 | 41/629 | 25/115 | 568 | 20 | 3 | 30 | 35 | 0 | 0 |
| setup/newNetwork | 20/868 | 1/677 | 2/118 | 675 | 1 | 0 | 2 | 18 | 5 | 0 |
| setup/missingStart | 18/228 | 115/553 | 4/122 | 309 | 129 | 12 | 8 | 23 | 1 | 0 |
| setup/missingEnd | 14/204 | 103/496 | 4/96 | 268 | 125 | 12 | 6 | 21 | 1 | 0 |
| setup/existing | – | 766/1728 | – | 50 | 912 | 78 | 1 | 157 | 3 | 0 |
| setup/remark | – | – | – | 0 | 0 | 0 | 1 | 77 | 2 | 0 |
| edits/0 | – | – | – | 0 | 0 | 0 | 1 | 77 | 2 | 0 |
| edits/1 | – | 266/522 | – | 14 | 242 | 18 | 1 | 24 | 2 | 0 |
| edits/2 | 4/89 | 83/297 | – | 94 | 120 | 11 | 2 | 23 | 0 | 0 |
| edits/3 | 21/184 | 125/460 | 2/73 | 163 | 172 | 17 | 8 | 36 | 1 | 0 |
| edits/4 | 25/149 | 270/763 | 7/76 | 157 | 336 | 26 | 10 | 75 | 1 | 0 |
| edits/5 | 29/234 | 145/566 | 1/40 | 223 | 198 | 21 | 4 | 39 | 0 | 0 |
| edits/6 | 38/219 | 88/370 | 10/101 | 202 | 80 | 8 | 6 | 13 | 1 | 0 |
| edits/7 | 34/240 | 29/248 | 1/16 | 190 | 29 | 1 | 3 | 13 | 0 | 0 |
| edits/8 | 44/268 | 6/216 | 3/52 | 204 | 6 | 1 | 8 | 9 | 3 | 0 |
| edits/9 | 28/321 | 8/272 | 1/19 | 264 | 0 | 0 | 2 | 4 | 2 | 0 |
| edits/10 | 40/335 | 6/279 | 9/56 | 269 | 4 | 2 | 3 | 14 | 0 | 0 |
| edits/11 | 6/90 | 0/90 | 1/18 | 90 | 0 | 0 | 0 | 4 | 0 | 0 |
| edit/teacher/passed | 262/2045 | 998/3922 | 34/425 | 1791 | 1133 | 102 | 44 | 249 | 9 | 0 |
| edit/teacher/failed | 7/84 | 28/161 | 1/26 | 79 | 54 | 3 | 3 | 5 | 1 | 0 |

A connection needs both endpoint labels in order. At least one endpoint is absent in the “No endpoint” column. A reverse is a subset of misses. Missing submissions and failed readings remain in assigned totals. The numerical effect denominators here cover only returned scenes. Assigned effect denominators are in summary.json.

## Same observed requests in both runs

| Group | Paired | Excluded | Clean semantic before | After | Gained | Lost | New unasked | Avoided unasked | New losses | Avoided losses |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| all | 2270 | 37 | 389 | 631 | 338 | 96 | 190 | 381 | 6 | 6 |
| edit | 1776 | 32 | 322 | 288 | 61 | 95 | 167 | 210 | 5 | 5 |
| noEdit | 494 | 5 | 67 | 343 | 277 | 1 | 23 | 171 | 1 | 1 |
| setup/blank | 229 | 6 | 4 | 5 | 2 | 1 | 19 | 32 | 0 | 0 |
| setup/newNetwork | 225 | 3 | 0 | 0 | 0 | 0 | 17 | 21 | 3 | 1 |
| setup/missingStart | 228 | 4 | 1 | 2 | 1 | 0 | 21 | 37 | 1 | 2 |
| setup/missingEnd | 204 | 2 | 3 | 1 | 0 | 2 | 16 | 26 | 1 | 1 |
| setup/existing | 890 | 17 | 314 | 280 | 58 | 92 | 94 | 94 | 0 | 1 |
| setup/remark | 494 | 5 | 67 | 343 | 277 | 1 | 23 | 171 | 1 | 1 |
| edits/0 | 494 | 5 | 67 | 343 | 277 | 1 | 23 | 171 | 1 | 1 |
| edits/1 | 522 | 11 | 278 | 244 | 39 | 73 | 31 | 40 | 0 | 0 |
| edits/2 | 193 | 3 | 16 | 18 | 7 | 5 | 19 | 20 | 0 | 1 |
| edits/3 | 239 | 8 | 18 | 14 | 4 | 8 | 30 | 35 | 1 | 1 |
| edits/4 | 247 | 1 | 9 | 10 | 9 | 8 | 39 | 37 | 0 | 1 |
| edits/5 | 168 | 0 | 1 | 1 | 1 | 1 | 14 | 24 | 0 | 0 |
| edits/6 | 115 | 2 | 0 | 1 | 1 | 0 | 9 | 17 | 1 | 1 |
| edits/7 | 72 | 2 | 0 | 0 | 0 | 0 | 5 | 9 | 0 | 0 |
| edits/8 | 67 | 2 | 0 | 0 | 0 | 0 | 6 | 9 | 1 | 0 |
| edits/9 | 68 | 1 | 0 | 0 | 0 | 0 | 8 | 10 | 2 | 0 |
| edits/10 | 67 | 2 | 0 | 0 | 0 | 0 | 5 | 9 | 0 | 1 |
| edits/11 | 18 | 0 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 0 |
| edit/teacher/passed | 1719 | 0 | 318 | 283 | 60 | 95 | 164 | 203 | 4 | 4 |
| edit/teacher/failed | 57 | 32 | 4 | 5 | 1 | 0 | 3 | 7 | 1 | 1 |

## What could flatter these results

Authors wrote from assigned plans. Similar words and topics can occur in other collections. A writer can omit a goal or phrase it differently. A missing answer from a writer, reader or runtime can make an observed-only rate look better. These requests share families. The scores do not estimate generalization to a sealed population.

The table counts effects and board differences, with typed questions and confirmation events separate. A correct diagram can follow a different plan. Partial policy decisions, failed attempts and temporary changes remain in the raw predictions. No counterfactual refusal or teacher execution contributes a correct policy answer.
