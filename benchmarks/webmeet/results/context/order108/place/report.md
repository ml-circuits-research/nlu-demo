# Rectangle108 development results

Writer requests are visible development data. These numbers do not describe a sealed test.
Each row preserves its assigned position, including missing submissions and reader failures.
Observed means that wireVSS made a decision and returned a final scene.
Complete requires a clean observed result, exact scene, intended focus, no pending question,
no profile change and no outstanding consent. An observation also needs an acknowledgement.

Current candidates blend86 / place111 / acdc41676d8abe9d8d7cc6b1192d003e8c325727df5829ad7e1ca92201ab16a9

Before candidates blend86 / joint93 / acdc41676d8abe9d8d7cc6b1192d003e8c325727df5829ad7e1ca92201ab16a9

Matched settings false. Missing run chunks false.
A change in settings or multiple runner signatures prevents a training-only attribution.

| Slice | Assigned | Observed | Board exact | Clean exact | Complete | Missed | Wrong target | Unrequested | Destructive | Failed lookup | Aside pointer | Value pointer |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| edit | 2655 | 2648 | 1721 | 1693 | 1656 | 864 | 167 | 413 | 31 | 545 | 542 | 77 |
| typedCore | 1676 | 1671 | 1013 | 996 | 978 | 620 | 107 | 309 | 20 | 340 | 306 | 74 |
| remark | 112 | 112 | 44 | 31 | 6 | 0 | 0 | 68 | 0 | 33 | 19 | 0 |
| edit/assigned/O0 | 214 | 213 | 173 | 173 | 172 | 40 | 7 | 26 | 1 | 8 | 0 | 2 |
| edit/assigned/O1 | 673 | 668 | 472 | 466 | 450 | 172 | 38 | 102 | 7 | 146 | 169 | 10 |
| edit/assigned/V0 | 623 | 623 | 458 | 454 | 448 | 160 | 31 | 70 | 3 | 51 | 0 | 16 |
| edit/assigned/V1 | 1145 | 1144 | 618 | 600 | 586 | 492 | 91 | 215 | 20 | 340 | 373 | 49 |
| edit/authored/O0 | 225 | 224 | 182 | 182 | 181 | 42 | 7 | 26 | 1 | 8 | 0 | 2 |
| edit/authored/O1 | 680 | 675 | 478 | 472 | 456 | 173 | 37 | 102 | 8 | 147 | 169 | 10 |
| edit/authored/V0 | 623 | 623 | 454 | 450 | 444 | 164 | 31 | 72 | 3 | 52 | 0 | 17 |
| edit/authored/V1 | 1121 | 1120 | 604 | 586 | 572 | 482 | 91 | 211 | 19 | 337 | 372 | 47 |
| edit/authored/unknown | 6 | 6 | 3 | 3 | 3 | 3 | 1 | 2 | 0 | 1 | 1 | 1 |
| edit/structural/O0 | 186 | 185 | 154 | 154 | 153 | 31 | 4 | 22 | 1 | 5 | 0 | 2 |
| edit/structural/O1 | 653 | 653 | 463 | 457 | 442 | 167 | 35 | 98 | 8 | 143 | 161 | 10 |
| edit/structural/V0 | 548 | 548 | 403 | 399 | 395 | 143 | 24 | 58 | 2 | 41 | 0 | 13 |
| edit/structural/V1 | 1095 | 1094 | 599 | 582 | 567 | 465 | 90 | 203 | 18 | 319 | 349 | 48 |
| edit/structural/unknown | 173 | 168 | 102 | 101 | 99 | 58 | 14 | 32 | 2 | 37 | 32 | 4 |
| edit/confirmed/O0 | 186 | 185 | 154 | 154 | 153 | 31 | 4 | 22 | 1 | 5 | 0 | 2 |
| edit/confirmed/O1 | 487 | 487 | 359 | 356 | 341 | 112 | 25 | 71 | 6 | 85 | 87 | 7 |
| edit/confirmed/V0 | 548 | 548 | 403 | 399 | 395 | 143 | 24 | 58 | 2 | 41 | 0 | 13 |
| edit/confirmed/V1 | 683 | 682 | 416 | 403 | 391 | 241 | 61 | 121 | 13 | 162 | 186 | 32 |
| edit/confirmed/unknown | 751 | 746 | 389 | 381 | 376 | 337 | 53 | 141 | 9 | 252 | 269 | 23 |

## Before and after training

