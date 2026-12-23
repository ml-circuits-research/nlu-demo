# Where requested node names disappear

This offline audit covers the 2,215 previously visible sketch139 development assignments. The initial board is empty. Every requested name is retained, including unavailable observations. The original comparison scripts and scores are unchanged. A dash means unavailable.

## paths100

wireVSS input4 joint93, weight SHA-256 `32f9f36eaaa8ffaf6dcc1888560261f54a22dced18552aa6a6ed3c1babdfd7c7`. Compared with archived `report@paths100` score SHA-256 `9fbd250e901349af0dde342eea4d6a7e7070c5050100d762a31c994d5fd32e90`.

Out of 2215 assignments, 2155 have returned boards, 48 lack a message, 11 lack a reading and 1 failed during inference. Of 9007 requested names, 8745 have observations and 262 remain unknown.

### Observed name availability and outcomes

The whole reading is a counterfactual for split messages. Offered counts include legal constants. A local slot is an actual non-retry draw-node choice in a part offering the name. Several names can share a single opportunity, so local eligibility and successful selection have different denominators. Rows overlap. Width counts archived SOP entries. A quoted label can occupy one entry.

| Slice | Names | Observed | Whole literal | Offered | Local slot | Exact hint | On board | Missing |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| all | 9007 | 8745 | 8583 | 8582 | 6622 | 2756 | 2842 | 5903 |
| nodes/2 | 860 | 844 | 830 | 830 | 693 | 318 | 331 | 513 |
| nodes/3 | 1239 | 1206 | 1189 | 1189 | 948 | 404 | 417 | 789 |
| nodes/4 | 1772 | 1728 | 1692 | 1692 | 1301 | 549 | 559 | 1169 |
| nodes/5 | 2190 | 2135 | 2093 | 2092 | 1595 | 618 | 637 | 1498 |
| nodes/6 | 2946 | 2832 | 2779 | 2779 | 2085 | 867 | 898 | 1934 |
| ordinal/1 | 2215 | 2155 | 2131 | 2131 | 1826 | 750 | 775 | 1380 |
| ordinal/2 | 2215 | 2155 | 2124 | 2124 | 1709 | 764 | 786 | 1369 |
| ordinal/3 | 1785 | 1733 | 1702 | 1702 | 1290 | 550 | 565 | 1168 |
| ordinal/4 | 1372 | 1331 | 1295 | 1294 | 934 | 367 | 379 | 952 |
| ordinal/5 | 929 | 899 | 868 | 868 | 581 | 216 | 223 | 676 |
| ordinal/6 | 491 | 472 | 463 | 463 | 282 | 109 | 114 | 358 |
| width/1 | 3319 | 3318 | 3318 | 3318 | 2605 | 1027 | 1023 | 2295 |
| width/2 | 4829 | 4828 | 4747 | 4746 | 3579 | 1417 | 1485 | 3343 |
| width/3 | 363 | 363 | 344 | 344 | 289 | 197 | 218 | 145 |
| width/4 | 6 | 6 | 6 | 6 | 5 | 4 | 5 | 1 |
| width/absent | 62 | 62 | 0 | 0 | 0 | 0 | 0 | 62 |
| width/unknown | 260 | — | — | — | — | — | — | — |
| width/varied | 168 | 168 | 168 | 168 | 144 | 111 | 111 | 57 |
| mention/absent | 62 | 62 | 0 | 0 | 0 | 0 | 0 | 62 |
| mention/once | 5107 | 5106 | 5025 | 5024 | 3811 | 1422 | 1456 | 3650 |
| mention/repeat | 3578 | 3577 | 3558 | 3558 | 2811 | 1334 | 1386 | 2191 |
| mention/unknown | 260 | — | — | — | — | — | — | — |
| view/intact | 4007 | 4007 | 3927 | 3927 | 3797 | 1509 | 1557 | 2450 |
| view/projected | 4738 | 4738 | 4656 | 4655 | 2825 | 1247 | 1285 | 3453 |
| teacher/false | 1002 | 742 | 580 | 580 | 471 | 163 | 165 | 577 |
| teacher/true | 8005 | 8003 | 8003 | 8002 | 6151 | 2593 | 2677 | 5326 |

