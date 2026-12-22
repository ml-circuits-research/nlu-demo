# Development comparison for balance-v1

Compare target with equal total training coefficients. Half of the interview coefficients move to all authorized scores or only scores on the open dimension. The original objective still supervises every other action.

Same visible 108 visitor assignments. The first question is supplied. The policy has to close each question, score the reply and ask again. The question tool is constrained to the scheduled bank entry for coverage. A blocked reply remains in the denominator. Each model decides its own operations, arguments and stopping point.

## Per-reply direction and state

Correct direction on the requested dimension, at the first reply and across all five replies. Scored includes neutral estimates. Majority is a constant training majority per dimension on the same scored subset. Final counts correct directions still present in the profile at the fifth slot on committed turns. Unlabelled extra scores are not graded.

| Policy | First / 108 | Right / 540 | Scored | Majority | Missing | Blocked | Extra | Final / 540 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [wireVSS-target-copied](../consensus-v1/visitors/wireVSS-target-copied.jsonl) | 46 | 193 | 348 | 172 | 59 | 133 | 399 | 180 |
| [wireVSS-allscore-copied](../balance-v1/visitors/wireVSS-allscore-copied.jsonl) | 14 | 22 | 41 | 18 | 106 | 393 | 150 | 21 |
| [wireVSS-askedscore-copied](../balance-v1/visitors/wireVSS-askedscore-copied.jsonl) | 37 | 79 | 132 | 69 | 106 | 302 | 221 | 74 |
| [toolVSS-target-sum](../consensus-v1/visitors/toolVSS-target-sum.jsonl) | 55 | 198 | 385 | 183 | 75 | 80 | 503 | 180 |
| [toolVSS-allscore-sum](../balance-v1/visitors/toolVSS-allscore-sum.jsonl) | 28 | 52 | 98 | 52 | 108 | 334 | 118 | 49 |
| [toolVSS-askedscore-sum](../balance-v1/visitors/toolVSS-askedscore-sum.jsonl) | 24 | 73 | 117 | 57 | 108 | 315 | 183 | 60 |

## Interaction and controls

Finished counts interviews whose fifth reply committed. Asked counts follow-up questions, including any asked after the last reply. Draw and stored facts use a separate continuity test without a pending profile question. Stored facts do not measure knowledge.

| Policy | Finished / 108 | Asked | Rejected | Paired questions / 32 | Draw / 32 | Stored / 141 |
|---|---:|---:|---:|---:|---:|---:|
| [wireVSS-target-copied](../consensus-v1/continuity/wireVSS-target-copied.jsonl) | 58 | 357 | 47 | [8](../consensus-v1/questions/wireVSS-target-copied.json) | 31 | 49 |
| [wireVSS-allscore-copied](../balance-v1/continuity/wireVSS-allscore-copied.jsonl) | 1 | 40 | 101 | [4](../balance-v1/questions/wireVSS-allscore-copied.json) | 31 | 42 |
| [wireVSS-askedscore-copied](../balance-v1/continuity/wireVSS-askedscore-copied.jsonl) | 5 | 135 | 97 | [10](../balance-v1/questions/wireVSS-askedscore-copied.json) | 31 | 44 |
| [toolVSS-target-sum](../consensus-v1/continuity/toolVSS-target-sum.jsonl) | 60 | 412 | 45 | [2](../consensus-v1/questions/toolVSS-target-sum.json) | 32 | 47 |
| [toolVSS-allscore-sum](../balance-v1/continuity/toolVSS-allscore-sum.jsonl) | 14 | 112 | 82 | [2](../balance-v1/questions/toolVSS-allscore-sum.json) | 32 | 43 |
| [toolVSS-askedscore-sum](../balance-v1/continuity/toolVSS-askedscore-sum.jsonl) | 21 | 138 | 81 | [1](../balance-v1/questions/toolVSS-askedscore-sum.json) | 32 | 45 |

[Recount](report.json) includes paired differences relative to the first row of each model family on jointly scored and scheduled replies. Intervals use 10,000 resamples of whole visitors with seed 731. The same examples are reused in development. Neither choosing a smaller scored subset nor asking more questions alone establishes that profiles are more accurate.
