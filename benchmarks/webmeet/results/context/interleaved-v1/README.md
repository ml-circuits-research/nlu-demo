# Development comparison for interleaved-v1

Use 16 training visitors and 380 interruption turns. In separate the commands run with the matching question open outside its interview. In interleaved the identical commands run in that interview. Resume from the resulting state.

Same visible 108 visitor assignments. The first question is supplied. The policy has to close each question, score the reply and ask again. The question tool is constrained to the scheduled bank entry for coverage. A blocked reply remains in the denominator. Each model decides its own operations, arguments and stopping point.

## Per-reply direction and state

Correct direction on the requested dimension, at the first reply and across all five replies. Scored includes neutral estimates. Majority is a constant training majority per dimension on the same scored subset. Final counts correct directions still present in the profile at the fifth slot on committed turns. Unlabelled extra scores are not graded.

| Policy | First / 108 | Right / 540 | Scored | Majority | Missing | Blocked | Extra | Final / 540 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [wireVSS-separate-copied](../interleaved-v1/visitors/wireVSS-separate-copied.jsonl) | 51 | 214 | 402 | 203 | 83 | 55 | 1404 | 207 |
| [wireVSS-interleaved-copied](../interleaved-v1/visitors/wireVSS-interleaved-copied.jsonl) | 47 | 229 | 403 | 201 | 63 | 74 | 912 | 216 |
| [toolVSS-separate-sum](../interleaved-v1/visitors/toolVSS-separate-sum.jsonl) | 57 | 284 | 501 | 247 | 29 | 10 | 159 | 261 |
| [toolVSS-interleaved-sum](../interleaved-v1/visitors/toolVSS-interleaved-sum.jsonl) | 58 | 282 | 508 | 253 | 26 | 6 | 192 | 259 |

## Interaction and controls

Finished counts interviews whose fifth reply committed. Asked counts follow-up questions, including any asked after the last reply. Draw and stored facts use a separate continuity test without a pending profile question. Stored facts do not measure knowledge.

| Policy | Finished / 108 | Asked | Rejected | Paired questions / 32 | Draw / 32 | Stored / 141 |
|---|---:|---:|---:|---:|---:|---:|
| [wireVSS-separate-copied](../interleaved-v1/continuity/wireVSS-separate-copied.jsonl) | 62 | 439 | 43 | [15](../interleaved-v1/questions/wireVSS-separate-copied.json) | 30 | 47 |
| [wireVSS-interleaved-copied](../interleaved-v1/continuity/wireVSS-interleaved-copied.jsonl) | 74 | 432 | 32 | [18](../interleaved-v1/questions/wireVSS-interleaved-copied.json) | 32 | 72 |
| [toolVSS-separate-sum](../interleaved-v1/continuity/toolVSS-separate-sum.jsonl) | 105 | 527 | 1 | [9](../interleaved-v1/questions/toolVSS-separate-sum.json) | 31 | 80 |
| [toolVSS-interleaved-sum](../interleaved-v1/continuity/toolVSS-interleaved-sum.jsonl) | 106 | 532 | 0 | [4](../interleaved-v1/questions/toolVSS-interleaved-sum.json) | 31 | 84 |

[Recount](report.json) includes paired differences relative to the first row of each model family on jointly scored and scheduled replies. Intervals use 10,000 resamples of whole visitors with seed 731. The same examples are reused in development. Neither choosing a smaller scored subset nor asking more questions alone establishes that profiles are more accurate.
