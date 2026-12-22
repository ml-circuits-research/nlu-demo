# Development comparison for boundary-v1

Use the same eight additional interviews as tables8. In unused8 a possible extra observation contributes only its probability on as yet unscored axes of the same turn. In batch8 each four new replies share an optimizer update. Both8 combines these changes.

Same visible 108 visitor assignments. The first question is supplied. The policy has to close each question, score the reply and ask again. The question tool is constrained to the scheduled bank entry for coverage. A blocked reply remains in the denominator. Each model decides its own operations, arguments and stopping point.

## Per-reply direction and state

Correct direction on the requested dimension, at the first reply and across all five replies. Scored includes neutral estimates. Majority is a constant training majority per dimension on the same scored subset. Final counts correct directions still present in the profile at the fifth slot on committed turns. Unlabelled extra scores are not graded.

| Policy | First / 108 | Right / 540 | Scored | Majority | Missing | Blocked | Extra | Final / 540 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [wireVSS-tables8-copied](../tables-v1/visitors/wireVSS-tables8-copied.jsonl) | 28 | 38 | 75 | 37 | 105 | 360 | 404 | 38 |
| [wireVSS-unused8-copied](../boundary-v1/visitors/wireVSS-unused8-copied.jsonl) | 37 | 73 | 130 | 62 | 101 | 309 | 799 | 65 |
| [wireVSS-batch8-copied](../boundary-v1/visitors/wireVSS-batch8-copied.jsonl) | 32 | 99 | 209 | 91 | 89 | 242 | 672 | 92 |
| [wireVSS-both8-copied](../boundary-v1/visitors/wireVSS-both8-copied.jsonl) | 45 | 150 | 302 | 144 | 64 | 174 | 800 | 141 |
| [toolVSS-tables8-sum](../tables-v1/visitors/toolVSS-tables8-sum.jsonl) | 57 | 256 | 509 | 251 | 19 | 12 | 547 | 244 |
| [toolVSS-unused8-sum](../boundary-v1/visitors/toolVSS-unused8-sum.jsonl) | 57 | 256 | 512 | 254 | 18 | 10 | 577 | 247 |
| [toolVSS-batch8-sum](../boundary-v1/visitors/toolVSS-batch8-sum.jsonl) | 58 | 288 | 520 | 260 | 8 | 12 | 527 | 210 |
| [toolVSS-both8-sum](../boundary-v1/visitors/toolVSS-both8-sum.jsonl) | 58 | 284 | 520 | 260 | 8 | 12 | 518 | 212 |

## Interaction and controls

Finished counts interviews whose fifth reply committed. Asked counts follow-up questions, including any asked after the last reply. Draw and stored facts use a separate continuity test without a pending profile question. Stored facts do not measure knowledge.

| Policy | Finished / 108 | Asked | Rejected | Paired questions / 32 | Draw / 32 | Stored / 141 |
|---|---:|---:|---:|---:|---:|---:|
| [wireVSS-tables8-copied](../tables-v1/continuity/wireVSS-tables8-copied.jsonl) | 3 | 75 | 104 | [19](../tables-v1/questions/wireVSS-tables8-copied.json) | 31 | 39 |
| [wireVSS-unused8-copied](../boundary-v1/continuity/wireVSS-unused8-copied.jsonl) | 10 | 133 | 97 | [16](../boundary-v1/questions/wireVSS-unused8-copied.json) | 31 | 47 |
| [wireVSS-batch8-copied](../boundary-v1/continuity/wireVSS-batch8-copied.jsonl) | 23 | 213 | 81 | [20](../boundary-v1/questions/wireVSS-batch8-copied.json) | 31 | 42 |
| [wireVSS-both8-copied](../boundary-v1/continuity/wireVSS-both8-copied.jsonl) | 46 | 304 | 58 | [18](../boundary-v1/questions/wireVSS-both8-copied.json) | 31 | 48 |
| [toolVSS-tables8-sum](../tables-v1/continuity/toolVSS-tables8-sum.jsonl) | 104 | 524 | 2 | [6](../tables-v1/questions/toolVSS-tables8-sum.json) | 32 | 53 |
| [toolVSS-unused8-sum](../boundary-v1/continuity/toolVSS-unused8-sum.jsonl) | 105 | 527 | 1 | [6](../boundary-v1/questions/toolVSS-unused8-sum.json) | 32 | 51 |
| [toolVSS-batch8-sum](../boundary-v1/continuity/toolVSS-batch8-sum.jsonl) | 104 | 524 | 2 | [6](../boundary-v1/questions/toolVSS-batch8-sum.json) | 32 | 41 |
| [toolVSS-both8-sum](../boundary-v1/continuity/toolVSS-both8-sum.jsonl) | 104 | 524 | 2 | [6](../boundary-v1/questions/toolVSS-both8-sum.json) | 32 | 42 |

[Recount](report.json) includes paired differences relative to the first row of each model family on jointly scored and scheduled replies. Intervals use 10,000 resamples of whole visitors with seed 731. The same examples are reused in development. Neither choosing a smaller scored subset nor asking more questions alone establishes that profiles are more accurate.
