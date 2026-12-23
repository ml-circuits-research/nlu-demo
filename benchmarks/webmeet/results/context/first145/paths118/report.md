# From the first lookup to the returned drawing

Visible networks115 development assignments. Each wireVSS run uses input4 and joint93. All results below come from recorded calls and the original scores. No assignment was replaced or retried for this study.

## paths100

The archive uses weights `32f9f36eaaa8ffaf6dcc1888560261f54a22dced18552aa6a6ed3c1babdfd7c7`. Of 2307 assignments, 2270 invoked the model and 2270 had a recorded board. There were 37 unobserved assignments and 0 observed assignments with unresolved trace links. 1 contained an incomplete decision outside the recorded calls.

| Start / goals | Assigned | Observed | No arrow proposal | All arrows | Complete | Unasked | Lost |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| all | 2307 | 2270 | 650 | 679 | 998 | 667 | 0 |
| arrows | 1808 | 1776 | 245 | 679 | 608 | 583 | 0 |
| existing/single | 533 | 522 | 56 | 404 | 377 | 34 | 0 |
| existing/multi | 374 | 368 | 13 | 122 | 105 | 130 | 0 |
| mixed/single | 166 | 162 | 61 | 56 | 50 | 28 | 0 |
| mixed/multi | 272 | 270 | 26 | 57 | 50 | 89 | 0 |
| new/single | 76 | 75 | 31 | 27 | 18 | 36 | 0 |
| new/multi | 387 | 379 | 58 | 13 | 8 | 266 | 0 |
| zero | 499 | 494 | 405 | 0 | 390 | 84 | 0 |

“Existing” means all requested endpoints were on the initial board. “Mixed” means some were missing. “New” means all were absent. “Zero” contains the no-edit controls. Complete uses the original completeSemantic. Unasked changes and lost objects remain separate.

### First choice and first lookup

The three role columns show source only / both source and destination. An exact initial name requires the first action to be a lookup for one live label. The same lookup may be resolved differently by the tool. First lookup anywhere may follow earlier actions.

| Group | First action lookup | Exact initial name | Same lookup confirmed | First lookup anywhere | Its confirmed role | Prior failure | No lookup |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| arrows | 1015 | 575 / 106 | 616 / 121 | 1546 | 820 / 260 | 52 | 230 |
| existing/single | 462 | 376 / 0 | 396 / 0 | 473 | 404 / 0 | 6 | 49 |
| existing/multi | 347 | 158 / 90 | 173 / 104 | 358 | 180 / 108 | 6 | 10 |
| mixed/single | 58 | 21 / 0 | 26 / 0 | 132 | 61 / 0 | 2 | 30 |
| mixed/multi | 95 | 20 / 16 | 21 / 17 | 255 | 85 / 72 | 12 | 15 |
| new/single | 9 | 0 / 0 | 0 / 0 | 31 | 9 / 0 | 0 | 44 |
| new/multi | 44 | 0 / 0 | 0 / 0 | 297 | 81 / 80 | 26 | 82 |
| zero | 93 | 0 / 0 | 0 / 0 | 101 | 0 / 0 | 0 | 393 |

### After the first answer

A useful second hint names a destination of the first confirmed node on the immediately following lookup within that part. A confirmed pair uses both answers. The next column requires a requested arrow on the immediately following call. First proposal and first effect examine the first arrow anywhere. They need no preceding lookup. The counts are parallel observations. A later correction or an independent operation can increase them.

| Group | Observed | Second hint | Confirmed pair | Next proposal | First proposal | First effect | Complete |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| arrows | 1776 | 721 | 756 | 750 | 941 | 1037 | 608 |
| existing/single | 522 | 368 | 385 | 383 | 391 | 404 | 377 |
| existing/multi | 368 | 209 | 224 | 221 | 238 | 254 | 105 |
| mixed/single | 162 | 8 | 8 | 9 | 35 | 56 | 50 |
| mixed/multi | 270 | 32 | 33 | 33 | 108 | 134 | 50 |
| new/single | 75 | 7 | 8 | 8 | 23 | 26 | 18 |
| new/multi | 379 | 97 | 98 | 96 | 146 | 163 | 8 |
| zero | 494 | 0 | 0 | 0 | 0 | 0 | 390 |

### All arrow proposals

Each proposal counts once, including interrupted repeats. Repeats, previous failures and new endpoints overlap direction counts. A confirmed effect needs a linked edge view in a retained part.

| Group | Proposals | Requested | Reverse only | Same ID | Other or unclear | Retries | Earlier failure | New endpoint | Confirmed effect |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| arrows | 3304 | 1861 | 332 | 750 | 361 | 368 | 964 | 1198 | 2019 |
| existing/single | 510 | 392 | 39 | 77 | 2 | 38 | 67 | 1 | 405 |
| existing/multi | 1009 | 691 | 117 | 123 | 78 | 61 | 170 | 0 | 734 |
| mixed/single | 139 | 35 | 28 | 68 | 8 | 34 | 60 | 86 | 56 |
| mixed/multi | 723 | 402 | 77 | 193 | 51 | 94 | 312 | 254 | 435 |
| new/single | 55 | 23 | 6 | 14 | 12 | 7 | 15 | 52 | 27 |
| new/multi | 868 | 318 | 65 | 275 | 210 | 134 | 340 | 805 | 362 |
| zero | 113 | 0 | 0 | 33 | 80 | 16 | 29 | 0 | 0 |

