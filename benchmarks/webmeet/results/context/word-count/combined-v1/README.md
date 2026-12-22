# Reply-only comparison for combined-v1

Visible development. The independent logistic reader receives only reply text. Reader all is correct directions among all scheduled replies. Reader same counts the correct directions on exactly the replies for which VSS scored the requested dimension. The VSS strategy chooses the tool, dimension, score and stopping point. High and low extra observations are ungraded. Only the requested axis is labelled here.

[Reader results](../size-8/README.md) use 674 confirmed primary directions. The corresponding training replays contain 1160 high and 145 low secondary observations. This is the training distribution. There is no secondary reference for the visible visitor stories.

| Policy | Replies | Right | Opposite | Scored | Total | Reader same | Reader all | Extra high | Extra low |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [wireVSS-repeated8-copied](../../combined-v1/visitors/wireVSS-repeated8-copied.jsonl) | 1 | 56 | 41 | 97 | 108 | 58 | 61 | 42 | 0 |
| [wireVSS-repeated8-copied](../../combined-v1/visitors/wireVSS-repeated8-copied.jsonl) | 3 | 167 | 135 | 302 | 324 | 178 | 186 | 79 | 0 |
| [wireVSS-repeated8-copied](../../combined-v1/visitors/wireVSS-repeated8-copied.jsonl) | 5 | 283 | 221 | 504 | 540 | 296 | 311 | 120 | 0 |
| [wireVSS-pending8-copied](../../combined-v1/visitors/wireVSS-pending8-copied.jsonl) | 1 | 47 | 51 | 98 | 108 | 55 | 61 | 185 | 1 |
| [wireVSS-pending8-copied](../../combined-v1/visitors/wireVSS-pending8-copied.jsonl) | 3 | 157 | 132 | 289 | 324 | 162 | 186 | 348 | 2 |
| [wireVSS-pending8-copied](../../combined-v1/visitors/wireVSS-pending8-copied.jsonl) | 5 | 248 | 226 | 474 | 540 | 267 | 311 | 485 | 4 |
| [toolVSS-repeated8-sum](../../combined-v1/visitors/toolVSS-repeated8-sum.jsonl) | 1 | 61 | 36 | 97 | 108 | 57 | 61 | 17 | 3 |
| [toolVSS-repeated8-sum](../../combined-v1/visitors/toolVSS-repeated8-sum.jsonl) | 3 | 182 | 110 | 292 | 324 | 172 | 186 | 59 | 10 |
| [toolVSS-repeated8-sum](../../combined-v1/visitors/toolVSS-repeated8-sum.jsonl) | 5 | 293 | 191 | 484 | 540 | 284 | 311 | 87 | 16 |
| [toolVSS-pending8-sum](../../combined-v1/visitors/toolVSS-pending8-sum.jsonl) | 1 | 58 | 35 | 93 | 108 | 53 | 61 | 14 | 3 |
| [toolVSS-pending8-sum](../../combined-v1/visitors/toolVSS-pending8-sum.jsonl) | 3 | 173 | 112 | 285 | 324 | 167 | 186 | 55 | 9 |
| [toolVSS-pending8-sum](../../combined-v1/visitors/toolVSS-pending8-sum.jsonl) | 5 | 277 | 192 | 469 | 540 | 271 | 311 | 87 | 12 |

[Full counts, per-visitor means and errors](report.json). Rejected and unreachable replies stay in the scheduled denominator. Selection of easy replies can improve conditional accuracy. The independent model cannot be used as a substitute for the joint policy.
