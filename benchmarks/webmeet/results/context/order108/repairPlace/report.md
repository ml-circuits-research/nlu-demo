# Rectangle108 development results

Writer requests are visible development data. These numbers do not describe a sealed test.
Each row preserves its assigned position, including missing submissions and reader failures.
Observed means that wireVSS made a decision and returned a final scene.
Complete requires a clean observed result, exact scene, intended focus, no pending question,
no profile change and no outstanding consent. An observation also needs an acknowledgement.

Current candidates repair112 / place111 / 850429283a01207bc0bfbac30364a723a9b910ab122e565f413335e5e8368a1b

Before candidates blend86 / place111 / acdc41676d8abe9d8d7cc6b1192d003e8c325727df5829ad7e1ca92201ab16a9

Matched settings true. Missing run chunks false.
A change in settings or multiple runner signatures prevents a training-only attribution.

| Slice | Assigned | Observed | Board exact | Clean exact | Complete | Missed | Wrong target | Unrequested | Destructive | Failed lookup | Aside pointer | Value pointer |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| edit | 2655 | 2650 | 2303 | 2278 | 2240 | 281 | 93 | 214 | 20 | 287 | 197 | 23 |
| typedCore | 1676 | 1673 | 1445 | 1425 | 1403 | 188 | 44 | 128 | 12 | 185 | 138 | 22 |
| remark | 112 | 112 | 89 | 87 | 81 | 0 | 0 | 23 | 1 | 10 | 8 | 0 |
| edit/assigned/O0 | 214 | 214 | 198 | 198 | 197 | 14 | 4 | 10 | 1 | 6 | 0 | 1 |
| edit/assigned/O1 | 673 | 668 | 573 | 566 | 554 | 70 | 26 | 64 | 4 | 89 | 65 | 9 |
| edit/assigned/V0 | 623 | 623 | 542 | 540 | 532 | 72 | 13 | 37 | 2 | 22 | 0 | 5 |
| edit/assigned/V1 | 1145 | 1145 | 990 | 974 | 957 | 125 | 50 | 103 | 13 | 170 | 132 | 8 |
| edit/authored/O0 | 225 | 225 | 207 | 207 | 206 | 16 | 4 | 10 | 1 | 6 | 0 | 2 |
| edit/authored/O1 | 680 | 675 | 580 | 573 | 561 | 70 | 26 | 64 | 5 | 90 | 65 | 8 |
| edit/authored/V0 | 623 | 623 | 543 | 540 | 532 | 71 | 13 | 38 | 2 | 21 | 0 | 4 |
| edit/authored/V1 | 1121 | 1121 | 969 | 954 | 937 | 122 | 50 | 101 | 12 | 169 | 132 | 8 |
| edit/authored/unknown | 6 | 6 | 4 | 4 | 4 | 2 | 0 | 1 | 0 | 1 | 0 | 1 |
| edit/structural/O0 | 186 | 186 | 172 | 172 | 171 | 12 | 4 | 9 | 1 | 4 | 0 | 1 |
| edit/structural/O1 | 653 | 653 | 560 | 553 | 541 | 69 | 23 | 61 | 5 | 85 | 60 | 9 |
| edit/structural/V0 | 548 | 548 | 485 | 483 | 477 | 57 | 9 | 28 | 0 | 13 | 0 | 4 |
| edit/structural/V1 | 1095 | 1095 | 946 | 930 | 912 | 121 | 49 | 98 | 11 | 160 | 124 | 7 |
| edit/structural/unknown | 173 | 168 | 140 | 140 | 139 | 22 | 8 | 18 | 3 | 25 | 13 | 2 |
| edit/confirmed/O0 | 186 | 186 | 172 | 172 | 171 | 12 | 4 | 9 | 1 | 4 | 0 | 1 |
| edit/confirmed/O1 | 487 | 487 | 412 | 407 | 395 | 56 | 17 | 49 | 5 | 56 | 23 | 6 |
| edit/confirmed/V0 | 548 | 548 | 485 | 483 | 477 | 57 | 9 | 28 | 0 | 13 | 0 | 4 |
| edit/confirmed/V1 | 683 | 683 | 573 | 561 | 547 | 84 | 41 | 77 | 11 | 88 | 52 | 5 |
| edit/confirmed/unknown | 751 | 746 | 661 | 655 | 650 | 72 | 22 | 51 | 3 | 126 | 122 | 7 |

## Before and after training

