# Development comparison for finish-v1

Reweight verified next questions after observations relative to continuing with another observation. Compare the same one-pass CPU control on the interleaved checkpoint.

Same visible 108 visitor assignments. The first question is supplied. The policy has to close each question, score the reply and ask again. The question tool is constrained to the scheduled bank entry for coverage. A blocked reply remains in the denominator. Each model decides its own operations, arguments and stopping point.

## Per-reply direction and state

Correct direction on the requested dimension, at the first reply and across all five replies. Scored includes neutral estimates. Majority is a constant training majority per dimension on the same scored subset. Final counts correct directions still present in the profile at the fifth slot on committed turns. Unlabelled extra scores are not graded.

| Policy | First / 108 | Right / 540 | Scored | Majority | Missing | Blocked | Extra | Final / 540 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [wireVSS-control16-copied](../abstain-v1/visitors/wireVSS-control16-copied.jsonl) | 57 | 287 | 496 | 246 | 35 | 9 | 540 | 256 |
| [wireVSS-finish16-copied](../finish-v1/visitors/wireVSS-finish16-copied.jsonl) | 59 | 283 | 478 | 239 | 50 | 12 | 338 | 267 |
| [toolVSS-control16-sum](../abstain-v1/visitors/toolVSS-control16-sum.jsonl) | 61 | 281 | 499 | 246 | 35 | 6 | 117 | 269 |
| [toolVSS-finish16-sum](../finish-v1/visitors/toolVSS-finish16-sum.jsonl) | 57 | 259 | 463 | 231 | 71 | 6 | 37 | 253 |

## Interaction and controls

Finished counts interviews whose fifth reply committed. Asked counts follow-up questions, including any asked after the last reply. Draw and stored facts use a separate continuity test without a pending profile question. Stored facts do not measure knowledge.

| Policy | Finished / 108 | Asked | Rejected | Paired questions / 32 | Draw / 32 | Stored / 141 |
|---|---:|---:|---:|---:|---:|---:|
| [wireVSS-control16-copied](../abstain-v1/continuity/wireVSS-control16-copied.jsonl) | 104 | 527 | 1 | [15](../abstain-v1/questions/wireVSS-control16-copied.json) | 31 | 66 |
| [wireVSS-finish16-copied](../finish-v1/continuity/wireVSS-finish16-copied.jsonl) | 104 | 524 | 1 | [16](../finish-v1/questions/wireVSS-finish16-copied.json) | 31 | 66 |
| [toolVSS-control16-sum](../abstain-v1/continuity/toolVSS-control16-sum.jsonl) | 106 | 532 | 0 | [3](../abstain-v1/questions/toolVSS-control16-sum.json) | 31 | 88 |
| [toolVSS-finish16-sum](../finish-v1/continuity/toolVSS-finish16-sum.jsonl) | 106 | 532 | 0 | [3](../finish-v1/questions/toolVSS-finish16-sum.json) | 31 | 88 |

[Recount](report.json) includes paired differences relative to the first row of each model family on jointly scored and scheduled replies. Intervals use 10,000 resamples of whole visitors with seed 731. The same examples are reused in development. Neither choosing a smaller scored subset nor asking more questions alone establishes that profiles are more accurate.
