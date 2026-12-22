# Development comparison for tables-36

Repeat the tables8 protocol on the first 18 pairs. Both reply distribution and number of parameter updates can change as visitors are added.

Same visible 108 visitor assignments. The first question is supplied. The policy has to close each question, score the reply and ask again. The question tool is constrained to the scheduled bank entry for coverage. A blocked reply remains in the denominator. Each model decides its own operations, arguments and stopping point.

## Per-reply direction and state

Correct direction on the requested dimension, at the first reply and across all five replies. Scored includes neutral estimates. Majority is a constant training majority per dimension on the same scored subset. Final counts correct directions still present in the profile at the fifth slot on committed turns. Unlabelled extra scores are not graded.

| Policy | First / 108 | Right / 540 | Scored | Majority | Missing | Blocked | Extra | Final / 540 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [wireVSS-target-copied](../consensus-v1/visitors/wireVSS-target-copied.jsonl) | 46 | 193 | 348 | 172 | 59 | 133 | 399 | 180 |
| [wireVSS-tables8-copied](../tables-v1/visitors/wireVSS-tables8-copied.jsonl) | 28 | 38 | 75 | 37 | 105 | 360 | 404 | 38 |
| [wireVSS-tables36-copied](../tables-36/visitors/wireVSS-tables36-copied.jsonl) | 53 | 260 | 427 | 209 | 100 | 13 | 125 | 261 |
| [toolVSS-target-sum](../consensus-v1/visitors/toolVSS-target-sum.jsonl) | 55 | 198 | 385 | 183 | 75 | 80 | 503 | 180 |
| [toolVSS-tables8-sum](../tables-v1/visitors/toolVSS-tables8-sum.jsonl) | 57 | 256 | 509 | 251 | 19 | 12 | 547 | 244 |
| [toolVSS-tables36-sum](../tables-36/visitors/toolVSS-tables36-sum.jsonl) | 56 | 263 | 443 | 223 | 87 | 10 | 250 | 264 |

## Interaction and controls

Finished counts interviews whose fifth reply committed. Asked counts follow-up questions, including any asked after the last reply. Draw and stored facts use a separate continuity test without a pending profile question. Stored facts do not measure knowledge.

| Policy | Finished / 108 | Asked | Rejected | Paired questions / 32 | Draw / 32 | Stored / 141 |
|---|---:|---:|---:|---:|---:|---:|
| [wireVSS-target-copied](../consensus-v1/continuity/wireVSS-target-copied.jsonl) | 58 | 357 | 47 | [8](../consensus-v1/questions/wireVSS-target-copied.json) | 31 | 49 |
| [wireVSS-tables8-copied](../tables-v1/continuity/wireVSS-tables8-copied.jsonl) | 3 | 75 | 104 | [19](../tables-v1/questions/wireVSS-tables8-copied.json) | 31 | 39 |
| [wireVSS-tables36-copied](../tables-36/continuity/wireVSS-tables36-copied.jsonl) | 104 | 523 | 2 | [17](../tables-36/questions/wireVSS-tables36-copied.json) | 30 | 58 |
| [toolVSS-target-sum](../consensus-v1/continuity/toolVSS-target-sum.jsonl) | 60 | 412 | 45 | [2](../consensus-v1/questions/toolVSS-target-sum.json) | 32 | 47 |
| [toolVSS-tables8-sum](../tables-v1/continuity/toolVSS-tables8-sum.jsonl) | 104 | 524 | 2 | [6](../tables-v1/questions/toolVSS-tables8-sum.json) | 32 | 53 |
| [toolVSS-tables36-sum](../tables-36/continuity/toolVSS-tables36-sum.jsonl) | 105 | 527 | 1 | [10](../tables-36/questions/toolVSS-tables36-sum.json) | 31 | 72 |

[Recount](report.json) includes paired differences relative to the first row of each model family on jointly scored and scheduled replies. Intervals use 10,000 resamples of whole visitors with seed 731. The same examples are reused in development. Neither choosing a smaller scored subset nor asking more questions alone establishes that profiles are more accurate.