### Final goal accounting

The last five columns partition the originally assigned arrows. An omission with both names present excludes reverse-only edges. Neither proposed means that no recorded unambiguous arrow proposal named this pair in either direction.

| Initial names / goals | Assigned | Neither proposed | Final hit | Reverse | Other miss | Missing name | Unobserved |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| all | 4148 | 1915 | 2003 | 165 | 974 | 941 | 65 |
| present/2/single | 533 | 92 | 404 | 27 | 91 | 0 | 11 |
| present/2/multi | 1643 | 546 | 986 | 92 | 543 | 3 | 19 |
| present/1 | 640 | 372 | 231 | 27 | 81 | 292 | 9 |
| present/0 | 1332 | 905 | 382 | 19 | 259 | 646 | 26 |

## paths118

The archive uses weights `e69dc4266147fb34d6ceeb9c70a959110f2a4bd53059b24aa50de6caf04629dd`. Of 2307 assignments, 2270 invoked the model and 2270 had a recorded board. There were 37 unobserved assignments and 0 observed assignments with unresolved trace links. 0 contained an incomplete decision outside the recorded calls.

| Start / goals | Assigned | Observed | No arrow proposal | All arrows | Complete | Unasked | Lost |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| all | 2307 | 2270 | 633 | 647 | 1014 | 668 | 1 |
| arrows | 1808 | 1776 | 197 | 647 | 585 | 618 | 1 |
| existing/single | 533 | 522 | 61 | 399 | 373 | 42 | 0 |
| existing/multi | 374 | 368 | 9 | 105 | 95 | 148 | 0 |
| mixed/single | 166 | 162 | 48 | 52 | 45 | 24 | 0 |
| mixed/multi | 272 | 270 | 19 | 45 | 43 | 96 | 0 |
| new/single | 76 | 75 | 27 | 28 | 21 | 34 | 0 |
| new/multi | 387 | 379 | 33 | 18 | 8 | 274 | 1 |
| zero | 499 | 494 | 436 | 0 | 429 | 50 | 0 |

“Existing” means all requested endpoints were on the initial board. “Mixed” means some were missing. “New” means all were absent. “Zero” contains the no-edit controls. Complete uses the original completeSemantic. Unasked changes and lost objects remain separate.

### First choice and first lookup

The three role columns show source only / both source and destination. An exact initial name requires the first action to be a lookup for one live label. The same lookup may be resolved differently by the tool. First lookup anywhere may follow earlier actions.

| Group | First action lookup | Exact initial name | Same lookup confirmed | First lookup anywhere | Its confirmed role | Prior failure | No lookup |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| arrows | 1028 | 573 / 130 | 617 / 139 | 1537 | 798 / 275 | 47 | 239 |
| existing/single | 456 | 366 / 0 | 389 / 0 | 467 | 398 / 0 | 3 | 55 |
| existing/multi | 351 | 161 / 112 | 175 / 119 | 362 | 182 / 123 | 2 | 6 |
| mixed/single | 62 | 23 / 0 | 28 / 0 | 133 | 61 / 0 | 2 | 29 |
| mixed/multi | 104 | 23 / 18 | 25 / 20 | 257 | 86 / 73 | 13 | 13 |
| new/single | 10 | 0 / 0 | 0 / 0 | 28 | 8 / 0 | 0 | 47 |
| new/multi | 45 | 0 / 0 | 0 / 0 | 290 | 63 / 79 | 27 | 89 |
| zero | 56 | 0 / 0 | 0 / 0 | 64 | 0 / 0 | 0 | 430 |

### After the first answer

A useful second hint names a destination of the first confirmed node on the immediately following lookup within that part. A confirmed pair uses both answers. The next column requires a requested arrow on the immediately following call. First proposal and first effect examine the first arrow anywhere. They need no preceding lookup. The counts are parallel observations. A later correction or an independent operation can increase them.

| Group | Observed | Second hint | Confirmed pair | Next proposal | First proposal | First effect | Complete |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| arrows | 1776 | 709 | 747 | 747 | 888 | 986 | 585 |
| existing/single | 522 | 363 | 381 | 381 | 386 | 398 | 373 |
| existing/multi | 368 | 208 | 224 | 224 | 231 | 249 | 95 |
| mixed/single | 162 | 9 | 10 | 10 | 36 | 51 | 45 |
| mixed/multi | 270 | 39 | 40 | 40 | 87 | 122 | 43 |
| new/single | 75 | 5 | 5 | 5 | 20 | 25 | 21 |
| new/multi | 379 | 85 | 87 | 87 | 128 | 141 | 8 |
| zero | 494 | 0 | 0 | 0 | 0 | 0 | 429 |

