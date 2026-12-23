# Rectangle108 development results

Writer requests are visible development data. These numbers do not describe a sealed test.
Each row preserves its assigned position, including missing submissions and reader failures.
Observed means that wireVSS made a decision and returned a final scene.
Complete requires a clean observed result, exact scene, intended focus, no pending question,
no profile change and no outstanding consent. An observation also needs an acknowledgement.

Current candidates repair112 / joint93 / 850429283a01207bc0bfbac30364a723a9b910ab122e565f413335e5e8368a1b

Before candidates blend86 / joint93 / acdc41676d8abe9d8d7cc6b1192d003e8c325727df5829ad7e1ca92201ab16a9

Matched settings true. Missing run chunks false.
A change in settings or multiple runner signatures prevents a training-only attribution.

| Slice | Assigned | Observed | Board exact | Clean exact | Complete | Missed | Wrong target | Unrequested | Destructive | Failed lookup | Aside pointer | Value pointer |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| edit | 2655 | 2650 | 2296 | 2271 | 2232 | 288 | 93 | 218 | 20 | 312 | 197 | 23 |
| typedCore | 1676 | 1673 | 1440 | 1420 | 1398 | 192 | 44 | 132 | 12 | 202 | 138 | 22 |
| remark | 112 | 112 | 90 | 88 | 82 | 0 | 0 | 22 | 1 | 11 | 8 | 0 |
| edit/assigned/O0 | 214 | 214 | 198 | 198 | 197 | 14 | 4 | 10 | 1 | 7 | 0 | 1 |
| edit/assigned/O1 | 673 | 668 | 573 | 566 | 554 | 69 | 25 | 66 | 4 | 95 | 65 | 9 |
| edit/assigned/V0 | 623 | 623 | 538 | 536 | 528 | 76 | 13 | 37 | 2 | 29 | 0 | 5 |
| edit/assigned/V1 | 1145 | 1145 | 987 | 971 | 953 | 129 | 51 | 105 | 13 | 181 | 132 | 8 |
| edit/authored/O0 | 225 | 225 | 207 | 207 | 206 | 16 | 5 | 11 | 1 | 8 | 0 | 2 |
| edit/authored/O1 | 680 | 675 | 580 | 573 | 561 | 69 | 24 | 65 | 5 | 95 | 65 | 8 |
| edit/authored/V0 | 623 | 623 | 539 | 536 | 528 | 75 | 13 | 38 | 2 | 28 | 0 | 4 |
| edit/authored/V1 | 1121 | 1121 | 966 | 951 | 933 | 126 | 51 | 103 | 12 | 180 | 132 | 8 |
| edit/authored/unknown | 6 | 6 | 4 | 4 | 4 | 2 | 0 | 1 | 0 | 1 | 0 | 1 |
| edit/structural/O0 | 186 | 186 | 172 | 172 | 171 | 12 | 4 | 9 | 1 | 5 | 0 | 1 |
| edit/structural/O1 | 653 | 653 | 560 | 553 | 541 | 68 | 22 | 63 | 5 | 91 | 60 | 9 |
| edit/structural/V0 | 548 | 548 | 481 | 479 | 473 | 61 | 9 | 28 | 0 | 19 | 0 | 4 |
| edit/structural/V1 | 1095 | 1095 | 943 | 927 | 908 | 125 | 50 | 100 | 11 | 171 | 124 | 7 |
| edit/structural/unknown | 173 | 168 | 140 | 140 | 139 | 22 | 8 | 18 | 3 | 26 | 13 | 2 |
| edit/confirmed/O0 | 186 | 186 | 172 | 172 | 171 | 12 | 4 | 9 | 1 | 5 | 0 | 1 |
| edit/confirmed/O1 | 487 | 487 | 412 | 407 | 395 | 54 | 15 | 50 | 5 | 58 | 23 | 6 |
| edit/confirmed/V0 | 548 | 548 | 481 | 479 | 473 | 61 | 9 | 28 | 0 | 19 | 0 | 4 |
| edit/confirmed/V1 | 683 | 683 | 571 | 559 | 545 | 87 | 41 | 78 | 11 | 94 | 52 | 5 |
| edit/confirmed/unknown | 751 | 746 | 660 | 654 | 648 | 74 | 24 | 53 | 3 | 136 | 122 | 7 |

## Before and after training

