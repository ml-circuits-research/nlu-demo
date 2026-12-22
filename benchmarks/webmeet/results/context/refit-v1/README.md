# Development comparison for refit-v1

Freeze the original interleaved weights and fit the existing current-value projection on 892 approved scores for the requested dimension. Every argument uses that projection.

Same visible 108 visitor assignments. The first question is supplied. The policy has to close each question, score the reply and ask again. The question tool is constrained to the scheduled bank entry for coverage. A blocked reply remains in the denominator. Each model decides its own operations, arguments and stopping point.

## Per-reply direction and state

Correct direction on the requested dimension, at the first reply and across all five replies. Scored includes neutral estimates. Majority is a constant training majority per dimension on the same scored subset. Final counts correct directions still present in the profile at the fifth slot on committed turns. Unlabelled extra scores are not graded.

| Policy | First / 108 | Right / 540 | Scored | Majority | Missing | Blocked | Extra | Final / 540 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [wireVSS-interleaved-copied](../interleaved-v1/visitors/wireVSS-interleaved-copied.jsonl) | 47 | 229 | 403 | 201 | 63 | 74 | 912 | 216 |
| [wireVSS-refit16-copied](../refit-v1/visitors/wireVSS-refit16-copied.jsonl) | 52 | 273 | 420 | 212 | 53 | 67 | 974 | 242 |
| [toolVSS-interleaved-sum](../interleaved-v1/visitors/toolVSS-interleaved-sum.jsonl) | 58 | 282 | 508 | 253 | 26 | 6 | 192 | 259 |
| [toolVSS-refit16-sum](../refit-v1/visitors/toolVSS-refit16-sum.jsonl) | 66 | 301 | 499 | 248 | 35 | 6 | 198 | 291 |

## Interaction and controls

Finished counts interviews whose fifth reply committed. Asked counts follow-up questions, including any asked after the last reply. Draw and stored facts use a separate continuity test without a pending profile question. Stored facts do not measure knowledge.

| Policy | Finished / 108 | Asked | Rejected | Paired questions / 32 | Draw / 32 | Stored / 141 |
|---|---:|---:|---:|---:|---:|---:|
| [wireVSS-interleaved-copied](../interleaved-v1/continuity/wireVSS-interleaved-copied.jsonl) | 74 | 432 | 32 | [18](../interleaved-v1/questions/wireVSS-interleaved-copied.json) | 32 | 72 |
| [wireVSS-refit16-copied](../refit-v1/continuity/wireVSS-refit16-copied.jsonl) | 82 | 447 | 24 | [17](../refit-v1/questions/wireVSS-refit16-copied.json) | 32 | 64 |
| [toolVSS-interleaved-sum](../interleaved-v1/continuity/toolVSS-interleaved-sum.jsonl) | 106 | 532 | 0 | [4](../interleaved-v1/questions/toolVSS-interleaved-sum.json) | 31 | 84 |
| [toolVSS-refit16-sum](../refit-v1/continuity/toolVSS-refit16-sum.jsonl) | 106 | 532 | 0 | [11](../refit-v1/questions/toolVSS-refit16-sum.json) | 31 | 84 |

[Recount](report.json) includes paired differences relative to the first row of each model family on jointly scored and scheduled replies. Intervals use 10,000 resamples of whole visitors with seed 731. The same examples are reused in development. Neither choosing a smaller scored subset nor asking more questions alone establishes that profiles are more accurate.