The final board contains 2842 requested names, 2608 other nodes and 0 duplicate requested names. Missing names affect 5792 arrows, including 3341 with both names missing. 164 observed drawings include every requested name, and 96 have exactly the target node names. Edge direction and unrelated edits are separate checks.

### Exclusive paths

| Landed or missing | Path | Names |
| --- | ---: | ---: |
| Final hit | direct | 2692 |
| Final hit | correctedToName | 150 |
| Missing | otherNameSelected | 3769 |
| Missing | callsElsewhere | 1130 |
| Missing | noCreateCall | 830 |
| Missing | noWholeLiteral | 100 |
| Missing | noExactSpelling | 62 |
| Missing | changedAway | 6 |
| Missing | removedOrRenamed | 3 |
| Missing | refused | 2 |
| Missing | lostOnSplit | 1 |

An exact selected name is missing on 10 goals. A further 96 reached the board without an exact draw-node choice. A rejected request can concern a name that was already created. Refusals alone do not count as a missing name.

### Distinct direct-copy opportunity bound

This fixed-call calculation covers 2155 turns. The last five columns partition requested names in these turns. Each attempt can supply at most one distinct name. The first losses are charged to too few attempts per turn, then missing candidates, then availability in different parts. The remaining gap concerns which name was actually chosen. Tool corrections and other publishers occur outside the bound.

| Slice | Turns | Names | Too few slots | No candidate | Part placement | Choice gap | Chosen |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| all | 2155 | 8745 | 3407 | 31 | 215 | 2336 | 2756 |
| nodes/2 | 422 | 844 | 150 | 8 | 30 | 338 | 318 |
| nodes/3 | 402 | 1206 | 374 | 7 | 36 | 385 | 404 |
| nodes/4 | 432 | 1728 | 658 | 7 | 42 | 472 | 549 |
| nodes/5 | 427 | 2135 | 904 | 5 | 53 | 555 | 618 |
| nodes/6 | 472 | 2832 | 1321 | 4 | 54 | 586 | 867 |
| view/intact | 1061 | 4007 | 1123 | 22 | 0 | 1353 | 1509 |
| view/projected | 1094 | 4738 | 2284 | 9 | 215 | 983 | 1247 |

### Proposed names and editor receipts

The policy selected 5609 non-retry draw-node calls. 2846 pointed at a requested label, 2763 at other labels and 0 could not be identified. 96 calls reused an earlier name hint. 154 attempts were refused. 147 immediate terminal retries are separate. 214 retained calls produced a different label from the raw hint.

| Hint and result | Calls |
| --- | ---: |
| other -> foreign | 2603 |
| requested -> asSelected | 2694 |
| requested -> refused | 145 |
| other -> differentRequested | 151 |
| other -> refused | 9 |
| requested -> foreign | 7 |

Among other hints, 660 occur strictly inside a requested span, 685 strictly contain one, 175 cross a boundary and 1278 have no overlap. An alternative can have several occurrences or overlap several requested names. These groups do not establish which name the policy intended.

### Stops and incomplete requests

| Slice | Observed | No create | One create | One then STOP | Too few | No names | Some | All | Exact set |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| all | 2155 | 213 | 251 | 41 | 1446 | 735 | 1256 | 164 | 96 |
| nodes/2 | 422 | 44 | 62 | 24 | 106 | 185 | 143 | 94 | 62 |
| nodes/3 | 402 | 45 | 42 | 4 | 242 | 157 | 207 | 38 | 21 |
| nodes/4 | 432 | 44 | 52 | 5 | 320 | 154 | 255 | 23 | 7 |
| nodes/5 | 427 | 35 | 53 | 6 | 353 | 138 | 283 | 6 | 3 |
| nodes/6 | 472 | 45 | 42 | 2 | 425 | 101 | 368 | 3 | 3 |
| view/intact | 1061 | 45 | 46 | 41 | 596 | 300 | 647 | 114 | 67 |
| view/projected | 1094 | 168 | 205 | 0 | 850 | 435 | 609 | 50 | 29 |

