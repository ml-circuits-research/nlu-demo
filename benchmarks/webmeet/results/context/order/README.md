# Does the order of object wires affect an edit?

On 32 visible development requests, changing the order altered at least one predicted call for **8 requests** with the released wireVSS and **6** with the fitted wireVSS. The released toolVSS made the same calls under all three orders. Its accuracy was 7 of 32 throughout.

| Editor | Correct, original | Correct, reversed | Correct, rotated | Same calls as original, reversed | Same calls as original, rotated |
| --- | ---: | ---: | ---: | ---: | ---: |
| toolVSS 256 | 7 | 7 | 7 | 32 | 32 |
| wireVSS 256 | 12 | 13 | 12 | 25 | 27 |
| wireVSS 4096 fitted | 14 | 14 | 14 | 28 | 27 |

Every column counts requests out of 32. The counts for identical scene changes matched those for identical calls, including arguments. Only one result switched between correct and incorrect. Reversing the blocks let wireVSS 256 recolour Queue correctly in `ctx-021`. The other changes were between unsuccessful outcomes. This small sample covers four-node boards only.

## Method

The [registered plan](registration.json) fixes the reader, editors, cases and scoring. Pworker job `gpu-1400ef69ca0e` ran [the diagnostic](../../../scripts/context/order.mjs) with one public rVSS reading per [prompt](../../../cases/context/paired.jsonl). Each editor evaluated all three orders with fresh sessions, the 66-operation menu and a 12-call limit.

Only the order of four handle and view pairs changed at the encoder input. The orders were 1234, 4321 and 2341. Assertions checked identical wires and references, fixed revision and non-object wires, and the original encoding against the standard editor. The executor retained its original board, IDs and coordinates. Grading required the exact requested edit with no other scene change. Rejected transactions counted as failures.

[All 288 predictions](trials.jsonl) include the proposed calls, execution errors and board changes. [Pairwise counts](summary.jsonl) include losses and gains for every comparison. A separate recount matched all 96 original-order results to the short boards in the [paired context runs](../paired/).
