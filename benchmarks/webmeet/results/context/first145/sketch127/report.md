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

## sketch127

The archive uses weights `03322cd3b0e11e3f9440052d2ac454914229269edccdb8f90f850bb758d1891b`. Of 2307 assignments, 2270 invoked the model and 2270 had a recorded board. There were 37 unobserved assignments and 0 observed assignments with unresolved trace links. 1 contained an incomplete decision outside the recorded calls.

| Start / goals | Assigned | Observed | No arrow proposal | All arrows | Complete | Unasked | Lost |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| all | 2307 | 2270 | 771 | 619 | 888 | 716 | 0 |
| arrows | 1808 | 1776 | 359 | 619 | 521 | 632 | 0 |
| existing/single | 533 | 522 | 159 | 323 | 286 | 47 | 0 |
| existing/multi | 374 | 368 | 43 | 119 | 94 | 134 | 0 |
| mixed/single | 166 | 162 | 74 | 60 | 52 | 33 | 0 |
| mixed/multi | 272 | 270 | 29 | 51 | 45 | 107 | 0 |
| new/single | 76 | 75 | 10 | 39 | 31 | 34 | 0 |
| new/multi | 387 | 379 | 44 | 27 | 13 | 277 | 0 |
| zero | 499 | 494 | 412 | 0 | 367 | 84 | 0 |

“Existing” means all requested endpoints were on the initial board. “Mixed” means some were missing. “New” means all were absent. “Zero” contains the no-edit controls. Complete uses the original completeSemantic. Unasked changes and lost objects remain separate.

### First choice and first lookup

The three role columns show source only / both source and destination. An exact initial name requires the first action to be a lookup for one live label. The same lookup may be resolved differently by the tool. First lookup anywhere may follow earlier actions.

| Group | First action lookup | Exact initial name | Same lookup confirmed | First lookup anywhere | Its confirmed role | Prior failure | No lookup |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| arrows | 718 | 434 / 87 | 472 / 96 | 1333 | 699 / 272 | 127 | 443 |
| existing/single | 344 | 283 / 0 | 303 / 0 | 374 | 322 / 0 | 21 | 148 |
| existing/multi | 275 | 130 / 76 | 147 / 84 | 330 | 170 / 107 | 42 | 38 |
| mixed/single | 27 | 7 / 0 | 8 / 0 | 105 | 55 / 0 | 2 | 57 |
| mixed/multi | 53 | 14 / 11 | 14 / 12 | 248 | 84 / 83 | 24 | 22 |
| new/single | 2 | 0 / 0 | 0 / 0 | 18 | 7 / 0 | 0 | 57 |
| new/multi | 17 | 0 / 0 | 0 / 0 | 258 | 61 / 82 | 38 | 121 |
| zero | 79 | 0 / 0 | 0 / 0 | 91 | 0 / 0 | 7 | 403 |

### After the first answer

A useful second hint names a destination of the first confirmed node on the immediately following lookup within that part. A confirmed pair uses both answers. The next column requires a requested arrow on the immediately following call. First proposal and first effect examine the first arrow anywhere. They need no preceding lookup. The counts are parallel observations. A later correction or an independent operation can increase them.

| Group | Observed | Second hint | Confirmed pair | Next proposal | First proposal | First effect | Complete |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| arrows | 1776 | 608 | 645 | 639 | 890 | 997 | 521 |
| existing/single | 522 | 287 | 306 | 303 | 309 | 322 | 286 |
| existing/multi | 368 | 207 | 221 | 218 | 235 | 249 | 94 |
| mixed/single | 162 | 9 | 10 | 10 | 40 | 58 | 52 |
| mixed/multi | 270 | 41 | 44 | 44 | 117 | 152 | 45 |
| new/single | 75 | 5 | 5 | 5 | 29 | 36 | 31 |
| new/multi | 379 | 59 | 59 | 59 | 160 | 180 | 13 |
| zero | 494 | 0 | 0 | 0 | 0 | 0 | 367 |

### All arrow proposals

Each proposal counts once, including interrupted repeats. Repeats, previous failures and new endpoints overlap direction counts. A confirmed effect needs a linked edge view in a retained part.

