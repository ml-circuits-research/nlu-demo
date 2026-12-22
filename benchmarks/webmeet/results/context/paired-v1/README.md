# Development comparison for paired-v1

Repeat 4,035 historical turns twice, either always without an interview or the second time with a real bank question open. Repeat assignments were locked before training.

Same visible 108 visitor assignments. The first question is supplied. The policy has to close each question, score the reply and ask again. The question tool is constrained to the scheduled bank entry for coverage. A blocked reply remains in the denominator. Each model decides its own operations, arguments and stopping point.

## Per-reply direction and state

Correct direction on the requested dimension, at the first reply and across all five replies. Scored includes neutral estimates. Majority is a constant training majority per dimension on the same scored subset. Final counts correct directions still present in the profile at the fifth slot on committed turns. Unlabelled extra scores are not graded.

| Policy | First / 108 | Right / 540 | Scored | Majority | Missing | Blocked | Extra | Final / 540 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [wireVSS-repeated-copied](../paired-v1/visitors/wireVSS-repeated-copied.jsonl) | 38 | 142 | 260 | 125 | 86 | 194 | 150 | 143 |
| [wireVSS-pending-copied](../paired-v1/visitors/wireVSS-pending-copied.jsonl) | 43 | 162 | 281 | 134 | 86 | 173 | 202 | 163 |
| [toolVSS-repeated-sum](../paired-v1/visitors/toolVSS-repeated-sum.jsonl) | 51 | 224 | 448 | 220 | 56 | 36 | 164 | 225 |
| [toolVSS-pending-sum](../paired-v1/visitors/toolVSS-pending-sum.jsonl) | 52 | 237 | 463 | 229 | 30 | 47 | 224 | 228 |

## Interaction and controls

Finished counts interviews whose fifth reply committed. Asked counts follow-up questions, including any asked after the last reply. Draw and stored facts use a separate continuity test without a pending profile question. Stored facts do not measure knowledge.

| Policy | Finished / 108 | Asked | Rejected | Paired questions / 32 | Draw / 32 | Stored / 141 |
|---|---:|---:|---:|---:|---:|---:|
| [wireVSS-repeated-copied](../paired-v1/continuity/wireVSS-repeated-copied.jsonl) | 35 | 273 | 71 | [5](../paired-v1/questions/wireVSS-repeated-copied.json) | 31 | 59 |
| [wireVSS-pending-copied](../paired-v1/continuity/wireVSS-pending-copied.jsonl) | 42 | 301 | 61 | [6](../paired-v1/questions/wireVSS-pending-copied.json) | 32 | 58 |
| [toolVSS-repeated-sum](../paired-v1/continuity/toolVSS-repeated-sum.jsonl) | 94 | 490 | 9 | [1](../paired-v1/questions/toolVSS-repeated-sum.json) | 31 | 84 |
| [toolVSS-pending-sum](../paired-v1/continuity/toolVSS-pending-sum.jsonl) | 91 | 476 | 13 | [1](../paired-v1/questions/toolVSS-pending-sum.json) | 31 | 79 |

[Recount](report.json) includes paired differences relative to the first row of each model family on jointly scored and scheduled replies. Intervals use 10,000 resamples of whole visitors with seed 731. The same examples are reused in development. Neither choosing a smaller scored subset nor asking more questions alone establishes that profiles are more accurate.