One then STOP requires exactly one draw-node attempt in the request and an immediate terminal signature after its accepted result in the last part. On 143 turns at least one part stopped immediately after one creation while a different local name was still missing. The last part stopped normally in 1747 turns and all parts stopped normally in 1518. These observations do not prove a particular cause for stopping.

### Additional inspection after the initial tally

The first draw-node choice was outside the requested set in 1194 turns. In 1090 of them that part offered a requested name. For 859 missing names, an exact pointer was used in a draw-find query. The first such lookup preceded any confirmed publication of the name in 859 cases. All figures come from typed calls. A lookup does not prove an intended creation.

| First lookup status on a missing name | Names |
| --- | ---: |
| missing | 743 |
| ambiguous | 18 |
| found | 98 |

Unknown projections affect 0 turns. Other trace uncertainties affect 0 turns. Reported output names are still measured on all observed boards.

## sketch127

wireVSS input4 joint93, weight SHA-256 `03322cd3b0e11e3f9440052d2ac454914229269edccdb8f90f850bb758d1891b`. Compared with archived `report@sketch127` score SHA-256 `9fbd250e901349af0dde342eea4d6a7e7070c5050100d762a31c994d5fd32e90`.

Out of 2215 assignments, 2156 have returned boards, 48 lack a message, 11 lack a reading and 0 failed during inference. Of 9007 requested names, 8747 have observations and 260 remain unknown.

### Observed name availability and outcomes

The whole reading is a counterfactual for split messages. Offered counts include legal constants. A local slot is an actual non-retry draw-node choice in a part offering the name. Several names can share a single opportunity, so local eligibility and successful selection have different denominators. Rows overlap. Width counts archived SOP entries. A quoted label can occupy one entry.

| Slice | Names | Observed | Whole literal | Offered | Local slot | Exact hint | On board | Missing |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| all | 9007 | 8747 | 8585 | 8584 | 7073 | 4839 | 4925 | 3822 |
| nodes/2 | 860 | 846 | 832 | 832 | 727 | 526 | 539 | 307 |
| nodes/3 | 1239 | 1206 | 1189 | 1189 | 1017 | 735 | 748 | 458 |
| nodes/4 | 1772 | 1728 | 1692 | 1692 | 1427 | 1003 | 1014 | 714 |
| nodes/5 | 2190 | 2135 | 2093 | 2092 | 1690 | 1117 | 1135 | 1000 |
| nodes/6 | 2946 | 2832 | 2779 | 2779 | 2212 | 1458 | 1489 | 1343 |
| ordinal/1 | 2215 | 2156 | 2132 | 2132 | 1899 | 1312 | 1334 | 822 |
| ordinal/2 | 2215 | 2156 | 2125 | 2125 | 1800 | 1330 | 1354 | 802 |
| ordinal/3 | 1785 | 1733 | 1702 | 1702 | 1394 | 942 | 955 | 778 |
| ordinal/4 | 1372 | 1331 | 1295 | 1294 | 1021 | 665 | 677 | 654 |
| ordinal/5 | 929 | 899 | 868 | 868 | 642 | 401 | 409 | 490 |
| ordinal/6 | 491 | 472 | 463 | 463 | 317 | 189 | 196 | 276 |
| width/1 | 3319 | 3319 | 3319 | 3319 | 2781 | 2017 | 2013 | 1306 |
| width/2 | 4829 | 4829 | 4748 | 4747 | 3852 | 2509 | 2564 | 2265 |
| width/3 | 363 | 363 | 344 | 344 | 291 | 196 | 226 | 137 |
| width/4 | 6 | 6 | 6 | 6 | 5 | 2 | 5 | 1 |
| width/absent | 62 | 62 | 0 | 0 | 0 | 0 | 0 | 62 |
| width/unknown | 260 | — | — | — | — | — | — | — |
| width/varied | 168 | 168 | 168 | 168 | 144 | 115 | 117 | 51 |
| mention/absent | 62 | 62 | 0 | 0 | 0 | 0 | 0 | 62 |
| mention/once | 5107 | 5107 | 5026 | 5025 | 4098 | 2735 | 2772 | 2335 |
| mention/repeat | 3578 | 3578 | 3559 | 3559 | 2975 | 2104 | 2153 | 1425 |
| mention/unknown | 260 | — | — | — | — | — | — | — |
| view/intact | 4009 | 4009 | 3929 | 3929 | 3893 | 2887 | 2922 | 1087 |
| view/projected | 4738 | 4738 | 4656 | 4655 | 3180 | 1952 | 2003 | 2735 |
| teacher/false | 1002 | 742 | 580 | 580 | 476 | 323 | 322 | 420 |
| teacher/true | 8005 | 8005 | 8005 | 8004 | 6597 | 4516 | 4603 | 3402 |

