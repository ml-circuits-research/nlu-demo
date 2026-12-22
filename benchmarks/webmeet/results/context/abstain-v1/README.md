# Development comparison for abstain-v1

One identical continuation of the interleaved checkpoint per arm. The revised training coefficients emphasize verified empty answers and exclude only known unsupported axes from the unlabelled alternatives during training.

Same visible 108 visitor assignments. The first question is supplied. The policy has to close each question, score the reply and ask again. The question tool is constrained to the scheduled bank entry for coverage. A blocked reply remains in the denominator. Each model decides its own operations, arguments and stopping point.

## Per-reply direction and state

Correct direction on the requested dimension, at the first reply and across all five replies. Scored includes neutral estimates. Majority is a constant training majority per dimension on the same scored subset. Final counts correct directions still present in the profile at the fifth slot on committed turns. Unlabelled extra scores are not graded.

| Policy | First / 108 | Right / 540 | Scored | Majority | Missing | Blocked | Extra | Final / 540 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [wireVSS-interleaved-copied](../interleaved-v1/visitors/wireVSS-interleaved-copied.jsonl) | 47 | 229 | 403 | 201 | 63 | 74 | 912 | 216 |
| [wireVSS-control16-copied](../abstain-v1/visitors/wireVSS-control16-copied.jsonl) | 57 | 287 | 496 | 246 | 35 | 9 | 540 | 256 |
| [wireVSS-abstain16-copied](../abstain-v1/visitors/wireVSS-abstain16-copied.jsonl) | 48 | 248 | 443 | 221 | 84 | 13 | 643 | 249 |
| [toolVSS-interleaved-sum](../interleaved-v1/visitors/toolVSS-interleaved-sum.jsonl) | 58 | 282 | 508 | 253 | 26 | 6 | 192 | 259 |
| [toolVSS-control16-sum](../abstain-v1/visitors/toolVSS-control16-sum.jsonl) | 61 | 281 | 499 | 246 | 35 | 6 | 117 | 269 |
| [toolVSS-abstain16-sum](../abstain-v1/visitors/toolVSS-abstain16-sum.jsonl) | 41 | 208 | 367 | 183 | 167 | 6 | 37 | 207 |

## Interaction and controls

Finished counts interviews whose fifth reply committed. Asked counts follow-up questions, including any asked after the last reply. Draw and stored facts use a separate continuity test without a pending profile question. Stored facts do not measure knowledge.

| Policy | Finished / 108 | Asked | Rejected | Paired questions / 32 | Draw / 32 | Stored / 141 |
|---|---:|---:|---:|---:|---:|---:|
| [wireVSS-interleaved-copied](../interleaved-v1/continuity/wireVSS-interleaved-copied.jsonl) | 74 | 432 | 32 | [18](../interleaved-v1/questions/wireVSS-interleaved-copied.json) | 32 | 72 |
| [wireVSS-control16-copied](../abstain-v1/continuity/wireVSS-control16-copied.jsonl) | 104 | 527 | 1 | [15](../abstain-v1/questions/wireVSS-control16-copied.json) | 31 | 66 |
| [wireVSS-abstain16-copied](../abstain-v1/continuity/wireVSS-abstain16-copied.jsonl) | 103 | 522 | 1 | [13](../abstain-v1/questions/wireVSS-abstain16-copied.json) | 31 | 65 |
| [toolVSS-interleaved-sum](../interleaved-v1/continuity/toolVSS-interleaved-sum.jsonl) | 106 | 532 | 0 | [4](../interleaved-v1/questions/toolVSS-interleaved-sum.json) | 31 | 84 |
| [toolVSS-control16-sum](../abstain-v1/continuity/toolVSS-control16-sum.jsonl) | 106 | 532 | 0 | [3](../abstain-v1/questions/toolVSS-control16-sum.json) | 31 | 88 |
| [toolVSS-abstain16-sum](../abstain-v1/continuity/toolVSS-abstain16-sum.jsonl) | 106 | 532 | 0 | [1](../abstain-v1/questions/toolVSS-abstain16-sum.json) | 31 | 88 |

[Recount](report.json) includes paired differences relative to the first row of each model family on jointly scored and scheduled replies. Intervals use 10,000 resamples of whole visitors with seed 731. The same examples are reused in development. Neither choosing a smaller scored subset nor asking more questions alone establishes that profiles are more accurate.
