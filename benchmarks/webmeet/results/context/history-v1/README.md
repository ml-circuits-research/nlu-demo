# Development comparison for history-v1

Retain the original marker on closed questions or distinguish their historical readings. The control reserves identical role embeddings. Only the latter arm uses them.

Same visible 108 visitor assignments. The first question is supplied. The policy has to close each question, score the reply and ask again. The question tool is constrained to the scheduled bank entry for coverage. A blocked reply remains in the denominator. Each model decides its own operations, arguments and stopping point.

## Per-reply direction and state

Correct direction on the requested dimension, at the first reply and across all five replies. Scored includes neutral estimates. Majority is a constant training majority per dimension on the same scored subset. Final counts correct directions still present in the profile at the fifth slot on committed turns. Unlabelled extra scores are not graded.

| Policy | First / 108 | Right / 540 | Scored | Majority | Missing | Blocked | Extra | Final / 540 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [wireVSS-uniform-copied](../history-v1/visitors/wireVSS-uniform-copied.jsonl) | 52 | 242 | 427 | 214 | 47 | 66 | 220 | 229 |
| [wireVSS-distinct-copied](../history-v1/visitors/wireVSS-distinct-copied.jsonl) | 47 | 221 | 388 | 193 | 58 | 94 | 282 | 208 |
| [toolVSS-uniform-sum](../history-v1/visitors/toolVSS-uniform-sum.jsonl) | 62 | 241 | 432 | 214 | 40 | 68 | 455 | 203 |
| [toolVSS-distinct-sum](../history-v1/visitors/toolVSS-distinct-sum.jsonl) | 61 | 241 | 442 | 215 | 38 | 60 | 432 | 198 |

## Interaction and controls

Finished counts interviews whose fifth reply committed. Asked counts follow-up questions, including any asked after the last reply. Draw and stored facts use a separate continuity test without a pending profile question. Stored facts do not measure knowledge.

| Policy | Finished / 108 | Asked | Rejected | Paired questions / 32 | Draw / 32 | Stored / 141 |
|---|---:|---:|---:|---:|---:|---:|
| [wireVSS-uniform-copied](../history-v1/continuity/wireVSS-uniform-copied.jsonl) | 83 | 449 | 22 | [15](../history-v1/questions/wireVSS-uniform-copied.json) | 32 | 40 |
| [wireVSS-distinct-copied](../history-v1/continuity/wireVSS-distinct-copied.jsonl) | 70 | 408 | 35 | [15](../history-v1/questions/wireVSS-distinct-copied.json) | 32 | 39 |
| [toolVSS-uniform-sum](../history-v1/continuity/toolVSS-uniform-sum.jsonl) | 79 | 443 | 27 | [2](../history-v1/questions/toolVSS-uniform-sum.json) | 31 | 47 |
| [toolVSS-distinct-sum](../history-v1/continuity/toolVSS-distinct-sum.jsonl) | 79 | 451 | 27 | [1](../history-v1/questions/toolVSS-distinct-sum.json) | 31 | 49 |

[Recount](report.json) includes paired differences relative to the first row of each model family on jointly scored and scheduled replies. Intervals use 10,000 resamples of whole visitors with seed 731. The same examples are reused in development. Neither choosing a smaller scored subset nor asking more questions alone establishes that profiles are more accurate.