The final board contains 4925 requested names, 2337 other nodes and 0 duplicate requested names. Missing names affect 4177 arrows, including 1687 with both names missing. 517 observed drawings include every requested name, and 280 have exactly the target node names. Edge direction and unrelated edits are separate checks.

### Exclusive paths

| Landed or missing | Path | Names |
| --- | ---: | ---: |
| Final hit | direct | 4753 |
| Final hit | correctedToName | 171 |
| Final hit | renamedToName | 1 |
| Missing | otherNameSelected | 2137 |
| Missing | callsElsewhere | 878 |
| Missing | noCreateCall | 632 |
| Missing | noWholeLiteral | 100 |
| Missing | noExactSpelling | 62 |
| Missing | changedAway | 8 |
| Missing | removedOrRenamed | 2 |
| Missing | refused | 2 |
| Missing | lostOnSplit | 1 |

An exact selected name is missing on 12 goals. A further 98 reached the board without an exact draw-node choice. A rejected request can concern a name that was already created. Refusals alone do not count as a missing name.

### Distinct direct-copy opportunity bound

This fixed-call calculation covers 2156 turns. The last five columns partition requested names in these turns. Each attempt can supply at most one distinct name. The first losses are charged to too few attempts per turn, then missing candidates, then availability in different parts. The remaining gap concerns which name was actually chosen. Tool corrections and other publishers occur outside the bound.

| Slice | Turns | Names | Too few slots | No candidate | Part placement | Choice gap | Chosen |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| all | 2156 | 8747 | 1987 | 80 | 283 | 1558 | 4839 |
| nodes/2 | 423 | 846 | 95 | 10 | 24 | 191 | 526 |
| nodes/3 | 402 | 1206 | 198 | 10 | 43 | 220 | 735 |
| nodes/4 | 432 | 1728 | 359 | 21 | 56 | 289 | 1003 |
| nodes/5 | 427 | 2135 | 535 | 20 | 75 | 388 | 1117 |
| nodes/6 | 472 | 2832 | 800 | 19 | 85 | 470 | 1458 |
| view/intact | 1062 | 4009 | 255 | 56 | 0 | 811 | 2887 |
| view/projected | 1094 | 4738 | 1732 | 24 | 283 | 747 | 1952 |

### Proposed names and editor receipts

The policy selected 7574 non-retry draw-node calls. 5047 pointed at a requested label, 2527 at other labels and 0 could not be identified. 226 calls reused an earlier name hint. 311 attempts were refused. 285 immediate terminal retries are separate. 197 retained calls produced a different label from the raw hint.

| Hint and result | Calls |
| --- | ---: |
| requested -> asSelected | 4755 |
| other -> foreign | 2329 |
| other -> refused | 27 |
| requested -> refused | 284 |
| other -> differentRequested | 171 |
| requested -> foreign | 8 |

Among other hints, 1209 occur strictly inside a requested span, 280 strictly contain one, 92 cross a boundary and 962 have no overlap. An alternative can have several occurrences or overlap several requested names. These groups do not establish which name the policy intended.

### Stops and incomplete requests

