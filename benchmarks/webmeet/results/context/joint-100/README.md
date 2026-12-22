# Development comparison for joint-100

Use both frozen learned contributions on the same interleaved policy. Compare against each alone.

Same visible 108 visitor assignments. The first question is supplied. The policy has to close each question, score the reply and ask again. The question tool is constrained to the scheduled bank entry for coverage. A blocked reply remains in the denominator. Each model decides its own operations, arguments and stopping point.

## Per-reply direction and state

Correct direction on the requested dimension, at the first reply and across all five replies. Scored includes neutral estimates. Majority is a constant training majority per dimension on the same scored subset. Final counts correct directions still present in the profile at the fifth slot on committed turns. Unlabelled extra scores are not graded.

| Policy | First / 108 | Right / 540 | Scored | Majority | Missing | Blocked | Extra | Final / 540 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [wireVSS-interleaved-copied](../interleaved-v1/visitors/wireVSS-interleaved-copied.jsonl) | 47 | 229 | 403 | 201 | 63 | 74 | 912 | 216 |
| [wireVSS-gain100-copied](../gain-100/visitors/wireVSS-gain100-copied.jsonl) | 55 | 257 | 401 | 200 | 65 | 74 | 916 | 234 |
| [wireVSS-wide16-copied](../role-fit-v1/visitors/wireVSS-wide16-copied.jsonl) | 50 | 221 | 403 | 204 | 69 | 68 | 977 | 213 |
| [wireVSS-joint100-copied](../joint-100/visitors/wireVSS-joint100-copied.jsonl) | 50 | 236 | 404 | 204 | 68 | 68 | 979 | 224 |
| [toolVSS-interleaved-sum](../interleaved-v1/visitors/toolVSS-interleaved-sum.jsonl) | 58 | 282 | 508 | 253 | 26 | 6 | 192 | 259 |
| [toolVSS-gain100-sum](../gain-100/visitors/toolVSS-gain100-sum.jsonl) | 73 | 337 | 508 | 253 | 26 | 6 | 192 | 319 |
| [toolVSS-wide16-sum](../role-fit-v1/visitors/toolVSS-wide16-sum.jsonl) | 59 | 267 | 504 | 253 | 30 | 6 | 195 | 251 |
| [toolVSS-joint100-sum](../joint-100/visitors/toolVSS-joint100-sum.jsonl) | 72 | 315 | 505 | 253 | 29 | 6 | 195 | 305 |

## Interaction and controls

Finished counts interviews whose fifth reply committed. Asked counts follow-up questions, including any asked after the last reply. Draw and stored facts use a separate continuity test without a pending profile question. Stored facts do not measure knowledge.

| Policy | Finished / 108 | Asked | Rejected | Paired questions / 32 | Draw / 32 | Stored / 141 |
|---|---:|---:|---:|---:|---:|---:|
| [wireVSS-interleaved-copied](../interleaved-v1/continuity/wireVSS-interleaved-copied.jsonl) | 74 | 432 | 32 | [18](../interleaved-v1/questions/wireVSS-interleaved-copied.json) | 32 | 72 |
| [wireVSS-gain100-copied](../gain-100/continuity/wireVSS-gain100-copied.jsonl) | 74 | 432 | 32 | [20](../gain-100/questions/wireVSS-gain100-copied.json) | 32 | 72 |
| [wireVSS-wide16-copied](../role-fit-v1/continuity/wireVSS-wide16-copied.jsonl) | 79 | 443 | 27 | [17](../role-fit-v1/questions/wireVSS-wide16-copied.json) | 32 | 80 |
| [wireVSS-joint100-copied](../joint-100/continuity/wireVSS-joint100-copied.jsonl) | 79 | 443 | 27 | [17](../joint-100/questions/wireVSS-joint100-copied.json) | 32 | 80 |
| [toolVSS-interleaved-sum](../interleaved-v1/continuity/toolVSS-interleaved-sum.jsonl) | 106 | 532 | 0 | [4](../interleaved-v1/questions/toolVSS-interleaved-sum.json) | 31 | 84 |
| [toolVSS-gain100-sum](../gain-100/continuity/toolVSS-gain100-sum.jsonl) | 106 | 532 | 0 | [7](../gain-100/questions/toolVSS-gain100-sum.json) | 31 | 84 |
| [toolVSS-wide16-sum](../role-fit-v1/continuity/toolVSS-wide16-sum.jsonl) | 106 | 532 | 0 | [5](../role-fit-v1/questions/toolVSS-wide16-sum.json) | 32 | 103 |
| [toolVSS-joint100-sum](../joint-100/continuity/toolVSS-joint100-sum.jsonl) | 106 | 532 | 0 | [9](../joint-100/questions/toolVSS-joint100-sum.json) | 32 | 108 |

[Recount](report.json) includes paired differences relative to the first row of each model family on jointly scored and scheduled replies. Intervals use 10,000 resamples of whole visitors with seed 731. The same examples are reused in development. Neither choosing a smaller scored subset nor asking more questions alone establishes that profiles are more accurate.
