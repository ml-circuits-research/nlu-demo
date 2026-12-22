# Development comparison for state-100

Fit the shared state projection on 5,287 first actions and 3,029 scores. The same state feeds operation, STOP and all argument queries at every step.

Same visible 108 visitor assignments. The first question is supplied. The policy has to close each question, score the reply and ask again. The question tool is constrained to the scheduled bank entry for coverage. A blocked reply remains in the denominator. Each model decides its own operations, arguments and stopping point.

## Per-reply direction and state

Correct direction on the requested dimension, at the first reply and across all five replies. Scored includes neutral estimates. Majority is a constant training majority per dimension on the same scored subset. Final counts correct directions still present in the profile at the fifth slot on committed turns. Unlabelled extra scores are not graded.

| Policy | First / 108 | Right / 540 | Scored | Majority | Missing | Blocked | Extra | Final / 540 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [wireVSS-interleaved-copied](../interleaved-v1/visitors/wireVSS-interleaved-copied.jsonl) | 47 | 229 | 403 | 201 | 63 | 74 | 912 | 216 |
| [wireVSS-refit100-copied](../refit-100/visitors/wireVSS-refit100-copied.jsonl) | 54 | 274 | 401 | 203 | 75 | 64 | 1020 | 247 |
| [wireVSS-state100-copied](../state-100/visitors/wireVSS-state100-copied.jsonl) | 30 | 52 | 94 | 39 | 144 | 302 | 356 | 51 |
| [toolVSS-interleaved-sum](../interleaved-v1/visitors/toolVSS-interleaved-sum.jsonl) | 58 | 282 | 508 | 253 | 26 | 6 | 192 | 259 |
| [toolVSS-refit100-sum](../refit-100/visitors/toolVSS-refit100-sum.jsonl) | 64 | 300 | 460 | 230 | 64 | 16 | 218 | 291 |
| [toolVSS-state100-sum](../state-100/visitors/toolVSS-state100-sum.jsonl) | 31 | 103 | 164 | 80 | 167 | 209 | 648 | 102 |

## Interaction and controls

Finished counts interviews whose fifth reply committed. Asked counts follow-up questions, including any asked after the last reply. Draw and stored facts use a separate continuity test without a pending profile question. Stored facts do not measure knowledge.

| Policy | Finished / 108 | Asked | Rejected | Paired questions / 32 | Draw / 32 | Stored / 141 |
|---|---:|---:|---:|---:|---:|---:|
| [wireVSS-interleaved-copied](../interleaved-v1/continuity/wireVSS-interleaved-copied.jsonl) | 74 | 432 | 32 | [18](../interleaved-v1/questions/wireVSS-interleaved-copied.json) | 32 | 72 |
| [wireVSS-refit100-copied](../refit-100/continuity/wireVSS-refit100-copied.jsonl) | 81 | 449 | 25 | [20](../refit-100/questions/wireVSS-refit100-copied.json) | 32 | 60 |
| [wireVSS-state100-copied](../state-100/continuity/wireVSS-state100-copied.jsonl) | 6 | 136 | 97 | [17](../state-100/questions/wireVSS-state100-copied.json) | 32 | 67 |
| [toolVSS-interleaved-sum](../interleaved-v1/continuity/toolVSS-interleaved-sum.jsonl) | 106 | 532 | 0 | [4](../interleaved-v1/questions/toolVSS-interleaved-sum.json) | 31 | 84 |
| [toolVSS-refit100-sum](../refit-100/continuity/toolVSS-refit100-sum.jsonl) | 96 | 512 | 10 | [10](../refit-100/questions/toolVSS-refit100-sum.json) | 31 | 84 |
| [toolVSS-state100-sum](../state-100/continuity/toolVSS-state100-sum.jsonl) | 20 | 243 | 86 | [10](../state-100/questions/toolVSS-state100-sum.json) | 31 | 74 |

[Recount](report.json) includes paired differences relative to the first row of each model family on jointly scored and scheduled replies. Intervals use 10,000 resamples of whole visitors with seed 731. The same examples are reused in development. Neither choosing a smaller scored subset nor asking more questions alone establishes that profiles are more accurate.