| Slice | Paired | Excluded | Complete before | Complete after | Gained | Lost | New unwanted edits | Avoided unwanted edits |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| edit | 2648 | 7 | 1554 | 1656 | 106 | 4 | 31 | 22 |
| typedCore | 1671 | 5 | 915 | 978 | 66 | 3 | 23 | 14 |
| remark | 112 | 0 | 6 | 6 | 0 | 0 | 7 | 0 |
| edit/assigned/O0 | 213 | 1 | 171 | 172 | 1 | 0 | 0 | 0 |
| edit/assigned/O1 | 668 | 5 | 426 | 450 | 26 | 2 | 9 | 2 |
| edit/assigned/V0 | 623 | 0 | 436 | 448 | 12 | 0 | 3 | 6 |
| edit/assigned/V1 | 1144 | 1 | 521 | 586 | 67 | 2 | 19 | 14 |
| edit/authored/O0 | 224 | 1 | 180 | 181 | 1 | 0 | 0 | 0 |
| edit/authored/O1 | 675 | 5 | 432 | 456 | 26 | 2 | 9 | 2 |
| edit/authored/V0 | 623 | 0 | 432 | 444 | 12 | 0 | 3 | 6 |
| edit/authored/V1 | 1120 | 1 | 507 | 572 | 67 | 2 | 19 | 14 |
| edit/authored/unknown | 6 | 0 | 3 | 3 | 0 | 0 | 0 | 0 |
| edit/structural/O0 | 185 | 1 | 152 | 153 | 1 | 0 | 0 | 0 |
| edit/structural/O1 | 653 | 0 | 419 | 442 | 25 | 2 | 9 | 2 |
| edit/structural/V0 | 548 | 0 | 385 | 395 | 10 | 0 | 2 | 5 |
| edit/structural/V1 | 1094 | 1 | 503 | 567 | 66 | 2 | 18 | 14 |
| edit/structural/unknown | 168 | 5 | 95 | 99 | 4 | 0 | 2 | 1 |
| edit/confirmed/O0 | 185 | 1 | 152 | 153 | 1 | 0 | 0 | 0 |
| edit/confirmed/O1 | 487 | 0 | 324 | 341 | 18 | 1 | 5 | 1 |
| edit/confirmed/V0 | 548 | 0 | 385 | 395 | 10 | 0 | 2 | 5 |
| edit/confirmed/V1 | 682 | 1 | 346 | 391 | 46 | 1 | 11 | 11 |
| edit/confirmed/unknown | 746 | 5 | 347 | 376 | 31 | 2 | 13 | 5 |

## Full message and exact last part

| Slice | Paired | Excluded | Complete before | Complete after | Gained | Lost | New unwanted edits | Avoided unwanted edits |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| edit | 1799 | 6 | 1029 | 1344 | 378 | 63 | 62 | 178 |
| typedCore | 1136 | 4 | 618 | 786 | 213 | 45 | 47 | 117 |
| remark | 46 | 0 | 2 | 4 | 2 | 0 | 6 | 3 |
| edit/assigned/O1 | 663 | 5 | 446 | 539 | 111 | 18 | 16 | 55 |
| edit/assigned/V1 | 1136 | 1 | 583 | 805 | 267 | 45 | 46 | 123 |
| edit/authored/O1 | 675 | 5 | 456 | 550 | 112 | 18 | 16 | 54 |
| edit/authored/V1 | 1120 | 1 | 572 | 792 | 265 | 45 | 46 | 123 |
| edit/authored/unknown | 4 | 0 | 1 | 2 | 1 | 0 | 0 | 1 |
| edit/structural/O1 | 645 | 0 | 437 | 525 | 105 | 17 | 14 | 50 |
| edit/structural/V1 | 1074 | 1 | 556 | 758 | 246 | 44 | 44 | 113 |
| edit/structural/unknown | 80 | 5 | 36 | 61 | 27 | 2 | 4 | 15 |
| edit/confirmed/O1 | 487 | 0 | 341 | 402 | 74 | 13 | 11 | 38 |
| edit/confirmed/V1 | 682 | 1 | 391 | 513 | 142 | 20 | 18 | 69 |
| edit/confirmed/unknown | 630 | 5 | 297 | 429 | 162 | 30 | 33 | 71 |

## What could flatter these figures

Writer adherence and successful parsing can select easier inputs. A confirmed structural boundary
does not establish that a human would call the first statement unrelated. Earlier stages may have
used the same topic families. The paired tables omit cases without two observed outcomes.
One family can supply many correlated requests. These counts establish no causal mechanism.
