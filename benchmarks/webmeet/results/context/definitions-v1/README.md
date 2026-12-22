# Development comparison for definitions-v1

Read-only experimental memory with zero, the pending, or all dimensions defined. The three policies share a split context, position budget, microbatch schedule and initialization. No definition arm is eligible for the public demo.

Same visible 108 visitor assignments. The first question is supplied. The policy has to close each question, score the reply and ask again. The question tool is constrained to the scheduled bank entry for coverage. A blocked reply remains in the denominator. Each model decides its own operations, arguments and stopping point.

## Per-reply direction and state

Correct direction on the requested dimension, at the first reply and across all five replies. Scored includes neutral estimates. Majority is a constant training majority per dimension on the same scored subset. Final counts correct directions still present in the profile at the fifth slot on committed turns. Unlabelled extra scores are not graded.

| Policy | First / 108 | Right / 540 | Scored | Majority | Missing | Blocked | Extra | Final / 540 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [wireVSS-defnone-split](../definitions-v1/visitors/wireVSS-defnone-split.jsonl) | 45 | 207 | 413 | 208 | 41 | 86 | 316 | 179 |
| [wireVSS-defasked-split](../definitions-v1/visitors/wireVSS-defasked-split.jsonl) | 25 | 80 | 164 | 86 | 94 | 282 | 50 | 77 |
| [wireVSS-defall-split](../definitions-v1/visitors/wireVSS-defall-split.jsonl) | 41 | 131 | 248 | 120 | 85 | 207 | 293 | 117 |

## Interaction and controls

Finished counts interviews whose fifth reply committed. Asked counts follow-up questions, including any asked after the last reply. Draw and stored facts use a separate continuity test without a pending profile question. Stored facts do not measure knowledge.

| Policy | Finished / 108 | Asked | Rejected | Paired questions / 32 | Draw / 32 | Stored / 141 |
|---|---:|---:|---:|---:|---:|---:|
| [wireVSS-defnone-split](../definitions-v1/continuity/wireVSS-defnone-split.jsonl) | 75 | 421 | 31 | [9](../definitions-v1/questions/wireVSS-defnone-split.json) | 32 | 41 |
| [wireVSS-defasked-split](../definitions-v1/continuity/wireVSS-defasked-split.jsonl) | 15 | 165 | 91 | [11](../definitions-v1/questions/wireVSS-defasked-split.json) | 32 | 65 |
| [wireVSS-defall-split](../definitions-v1/continuity/wireVSS-defall-split.jsonl) | 25 | 250 | 82 | [9](../definitions-v1/questions/wireVSS-defall-split.json) | 32 | 81 |

[Recount](report.json) includes paired differences relative to the first row of each model family on jointly scored and scheduled replies. Intervals use 10,000 resamples of whole visitors with seed 731. The same examples are reused in development. Neither choosing a smaller scored subset nor asking more questions alone establishes that profiles are more accurate.
