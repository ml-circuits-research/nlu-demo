# Reply-only comparison for abstain-v1

Visible development. The independent logistic reader receives only reply text. Reader all is correct directions among all scheduled replies. Reader same counts the correct directions on exactly the replies for which VSS scored the requested dimension. The VSS strategy chooses the tool, dimension, score and stopping point. High and low extra observations are ungraded. Only the requested axis is labelled here.

[Reader results](../size-16/README.md) use 892 confirmed primary directions. The corresponding training replays contain 1436 high and 180 low secondary observations. This is the training distribution. There is no secondary reference for the visible visitor stories.

| Policy | Replies | Right | Opposite | Scored | Total | Reader same | Reader all | Extra high | Extra low |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [wireVSS-control16-copied](../../abstain-v1/visitors/wireVSS-control16-copied.jsonl) | 1 | 57 | 39 | 96 | 108 | 58 | 65 | 93 | 6 |
| [wireVSS-control16-copied](../../abstain-v1/visitors/wireVSS-control16-copied.jsonl) | 3 | 178 | 120 | 298 | 324 | 177 | 196 | 288 | 28 |
| [wireVSS-control16-copied](../../abstain-v1/visitors/wireVSS-control16-copied.jsonl) | 5 | 287 | 209 | 496 | 540 | 298 | 329 | 475 | 65 |
| [wireVSS-abstain16-copied](../../abstain-v1/visitors/wireVSS-abstain16-copied.jsonl) | 1 | 48 | 27 | 75 | 108 | 50 | 65 | 72 | 1 |
| [wireVSS-abstain16-copied](../../abstain-v1/visitors/wireVSS-abstain16-copied.jsonl) | 3 | 148 | 110 | 258 | 324 | 158 | 196 | 318 | 34 |
| [wireVSS-abstain16-copied](../../abstain-v1/visitors/wireVSS-abstain16-copied.jsonl) | 5 | 248 | 195 | 443 | 540 | 272 | 329 | 564 | 79 |
| [toolVSS-control16-sum](../../abstain-v1/visitors/toolVSS-control16-sum.jsonl) | 1 | 61 | 40 | 101 | 108 | 61 | 65 | 23 | 3 |
| [toolVSS-control16-sum](../../abstain-v1/visitors/toolVSS-control16-sum.jsonl) | 3 | 173 | 126 | 299 | 324 | 181 | 196 | 65 | 7 |
| [toolVSS-control16-sum](../../abstain-v1/visitors/toolVSS-control16-sum.jsonl) | 5 | 281 | 218 | 499 | 540 | 306 | 329 | 106 | 11 |
| [toolVSS-abstain16-sum](../../abstain-v1/visitors/toolVSS-abstain16-sum.jsonl) | 1 | 41 | 27 | 68 | 108 | 45 | 65 | 4 | 1 |
| [toolVSS-abstain16-sum](../../abstain-v1/visitors/toolVSS-abstain16-sum.jsonl) | 3 | 130 | 91 | 221 | 324 | 141 | 196 | 19 | 3 |
| [toolVSS-abstain16-sum](../../abstain-v1/visitors/toolVSS-abstain16-sum.jsonl) | 5 | 208 | 159 | 367 | 540 | 241 | 329 | 32 | 5 |

[Full counts, per-visitor means and errors](report.json). Rejected and unreachable replies stay in the scheduled denominator. Selection of easy replies can improve conditional accuracy. The independent model cannot be used as a substitute for the joint policy.