| Slice | Paired | Excluded | Complete before | Complete after | Gained | Lost | New unwanted edits | Avoided unwanted edits |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| edit | 2648 | 7 | 1554 | 2230 | 739 | 63 | 91 | 277 |
| typedCore | 1671 | 5 | 915 | 1396 | 516 | 35 | 50 | 218 |
| remark | 112 | 0 | 6 | 82 | 76 | 0 | 9 | 48 |
| edit/assigned/O0 | 213 | 1 | 171 | 196 | 25 | 0 | 0 | 16 |
| edit/assigned/O1 | 668 | 5 | 426 | 554 | 146 | 18 | 24 | 53 |
| edit/assigned/V0 | 623 | 0 | 436 | 528 | 110 | 18 | 16 | 52 |
| edit/assigned/V1 | 1144 | 1 | 521 | 952 | 458 | 27 | 51 | 156 |
| edit/authored/O0 | 224 | 1 | 180 | 205 | 25 | 0 | 1 | 16 |
| edit/authored/O1 | 675 | 5 | 432 | 561 | 147 | 18 | 22 | 52 |
| edit/authored/V0 | 623 | 0 | 432 | 528 | 113 | 17 | 16 | 53 |
| edit/authored/V1 | 1120 | 1 | 507 | 932 | 452 | 27 | 52 | 155 |
| edit/authored/unknown | 6 | 0 | 3 | 4 | 2 | 1 | 0 | 1 |
| edit/structural/O0 | 185 | 1 | 152 | 170 | 18 | 0 | 0 | 13 |
| edit/structural/O1 | 653 | 0 | 419 | 541 | 138 | 16 | 22 | 50 |
| edit/structural/V0 | 548 | 0 | 385 | 473 | 102 | 14 | 13 | 46 |
| edit/structural/V1 | 1094 | 1 | 503 | 907 | 430 | 26 | 50 | 149 |
| edit/structural/unknown | 168 | 5 | 95 | 139 | 51 | 7 | 6 | 19 |
| edit/confirmed/O0 | 185 | 1 | 152 | 170 | 18 | 0 | 0 | 13 |
| edit/confirmed/O1 | 487 | 0 | 324 | 395 | 85 | 14 | 15 | 32 |
| edit/confirmed/V0 | 548 | 0 | 385 | 473 | 102 | 14 | 13 | 46 |
| edit/confirmed/V1 | 682 | 1 | 346 | 544 | 218 | 20 | 34 | 77 |
| edit/confirmed/unknown | 746 | 5 | 347 | 648 | 316 | 15 | 29 | 109 |

## Full message and exact last part

| Slice | Paired | Excluded | Complete before | Complete after | Gained | Lost | New unwanted edits | Avoided unwanted edits |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| edit | 1800 | 5 | 1497 | 1619 | 160 | 38 | 27 | 108 |
| typedCore | 1137 | 3 | 946 | 1016 | 97 | 27 | 22 | 66 |
| remark | 46 | 0 | 27 | 34 | 10 | 3 | 2 | 4 |
| edit/assigned/O1 | 663 | 5 | 550 | 605 | 66 | 11 | 12 | 46 |
| edit/assigned/V1 | 1137 | 0 | 947 | 1014 | 94 | 27 | 15 | 62 |
| edit/authored/O1 | 675 | 5 | 561 | 615 | 65 | 11 | 12 | 45 |
| edit/authored/V1 | 1121 | 0 | 933 | 1001 | 95 | 27 | 15 | 63 |
| edit/authored/unknown | 4 | 0 | 3 | 3 | 0 | 0 | 0 | 0 |
| edit/structural/O1 | 645 | 0 | 535 | 587 | 62 | 10 | 12 | 42 |
| edit/structural/V1 | 1075 | 0 | 893 | 957 | 90 | 26 | 15 | 59 |
| edit/structural/unknown | 80 | 5 | 69 | 75 | 8 | 2 | 0 | 7 |
| edit/confirmed/O1 | 487 | 0 | 395 | 437 | 49 | 7 | 11 | 33 |
| edit/confirmed/V1 | 683 | 0 | 545 | 602 | 70 | 13 | 8 | 47 |
| edit/confirmed/unknown | 630 | 5 | 557 | 580 | 41 | 18 | 8 | 28 |

## What could flatter these figures

Writer adherence and successful parsing can select easier inputs. A confirmed structural boundary
does not establish that a human would call the first statement unrelated. Earlier stages may have
used the same topic families. The paired tables omit cases without two observed outcomes.
One family can supply many correlated requests. These counts establish no causal mechanism.