### All arrow proposals

Each proposal counts once, including interrupted repeats. Repeats, previous failures and new endpoints overlap direction counts. A confirmed effect needs a linked edge view in a retained part.

| Group | Proposals | Requested | Reverse only | Same ID | Other or unclear | Retries | Earlier failure | New endpoint | Confirmed effect |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| arrows | 3498 | 1778 | 325 | 943 | 452 | 466 | 1195 | 1249 | 1930 |
| existing/single | 509 | 389 | 40 | 72 | 8 | 36 | 71 | 1 | 401 |
| existing/multi | 1010 | 669 | 112 | 117 | 112 | 58 | 150 | 0 | 712 |
| mixed/single | 168 | 38 | 21 | 104 | 5 | 51 | 98 | 77 | 53 |
| mixed/multi | 767 | 366 | 84 | 259 | 58 | 128 | 393 | 225 | 410 |
| new/single | 66 | 21 | 7 | 18 | 20 | 9 | 21 | 62 | 28 |
| new/multi | 978 | 295 | 61 | 373 | 249 | 184 | 462 | 884 | 326 |
| zero | 91 | 0 | 0 | 42 | 49 | 21 | 44 | 0 | 0 |

### Final goal accounting

The last five columns partition the originally assigned arrows. An omission with both names present excludes reverse-only edges. Neither proposed means that no recorded unambiguous arrow proposal named this pair in either direction.

| Initial names / goals | Assigned | Neither proposed | Final hit | Reverse | Other miss | Missing name | Unobserved |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| all | 4148 | 2004 | 1919 | 160 | 962 | 1042 | 65 |
| present/2/single | 533 | 95 | 399 | 28 | 95 | 0 | 11 |
| present/2/multi | 1643 | 577 | 964 | 83 | 576 | 1 | 19 |
| present/1 | 640 | 402 | 204 | 25 | 79 | 323 | 9 |
| present/0 | 1332 | 930 | 352 | 24 | 212 | 718 | 26 |

## paths100 to paths118

The recorded source hashes agree.

Each cell shows gains / losses on paired observations. For unwanted edits, a gain means more unwanted edits.

| Group | Assigned | Paired | Exact initial source | Second hint | Confirmed pair | First proposal | First effect | Complete | Unwanted edits |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| arrows | 1808 | 1776 | +88 / −66 | +93 / −105 | +96 / −105 | +128 / −181 | +121 / −172 | +75 / −98 | +160 / −125 |
| existing/single | 533 | 522 | +27 / −37 | +31 / −36 | +31 / −35 | +31 / −36 | +28 / −34 | +28 / −32 | +21 / −13 |
| existing/multi | 374 | 368 | +43 / −18 | +32 / −33 | +33 / −33 | +32 / −39 | +29 / −34 | +19 / −29 | +48 / −30 |
| mixed/single | 166 | 162 | +6 / −4 | +1 / −0 | +2 / −0 | +10 / −9 | +8 / −13 | +8 / −13 | +3 / −7 |
| mixed/multi | 272 | 270 | +12 / −7 | +14 / −7 | +15 / −8 | +21 / −42 | +23 / −35 | +9 / −16 | +36 / −29 |
| new/single | 76 | 75 | +0 / −0 | +0 / −2 | +0 / −3 | +6 / −9 | +6 / −7 | +8 / −5 | +7 / −9 |
| new/multi | 387 | 379 | +0 / −0 | +15 / −27 | +15 / −26 | +28 / −46 | +27 / −49 | +3 / −3 | +45 / −37 |
| zero | 499 | 494 | +0 / −0 | +0 / −0 | +0 / −0 | +0 / −0 | +0 / −0 | +41 / −2 | +6 / −40 |

| Initial names / goals | Assigned | Paired | Proposed | Emitted | Hit | Reversed | Missing name |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| all | 4148 | 4083 | +239 / −320 | +239 / −325 | +241 / −325 | +69 / −74 | +205 / −104 |
| present/2/single | 533 | 522 | +31 / −35 | +28 / −33 | +28 / −33 | +12 / −11 | +0 / −0 |
| present/2/multi | 1643 | 1624 | +102 / −127 | +101 / −124 | +102 / −124 | +28 / −37 | +1 / −3 |
| present/1 | 640 | 631 | +27 / −59 | +30 / −58 | +31 / −58 | +12 / −14 | +51 / −20 |
| present/0 | 1332 | 1306 | +79 / −99 | +80 / −110 | +80 / −110 | +17 / −12 | +153 / −81 |

## Limits

This is an exploratory analysis of examples seen during development. A first lookup may serve another edit. A name can have both roles in a network. Matching a proposed pair does not reveal which mention or goal the model had in mind. The archive has no pre-action logits or predictions on counterfactual state. The reported board is the original proposed board before any browser consent response.
