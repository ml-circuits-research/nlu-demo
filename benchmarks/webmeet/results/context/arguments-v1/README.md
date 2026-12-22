# Development comparison for arguments-v1

Compare independent pointers to the same target training with a learned projection of the previous argument. The extra parameters and the use of a previous validated argument in training are potential confounders. Inference only sees previous predictions.

Same visible 108 visitor assignments. The first question is supplied. The policy has to close each question, score the reply and ask again. The question tool is constrained to the scheduled bank entry for coverage. A blocked reply remains in the denominator. Each model decides its own operations, arguments and stopping point.

## Per-reply direction and state

Correct direction on the requested dimension, at the first reply and across all five replies. Scored includes neutral estimates. Majority is a constant training majority per dimension on the same scored subset. Final counts correct directions still present in the profile at the fifth slot on committed turns. Unlabelled extra scores are not graded.

| Policy | First / 108 | Right / 540 | Scored | Majority | Missing | Blocked | Extra | Final / 540 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [wireVSS-target-copied](../consensus-v1/visitors/wireVSS-target-copied.jsonl) | 46 | 193 | 348 | 172 | 59 | 133 | 399 | 180 |
| [wireVSS-previous-copied](../arguments-v1/visitors/wireVSS-previous-copied.jsonl) | 55 | 202 | 375 | 187 | 55 | 110 | 241 | 189 |
| [toolVSS-target-sum](../consensus-v1/visitors/toolVSS-target-sum.jsonl) | 55 | 198 | 385 | 183 | 75 | 80 | 503 | 180 |
| [toolVSS-previous-sum](../arguments-v1/visitors/toolVSS-previous-sum.jsonl) | 59 | 198 | 395 | 189 | 85 | 60 | 503 | 179 |

## Interaction and controls

Finished counts interviews whose fifth reply committed. Asked counts follow-up questions, including any asked after the last reply. Draw and stored facts use a separate continuity test without a pending profile question. Stored facts do not measure knowledge.

| Policy | Finished / 108 | Asked | Rejected | Paired questions / 32 | Draw / 32 | Stored / 141 |
|---|---:|---:|---:|---:|---:|---:|
| [wireVSS-target-copied](../consensus-v1/continuity/wireVSS-target-copied.jsonl) | 58 | 357 | 47 | [8](../consensus-v1/questions/wireVSS-target-copied.json) | 31 | 49 |
| [wireVSS-previous-copied](../arguments-v1/continuity/wireVSS-previous-copied.jsonl) | 67 | 389 | 37 | [6](../arguments-v1/questions/wireVSS-previous-copied.json) | 31 | 31 |
| [toolVSS-target-sum](../consensus-v1/continuity/toolVSS-target-sum.jsonl) | 60 | 412 | 45 | [2](../consensus-v1/questions/toolVSS-target-sum.json) | 32 | 47 |
| [toolVSS-previous-sum](../arguments-v1/continuity/toolVSS-previous-sum.jsonl) | 68 | 440 | 37 | [2](../arguments-v1/questions/toolVSS-previous-sum.json) | 32 | 48 |

[Recount](report.json) includes paired differences relative to the first row of each model family on jointly scored and scheduled replies. Intervals use 10,000 resamples of whole visitors with seed 731. The same examples are reused in development. Neither choosing a smaller scored subset nor asking more questions alone establishes that profiles are more accurate.