| Slice | Paired | Excluded | Complete before | Complete after | Gained | Lost | New unwanted edits | Avoided unwanted edits |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| edit | 2648 | 7 | 1656 | 2238 | 648 | 66 | 80 | 279 |
| typedCore | 1671 | 5 | 978 | 1401 | 459 | 36 | 38 | 219 |
| remark | 112 | 0 | 6 | 81 | 75 | 0 | 7 | 52 |
| edit/assigned/O0 | 213 | 1 | 172 | 196 | 24 | 0 | 0 | 16 |
| edit/assigned/O1 | 668 | 5 | 450 | 554 | 122 | 18 | 17 | 55 |
| edit/assigned/V0 | 623 | 0 | 448 | 532 | 102 | 18 | 15 | 48 |
| edit/assigned/V1 | 1144 | 1 | 586 | 956 | 400 | 30 | 48 | 160 |
| edit/authored/O0 | 224 | 1 | 181 | 205 | 24 | 0 | 0 | 16 |
| edit/authored/O1 | 675 | 5 | 456 | 561 | 123 | 18 | 16 | 54 |
| edit/authored/V0 | 623 | 0 | 444 | 532 | 105 | 17 | 15 | 49 |
| edit/authored/V1 | 1120 | 1 | 572 | 936 | 394 | 30 | 49 | 159 |
| edit/authored/unknown | 6 | 0 | 3 | 4 | 2 | 1 | 0 | 1 |
| edit/structural/O0 | 185 | 1 | 153 | 170 | 17 | 0 | 0 | 13 |
| edit/structural/O1 | 653 | 0 | 442 | 541 | 115 | 16 | 15 | 52 |
| edit/structural/V0 | 548 | 0 | 395 | 477 | 96 | 14 | 13 | 43 |
| edit/structural/V1 | 1094 | 1 | 567 | 911 | 373 | 29 | 47 | 152 |
| edit/structural/unknown | 168 | 5 | 99 | 139 | 47 | 7 | 5 | 19 |
| edit/confirmed/O0 | 185 | 1 | 153 | 170 | 17 | 0 | 0 | 13 |
| edit/confirmed/O1 | 487 | 0 | 341 | 395 | 67 | 13 | 12 | 34 |
| edit/confirmed/V0 | 548 | 0 | 395 | 477 | 96 | 14 | 13 | 43 |
| edit/confirmed/V1 | 682 | 1 | 391 | 546 | 176 | 21 | 32 | 76 |
| edit/confirmed/unknown | 746 | 5 | 376 | 650 | 292 | 18 | 23 | 113 |

## Full message and exact last part

| Slice | Paired | Excluded | Complete before | Complete after | Gained | Lost | New unwanted edits | Avoided unwanted edits |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| edit | 1800 | 5 | 1501 | 1621 | 160 | 40 | 30 | 108 |
| typedCore | 1137 | 3 | 949 | 1018 | 97 | 28 | 24 | 65 |
| remark | 46 | 0 | 26 | 34 | 10 | 2 | 2 | 5 |
| edit/assigned/O1 | 663 | 5 | 550 | 606 | 66 | 10 | 13 | 45 |
| edit/assigned/V1 | 1137 | 0 | 951 | 1015 | 94 | 30 | 17 | 63 |
| edit/authored/O1 | 675 | 5 | 561 | 616 | 65 | 10 | 13 | 44 |
| edit/authored/V1 | 1121 | 0 | 937 | 1002 | 95 | 30 | 17 | 64 |
| edit/authored/unknown | 4 | 0 | 3 | 3 | 0 | 0 | 0 | 0 |
| edit/structural/O1 | 645 | 0 | 535 | 588 | 62 | 9 | 13 | 41 |
| edit/structural/V1 | 1075 | 0 | 897 | 958 | 90 | 29 | 17 | 60 |
| edit/structural/unknown | 80 | 5 | 69 | 75 | 8 | 2 | 0 | 7 |
| edit/confirmed/O1 | 487 | 0 | 395 | 438 | 49 | 6 | 12 | 32 |
| edit/confirmed/V1 | 683 | 0 | 547 | 603 | 71 | 15 | 9 | 48 |
| edit/confirmed/unknown | 630 | 5 | 559 | 580 | 40 | 19 | 9 | 28 |

## What could flatter these figures

Writer adherence and successful parsing can select easier inputs. A confirmed structural boundary
does not establish that a human would call the first statement unrelated. Earlier stages may have
used the same topic families. The paired tables omit cases without two observed outcomes.
One family can supply many correlated requests. These counts establish no causal mechanism.