| Slice | Observed | No create | One create | One then STOP | Too few | No names | Some | All | Exact set |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| all | 2156 | 163 | 142 | 6 | 840 | 319 | 1320 | 517 | 280 |
| nodes/2 | 423 | 35 | 25 | 5 | 60 | 81 | 145 | 197 | 138 |
| nodes/3 | 402 | 32 | 26 | 0 | 108 | 59 | 208 | 135 | 66 |
| nodes/4 | 432 | 32 | 24 | 1 | 180 | 53 | 278 | 101 | 33 |
| nodes/5 | 427 | 31 | 35 | 0 | 204 | 61 | 324 | 42 | 9 |
| nodes/6 | 472 | 33 | 32 | 0 | 288 | 65 | 365 | 42 | 34 |
| view/intact | 1062 | 15 | 9 | 5 | 179 | 44 | 630 | 388 | 211 |
| view/projected | 1094 | 148 | 133 | 1 | 661 | 275 | 690 | 129 | 69 |

One then STOP requires exactly one draw-node attempt in the request and an immediate terminal signature after its accepted result in the last part. On 54 turns at least one part stopped immediately after one creation while a different local name was still missing. The last part stopped normally in 1707 turns and all parts stopped normally in 1513. These observations do not prove a particular cause for stopping.

### Additional inspection after the initial tally

The first draw-node choice was outside the requested set in 705 turns. In 589 of them that part offered a requested name. For 579 missing names, an exact pointer was used in a draw-find query. The first such lookup preceded any confirmed publication of the name in 578 cases. All figures come from typed calls. A lookup does not prove an intended creation.

| First lookup status on a missing name | Names |
| --- | ---: |
| missing | 512 |
| ambiguous | 11 |
| found | 56 |

Unknown projections affect 0 turns. Other trace uncertainties affect 0 turns. Reported output names are still measured on all observed boards.

## paths100 compared with sketch127

The arms differ on 0 referenced source files, 0 runner files and 0 other policy settings. A source difference limits attribution. The net change on jointly observed names is 2081.

| Slice | Paired names | Kept | New hits | Lost | Neither | Exact hint delta | Local offer delta |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| all | 8745 | 2484 | 2439 | 358 | 3464 | 2081 | 449 |
| nodes/2 | 844 | 308 | 229 | 23 | 284 | 206 | 32 |
| nodes/3 | 1206 | 370 | 378 | 47 | 411 | 331 | 69 |
| nodes/4 | 1728 | 519 | 495 | 40 | 674 | 454 | 126 |
| nodes/5 | 2135 | 539 | 596 | 98 | 902 | 499 | 95 |
| nodes/6 | 2832 | 748 | 741 | 150 | 1193 | 591 | 127 |
| ordinal/1 | 2155 | 706 | 627 | 69 | 753 | 561 | 72 |
| ordinal/2 | 2155 | 704 | 649 | 82 | 720 | 565 | 90 |
| ordinal/3 | 1733 | 478 | 477 | 87 | 691 | 392 | 104 |
| ordinal/4 | 1331 | 317 | 360 | 62 | 592 | 298 | 87 |
| ordinal/5 | 899 | 190 | 219 | 33 | 457 | 185 | 61 |
| ordinal/6 | 472 | 89 | 107 | 25 | 251 | 80 | 35 |
| mention/absent | 62 | 0 | 0 | 0 | 62 | 0 | 0 |
| mention/once | 5106 | 1288 | 1483 | 168 | 2167 | 1312 | 286 |
| mention/repeat | 3577 | 1196 | 956 | 190 | 1235 | 769 | 163 |
| mention/unknown | — | 0 | 0 | 0 | 0 | 0 | 0 |

## What might flatter these results

The development examples were inspected. Exact spelling can miss paraphrases and different case. A fixed-call opportunity bound cannot predict how a changed call would affect later decisions. The assignment order need not be the only valid creation order. Repeated names, shared graph endpoints, message length and longer labels can vary together. Comparing intact and split groups is descriptive. Initial states and actual routes were never exchanged.

See summary.json and rows.jsonl.gz for the full tables, source hashes and underlying observations. The frozen protocol SHA-256 is `a46e5350ee7a195335d8e3f0b7c45cedf05fd74e8250a5ae3383adec96cd0d25`.
