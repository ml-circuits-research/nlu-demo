# Matched name changes from paths100 to sketch127

## What changed

On the same 2,155 returned empty-board requests, wireVSS sketch127 produced **2,081 more requested names and 271 fewer unwanted nodes**. Of 8,745 requested titles, 2,484 stayed correct, 2,439 were gained, 358 were lost, and 3,464 were absent in both. The number of requests with exactly the desired name set rose from 96 to 279. An exact name set says nothing about the arrows, object sizes, layout, focus or clean completion.

Both runs used input4, joint93 and the same boundary92 projector. The declared policies differ only in stage, training schedule, sidecar and weights. All cases are previously visible development cases. The [original protocol](../sketch139/PROTOCOL.md) describes the openings and the [original coverage account](../sketch139/README.md) explains shared development themes. The [paired report](../../../results/context/titles154/paired/report.md), [source checks](../../../results/context/titles154/paired/summary.json), [observations](../../../results/context/titles154/paired/rows.jsonl.gz) and [matched changes](../../../results/context/titles154/paired-delta.json) are separate from the benchmark. The policy never sees the requested titles from this comparison.

One additional two-node assignment returned a board only for sketch127. Both requested names appeared there. Its absence in the paths100 run is counted as a runtime failure. It is excluded from the paired numbers. Across each arm's own returned requests, the totals are therefore 2,842 of 8,745 and 4,925 of 8,747. Another 48 missing messages and 11 failed readings are visible in both arms. Counting missing observations as failed labels would answer a different question.

## Which observations moved together?

The opportunity calculation first gives each non-retry draw-node attempt at most one distinct requested name. Then it restricts that ceiling to available candidates and to the actual parts containing those calls. Every step preserves the original predictions. A gain at an earlier step can increase a later gap simply by exposing more opportunities.

| Count on the same returned turns | paths100 | sketch127 | Contribution to change in final name hits |
| --- | ---: | ---: | ---: |
| Missing slots before considering candidate names | 3,407 | 1,987 | +1,420 |
| Additional loss from unavailable names | 31 | 80 | −49 |
| Additional loss from which parts have the slots | 215 | 283 | −68 |
| Choices short of the distinct local opportunity bound | 2,336 | 1,558 | +778 |
| Selected titles lost before the final state | 10 | 12 | −2 |
| Final titles without an exact raw draw-node choice | 96 | 98 | +2 |
| **Requested names on the final board** | **2,842** | **4,923** | **+2,081** |

These differences are an accounting identity. They do not isolate causal effects of supervised data, model capacity or splitting. A title chosen differently could change all later decisions. The corrected and lost titles balance in the aggregate change, even though individual requests both gained and lost through publication.

* In 647 earlier and 1,174 later turns, the actual attempts can cover all requested names in the parts where the calls occur. Of those, 156 earlier and 488 later turns actually select the full set as raw hints.
* Both arms attempt a creation in 1,893 turns. The first raw hint changes from an unwanted to a requested name in 589 of these, and the reverse happens in 82.
* The final board gains all requested names in 373 requests and loses that property in 21. Requiring no extra nodes reduces this to 212 gains and 29 losses. There are 1,615 fewer arrows blocked by missing names. The remaining arrow errors need their own directional analysis.
* Of 358 individual lost titles, 276 were locally available with a creation attempt but left unselected, 57 had attempts only elsewhere, and 23 had no draw-node attempt. One exact title was changed away and one was refused. A local slot can also be needed for another valid title.

## Where learning still matters

In sketch127, 3,822 observed requested titles are missing. The same whole literal disappears completely from the projected candidates for only one title. For 2,137 missing titles there is at least one local creation attempt with a different pointer. A further 878 have attempts only elsewhere, and 632 have no creation attempts. Only six returns show a single creation followed by an immediate stop at the end of the request.

**Learn title choice and the amount of remaining work together.** On the two-node cases, the later run still loses 191 potential direct hints to choice versus 95 to too few slots. On six-node cases, 800 are lost to too few slots and 470 to choice. In aggregate, more creation attempts accompany fewer unwanted nodes. An increase in terminal retries from 147 to 285 and repeated raw hints from 96 to 226 also calls for checking the actual prefix and resolving already-created identities during training.

The [role comparison](../../../results/context/titles154/paired-queries/summary.json) shows that sketch127 eventually realizes 230 of the 743 absent titles whose first exact query returned missing in paths100. Of those 230, 225 now have direct confirmed publication. Looking at failures in the reverse direction, 65 of the 512 corresponding sketch127 misses were correct in paths100. In the later run, of 513 first exact queries returning missing, only one title is created afterward. That one is in a later part. This is a reason to supervise the **difference between an existing reference and a new name** under the current board state. Automatic creation after a failed lookup would have no justification from these data.

The [case comparison](../../../results/context/titles154/paired-signals/summary.json) shows that lowercase title hits increase from 809 of 4,420 to 2,077 of 4,422, while mixed-case titles starting with an uppercase letter increase from 2,033 of 4,325 to 2,848 of 4,325. These are per-arm observed counts. The later policy still misses many lowercase names. Neither arm can measure protected quotes because this archive has no quote markers.

On the 2,155 paired returns, clean semantic completions rise from 48 to 129, with 95 gains and 14 losses. One additional completion occurs in the previously unobserved opening. These are inherited scores. The original report SHA-256 is `9fbd250e901349af0dde342eea4d6a7e7070c5050100d762a31c994d5fd32e90`.

## What might flatter the comparison

The population has a fixed empty initial board, no prior conversation and a known range of two to six new nodes. It includes broad exposure to the same themes in earlier training. The specific titles and diagrams above were inspected for development. Gains conditional on successfully attempted calls use only part of the population. Recovering a missing node can reveal a previously unmeasurable arrow mistake. A release decision still needs measured command, no-edit, follow-up and clean whole-board outcomes.
