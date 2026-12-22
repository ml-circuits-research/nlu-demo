# Development comparison for return-v1

Pair every training reply with a different draw-only message on a prepared board. Both arms see the same extra drawing turns with their questions open. Only after sees the repeated answer in the state produced by that command.

Same visible 108 visitor assignments. The first question is supplied. The policy has to close each question, score the reply and ask again. The question tool is constrained to the scheduled bank entry for coverage. A blocked reply remains in the denominator. Each model decides its own operations, arguments and stopping point.

## Per-reply direction and state

Correct direction on the requested dimension, at the first reply and across all five replies. Scored includes neutral estimates. Majority is a constant training majority per dimension on the same scored subset. Final counts correct directions still present in the profile at the fifth slot on committed turns. Unlabelled extra scores are not graded.

| Policy | First / 108 | Right / 540 | Scored | Majority | Missing | Blocked | Extra | Final / 540 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [wireVSS-before-copied](../return-v1/visitors/wireVSS-before-copied.jsonl) | 59 | 228 | 382 | 196 | 74 | 84 | 582 | 216 |
| [wireVSS-after-copied](../return-v1/visitors/wireVSS-after-copied.jsonl) | 46 | 212 | 388 | 191 | 85 | 67 | 533 | 207 |
| [toolVSS-before-sum](../return-v1/visitors/toolVSS-before-sum.jsonl) | 58 | 244 | 416 | 196 | 71 | 53 | 203 | 226 |
| [toolVSS-after-sum](../return-v1/visitors/toolVSS-after-sum.jsonl) | 55 | 248 | 435 | 216 | 74 | 31 | 141 | 236 |

## Interaction and controls

Finished counts interviews whose fifth reply committed. Asked counts follow-up questions, including any asked after the last reply. Draw and stored facts use a separate continuity test without a pending profile question. Stored facts do not measure knowledge.

| Policy | Finished / 108 | Asked | Rejected | Paired questions / 32 | Draw / 32 | Stored / 141 |
|---|---:|---:|---:|---:|---:|---:|
| [wireVSS-before-copied](../return-v1/continuity/wireVSS-before-copied.jsonl) | 73 | 421 | 29 | [12](../return-v1/questions/wireVSS-before-copied.json) | 32 | 55 |
| [wireVSS-after-copied](../return-v1/continuity/wireVSS-after-copied.jsonl) | 72 | 436 | 30 | [12](../return-v1/questions/wireVSS-after-copied.json) | 31 | 50 |
| [toolVSS-before-sum](../return-v1/continuity/toolVSS-before-sum.jsonl) | 85 | 463 | 16 | [1](../return-v1/questions/toolVSS-before-sum.json) | 32 | 56 |
| [toolVSS-after-sum](../return-v1/continuity/toolVSS-after-sum.jsonl) | 95 | 494 | 9 | [1](../return-v1/questions/toolVSS-after-sum.json) | 32 | 55 |

[Recount](report.json) includes paired differences relative to the first row of each model family on jointly scored and scheduled replies. Intervals use 10,000 resamples of whole visitors with seed 731. The same examples are reused in development. Neither choosing a smaller scored subset nor asking more questions alone establishes that profiles are more accurate.
