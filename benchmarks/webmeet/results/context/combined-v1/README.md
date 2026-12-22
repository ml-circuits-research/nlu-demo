# Development comparison for combined-v1

Repeat the matched interruption experiment with the first four additional visitor pairs. The first pass is identical. In the second pass only pending8 keeps a live question.

Same visible 108 visitor assignments. The first question is supplied. The policy has to close each question, score the reply and ask again. The question tool is constrained to the scheduled bank entry for coverage. A blocked reply remains in the denominator. Each model decides its own operations, arguments and stopping point.

## Per-reply direction and state

Correct direction on the requested dimension, at the first reply and across all five replies. Scored includes neutral estimates. Majority is a constant training majority per dimension on the same scored subset. Final counts correct directions still present in the profile at the fifth slot on committed turns. Unlabelled extra scores are not graded.

| Policy | First / 108 | Right / 540 | Scored | Majority | Missing | Blocked | Extra | Final / 540 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [wireVSS-tables8-copied](../tables-v1/visitors/wireVSS-tables8-copied.jsonl) | 28 | 38 | 75 | 37 | 105 | 360 | 404 | 38 |
| [wireVSS-repeated-copied](../paired-v1/visitors/wireVSS-repeated-copied.jsonl) | 38 | 142 | 260 | 125 | 86 | 194 | 150 | 143 |
| [wireVSS-pending-copied](../paired-v1/visitors/wireVSS-pending-copied.jsonl) | 43 | 162 | 281 | 134 | 86 | 173 | 202 | 163 |
| [wireVSS-repeated8-copied](../combined-v1/visitors/wireVSS-repeated8-copied.jsonl) | 56 | 283 | 504 | 252 | 27 | 9 | 120 | 283 |
| [wireVSS-pending8-copied](../combined-v1/visitors/wireVSS-pending8-copied.jsonl) | 47 | 248 | 474 | 238 | 25 | 41 | 489 | 244 |
| [toolVSS-tables8-sum](../tables-v1/visitors/toolVSS-tables8-sum.jsonl) | 57 | 256 | 509 | 251 | 19 | 12 | 547 | 244 |
| [toolVSS-repeated-sum](../paired-v1/visitors/toolVSS-repeated-sum.jsonl) | 51 | 224 | 448 | 220 | 56 | 36 | 164 | 225 |
| [toolVSS-pending-sum](../paired-v1/visitors/toolVSS-pending-sum.jsonl) | 52 | 237 | 463 | 229 | 30 | 47 | 224 | 228 |
| [toolVSS-repeated8-sum](../combined-v1/visitors/toolVSS-repeated8-sum.jsonl) | 61 | 293 | 484 | 243 | 46 | 10 | 103 | 288 |
| [toolVSS-pending8-sum](../combined-v1/visitors/toolVSS-pending8-sum.jsonl) | 58 | 277 | 469 | 235 | 55 | 16 | 99 | 274 |

## Interaction and controls

Finished counts interviews whose fifth reply committed. Asked counts follow-up questions, including any asked after the last reply. Draw and stored facts use a separate continuity test without a pending profile question. Stored facts do not measure knowledge.

| Policy | Finished / 108 | Asked | Rejected | Paired questions / 32 | Draw / 32 | Stored / 141 |
|---|---:|---:|---:|---:|---:|---:|
| [wireVSS-tables8-copied](../tables-v1/continuity/wireVSS-tables8-copied.jsonl) | 3 | 75 | 104 | [19](../tables-v1/questions/wireVSS-tables8-copied.json) | 31 | 39 |
| [wireVSS-repeated-copied](../paired-v1/continuity/wireVSS-repeated-copied.jsonl) | 35 | 273 | 71 | [5](../paired-v1/questions/wireVSS-repeated-copied.json) | 31 | 59 |
| [wireVSS-pending-copied](../paired-v1/continuity/wireVSS-pending-copied.jsonl) | 42 | 301 | 61 | [6](../paired-v1/questions/wireVSS-pending-copied.json) | 32 | 58 |
| [wireVSS-repeated8-copied](../combined-v1/continuity/wireVSS-repeated8-copied.jsonl) | 105 | 528 | 1 | [14](../combined-v1/questions/wireVSS-repeated8-copied.json) | 30 | 70 |
| [wireVSS-pending8-copied](../combined-v1/continuity/wireVSS-pending8-copied.jsonl) | 94 | 485 | 10 | [15](../combined-v1/questions/wireVSS-pending8-copied.json) | 31 | 53 |
| [toolVSS-tables8-sum](../tables-v1/continuity/toolVSS-tables8-sum.jsonl) | 104 | 524 | 2 | [6](../tables-v1/questions/toolVSS-tables8-sum.json) | 32 | 53 |
| [toolVSS-repeated-sum](../paired-v1/continuity/toolVSS-repeated-sum.jsonl) | 94 | 490 | 9 | [1](../paired-v1/questions/toolVSS-repeated-sum.json) | 31 | 84 |
| [toolVSS-pending-sum](../paired-v1/continuity/toolVSS-pending-sum.jsonl) | 91 | 476 | 13 | [1](../paired-v1/questions/toolVSS-pending-sum.json) | 31 | 79 |
| [toolVSS-repeated8-sum](../combined-v1/continuity/toolVSS-repeated8-sum.jsonl) | 105 | 527 | 1 | [2](../combined-v1/questions/toolVSS-repeated8-sum.json) | 31 | 81 |
| [toolVSS-pending8-sum](../combined-v1/continuity/toolVSS-pending8-sum.jsonl) | 103 | 519 | 3 | [1](../combined-v1/questions/toolVSS-pending8-sum.json) | 31 | 78 |

[Recount](report.json) includes paired differences relative to the first row of each model family on jointly scored and scheduled replies. Intervals use 10,000 resamples of whole visitors with seed 731. The same examples are reused in development. Neither choosing a smaller scored subset nor asking more questions alone establishes that profiles are more accurate.