| Group | Proposals | Requested | Reverse only | Same ID | Other or unclear | Retries | Earlier failure | New endpoint | Confirmed effect |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| arrows | 3236 | 1813 | 407 | 480 | 536 | 234 | 822 | 1499 | 2003 |
| existing/single | 388 | 311 | 34 | 33 | 10 | 16 | 51 | 6 | 324 |
| existing/multi | 995 | 680 | 125 | 123 | 67 | 60 | 271 | 12 | 723 |
| mixed/single | 112 | 42 | 25 | 26 | 19 | 13 | 21 | 96 | 60 |
| mixed/multi | 669 | 387 | 88 | 116 | 78 | 57 | 241 | 319 | 436 |
| new/single | 80 | 31 | 13 | 13 | 23 | 6 | 11 | 80 | 39 |
| new/multi | 992 | 362 | 122 | 169 | 339 | 82 | 227 | 986 | 421 |
| zero | 111 | 0 | 0 | 34 | 77 | 16 | 36 | 4 | 0 |

### Final goal accounting

The last five columns partition the originally assigned arrows. An omission with both names present excludes reverse-only edges. Neither proposed means that no recorded unambiguous arrow proposal named this pair in either direction.

| Initial names / goals | Assigned | Neither proposed | Final hit | Reverse | Other miss | Missing name | Unobserved |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| all | 4148 | 1902 | 1980 | 203 | 1178 | 722 | 65 |
| present/2/single | 533 | 178 | 323 | 21 | 178 | 0 | 11 |
| present/2/multi | 1643 | 599 | 940 | 87 | 595 | 2 | 19 |
| present/1 | 640 | 341 | 261 | 29 | 127 | 214 | 9 |
| present/0 | 1332 | 784 | 456 | 66 | 278 | 506 | 26 |

## paths100 to sketch127

The recorded source hashes agree.

Each cell shows gains / losses on paired observations. For unwanted edits, a gain means more unwanted edits.

| Group | Assigned | Paired | Exact initial source | Second hint | Confirmed pair | First proposal | First effect | Complete | Unwanted edits |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| arrows | 1808 | 1776 | +60 / −220 | +119 / −232 | +123 / −234 | +231 / −282 | +226 / −266 | +129 / −216 | +225 / −176 |
| existing/single | 533 | 522 | +27 / −120 | +31 / −112 | +34 / −113 | +35 / −117 | +32 / −114 | +29 / −120 | +30 / −17 |
| existing/multi | 374 | 368 | +25 / −67 | +46 / −48 | +46 / −49 | +49 / −52 | +46 / −51 | +34 / −45 | +61 / −57 |
| mixed/single | 166 | 162 | +3 / −17 | +1 / −0 | +2 / −0 | +16 / −11 | +17 / −15 | +15 / −13 | +13 / −8 |
| mixed/multi | 272 | 270 | +5 / −16 | +21 / −12 | +22 / −11 | +53 / −44 | +47 / −29 | +22 / −27 | +49 / −31 |
| new/single | 76 | 75 | +0 / −0 | +2 / −4 | +2 / −5 | +14 / −8 | +16 / −6 | +20 / −7 | +14 / −16 |
| new/multi | 387 | 379 | +0 / −0 | +18 / −56 | +17 / −56 | +64 / −50 | +68 / −51 | +9 / −4 | +58 / −47 |
| zero | 499 | 494 | +0 / −0 | +0 / −0 | +0 / −0 | +0 / −0 | +0 / −0 | +16 / −39 | +32 / −32 |

| Initial names / goals | Assigned | Paired | Proposed | Emitted | Hit | Reversed | Missing name |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| all | 4148 | 4083 | +478 / −531 | +493 / −518 | +495 / −518 | +140 / −102 | +133 / −352 |
| present/2/single | 533 | 522 | +35 / −116 | +32 / −113 | +32 / −113 | +10 / −16 | +0 / −0 |
| present/2/multi | 1643 | 1624 | +169 / −214 | +165 / −212 | +166 / −212 | +54 / −59 | +2 / −3 |
| present/1 | 640 | 631 | +88 / −71 | +86 / −57 | +87 / −57 | +17 / −15 | +31 / −109 |
| present/0 | 1332 | 1306 | +186 / −130 | +210 / −136 | +210 / −136 | +59 / −12 | +100 / −240 |

## Limits

This is an exploratory analysis of examples seen during development. A first lookup may serve another edit. A name can have both roles in a network. Matching a proposed pair does not reveal which mention or goal the model had in mind. The archive has no pre-action logits or predictions on counterfactual state. The reported board is the original proposed board before any browser consent response.
