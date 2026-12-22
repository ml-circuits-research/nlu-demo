# Reply-only comparison for boundary-v1

Visible development. The independent logistic reader receives only reply text. Reader all is correct directions among all scheduled replies. Reader same counts the correct directions on exactly the replies for which VSS scored the requested dimension. The VSS strategy chooses the tool, dimension, score and stopping point. High and low extra observations are ungraded. Only the requested axis is labelled here.

[Reader results](../size-8/README.md) use 674 confirmed primary directions. The corresponding training replays contain 1160 high and 145 low secondary observations. This is the training distribution. There is no secondary reference for the visible visitor stories.

| Policy | Replies | Right | Opposite | Scored | Total | Reader same | Reader all | Extra high | Extra low |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [wireVSS-unused8-copied](../../boundary-v1/visitors/wireVSS-unused8-copied.jsonl) | 1 | 37 | 19 | 56 | 108 | 27 | 61 | 207 | 90 |
| [wireVSS-unused8-copied](../../boundary-v1/visitors/wireVSS-unused8-copied.jsonl) | 3 | 61 | 46 | 107 | 324 | 58 | 186 | 568 | 134 |
| [wireVSS-unused8-copied](../../boundary-v1/visitors/wireVSS-unused8-copied.jsonl) | 5 | 73 | 57 | 130 | 540 | 72 | 311 | 659 | 140 |
| [wireVSS-batch8-copied](../../boundary-v1/visitors/wireVSS-batch8-copied.jsonl) | 1 | 32 | 44 | 76 | 108 | 39 | 61 | 205 | 0 |
| [wireVSS-batch8-copied](../../boundary-v1/visitors/wireVSS-batch8-copied.jsonl) | 3 | 73 | 83 | 156 | 324 | 82 | 186 | 551 | 8 |
| [wireVSS-batch8-copied](../../boundary-v1/visitors/wireVSS-batch8-copied.jsonl) | 5 | 99 | 110 | 209 | 540 | 111 | 311 | 651 | 21 |
| [wireVSS-both8-copied](../../boundary-v1/visitors/wireVSS-both8-copied.jsonl) | 1 | 45 | 42 | 87 | 108 | 49 | 61 | 228 | 0 |
| [wireVSS-both8-copied](../../boundary-v1/visitors/wireVSS-both8-copied.jsonl) | 3 | 101 | 105 | 206 | 324 | 115 | 186 | 614 | 13 |
| [wireVSS-both8-copied](../../boundary-v1/visitors/wireVSS-both8-copied.jsonl) | 5 | 150 | 152 | 302 | 540 | 166 | 311 | 775 | 25 |
| [toolVSS-unused8-sum](../../boundary-v1/visitors/toolVSS-unused8-sum.jsonl) | 1 | 57 | 45 | 102 | 108 | 59 | 61 | 79 | 9 |
| [toolVSS-unused8-sum](../../boundary-v1/visitors/toolVSS-unused8-sum.jsonl) | 3 | 165 | 143 | 308 | 324 | 177 | 186 | 287 | 28 |
| [toolVSS-unused8-sum](../../boundary-v1/visitors/toolVSS-unused8-sum.jsonl) | 5 | 256 | 256 | 512 | 540 | 293 | 311 | 538 | 39 |
| [toolVSS-batch8-sum](../../boundary-v1/visitors/toolVSS-batch8-sum.jsonl) | 1 | 58 | 48 | 106 | 108 | 60 | 61 | 103 | 18 |
| [toolVSS-batch8-sum](../../boundary-v1/visitors/toolVSS-batch8-sum.jsonl) | 3 | 176 | 140 | 316 | 324 | 181 | 186 | 291 | 49 |
| [toolVSS-batch8-sum](../../boundary-v1/visitors/toolVSS-batch8-sum.jsonl) | 5 | 288 | 232 | 520 | 540 | 297 | 311 | 447 | 80 |
| [toolVSS-both8-sum](../../boundary-v1/visitors/toolVSS-both8-sum.jsonl) | 1 | 58 | 48 | 106 | 108 | 60 | 61 | 99 | 18 |
| [toolVSS-both8-sum](../../boundary-v1/visitors/toolVSS-both8-sum.jsonl) | 3 | 174 | 142 | 316 | 324 | 181 | 186 | 282 | 51 |
| [toolVSS-both8-sum](../../boundary-v1/visitors/toolVSS-both8-sum.jsonl) | 5 | 284 | 236 | 520 | 540 | 297 | 311 | 433 | 85 |

[Full counts, per-visitor means and errors](report.json). Rejected and unreachable replies stay in the scheduled denominator. Selection of easy replies can improve conditional accuracy. The independent model cannot be used as a substitute for the joint policy.
