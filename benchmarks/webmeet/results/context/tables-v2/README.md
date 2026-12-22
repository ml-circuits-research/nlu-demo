# Development comparison for tables-v2

Compare the same pilot with all 50 visitor pairs. Questions use the same bank as training. The author instructions changed between groups. More data also means more parameter updates.

Same visible 108 visitor assignments. The first question is supplied. The policy has to close each question, score the reply and ask again. The question tool is constrained to the scheduled bank entry for coverage. A blocked reply remains in the denominator. Each model decides its own operations, arguments and stopping point.

## Per-reply direction and state

Correct direction on the requested dimension, at the first reply and across all five replies. Scored includes neutral estimates. Majority is a constant training majority per dimension on the same scored subset. Final counts correct directions still present in the profile at the fifth slot on committed turns. Unlabelled extra scores are not graded.

| Policy | First / 108 | Right / 540 | Scored | Majority | Missing | Blocked | Extra | Final / 540 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [wireVSS-target-copied](../consensus-v1/visitors/wireVSS-target-copied.jsonl) | 46 | 193 | 348 | 172 | 59 | 133 | 399 | 180 |
| [wireVSS-tables8-copied](../tables-v1/visitors/wireVSS-tables8-copied.jsonl) | 28 | 38 | 75 | 37 | 105 | 360 | 404 | 38 |
| [wireVSS-tables100-copied](../tables-v2/visitors/wireVSS-tables100-copied.jsonl) | 52 | 269 | 462 | 236 | 62 | 16 | 431 | 265 |
| [toolVSS-target-sum](../consensus-v1/visitors/toolVSS-target-sum.jsonl) | 55 | 198 | 385 | 183 | 75 | 80 | 503 | 180 |
| [toolVSS-tables8-sum](../tables-v1/visitors/toolVSS-tables8-sum.jsonl) | 57 | 256 | 509 | 251 | 19 | 12 | 547 | 244 |
| [toolVSS-tables100-sum](../tables-v2/visitors/toolVSS-tables100-sum.jsonl) | 45 | 256 | 430 | 213 | 104 | 6 | 290 | 256 |

## Interaction and controls

Finished counts interviews whose fifth reply committed. Asked counts follow-up questions, including any asked after the last reply. Draw and stored facts use a separate continuity test without a pending profile question. Stored facts do not measure knowledge.

| Policy | Finished / 108 | Asked | Rejected | Paired questions / 32 | Draw / 32 | Stored / 141 |
|---|---:|---:|---:|---:|---:|---:|
| [wireVSS-target-copied](../consensus-v1/continuity/wireVSS-target-copied.jsonl) | 58 | 357 | 47 | [8](../consensus-v1/questions/wireVSS-target-copied.json) | 31 | 49 |
| [wireVSS-tables8-copied](../tables-v1/continuity/wireVSS-tables8-copied.jsonl) | 3 | 75 | 104 | [19](../tables-v1/questions/wireVSS-tables8-copied.json) | 31 | 39 |
| [wireVSS-tables100-copied](../tables-v2/continuity/wireVSS-tables100-copied.jsonl) | 102 | 518 | 4 | [16](../tables-v2/questions/wireVSS-tables100-copied.json) | 31 | 68 |
| [toolVSS-target-sum](../consensus-v1/continuity/toolVSS-target-sum.jsonl) | 60 | 412 | 45 | [2](../consensus-v1/questions/toolVSS-target-sum.json) | 32 | 47 |
| [toolVSS-tables8-sum](../tables-v1/continuity/toolVSS-tables8-sum.jsonl) | 104 | 524 | 2 | [6](../tables-v1/questions/toolVSS-tables8-sum.json) | 32 | 53 |
| [toolVSS-tables100-sum](../tables-v2/continuity/toolVSS-tables100-sum.jsonl) | 106 | 532 | 0 | [9](../tables-v2/questions/toolVSS-tables100-sum.json) | 31 | 83 |

[Recount](report.json) includes paired differences relative to the first row of each model family on jointly scored and scheduled replies. Intervals use 10,000 resamples of whole visitors with seed 731. The same examples are reused in development. Neither choosing a smaller scored subset nor asking more questions alone establishes that profiles are more accurate.
