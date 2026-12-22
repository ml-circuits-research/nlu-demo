# Reply-only comparison for interleaved-v1

Visible development. The independent logistic reader receives only reply text. Reader all is correct directions among all scheduled replies. Reader same counts the correct directions on exactly the replies for which VSS scored the requested dimension. The VSS strategy chooses the tool, dimension, score and stopping point. High and low extra observations are ungraded. Only the requested axis is labelled here.

[Reader results](../size-16/README.md) use 892 confirmed primary directions. The corresponding training replays contain 1436 high and 180 low secondary observations. This is the training distribution. There is no secondary reference for the visible visitor stories.

| Policy | Replies | Right | Opposite | Scored | Total | Reader same | Reader all | Extra high | Extra low |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [wireVSS-separate-copied](../../interleaved-v1/visitors/wireVSS-separate-copied.jsonl) | 1 | 51 | 42 | 93 | 108 | 58 | 65 | 387 | 0 |
| [wireVSS-separate-copied](../../interleaved-v1/visitors/wireVSS-separate-copied.jsonl) | 3 | 148 | 129 | 277 | 324 | 165 | 196 | 973 | 30 |
| [wireVSS-separate-copied](../../interleaved-v1/visitors/wireVSS-separate-copied.jsonl) | 5 | 214 | 188 | 402 | 540 | 244 | 329 | 1333 | 71 |
| [wireVSS-interleaved-copied](../../interleaved-v1/visitors/wireVSS-interleaved-copied.jsonl) | 1 | 47 | 39 | 86 | 108 | 51 | 65 | 150 | 17 |
| [wireVSS-interleaved-copied](../../interleaved-v1/visitors/wireVSS-interleaved-copied.jsonl) | 3 | 150 | 108 | 258 | 324 | 151 | 196 | 488 | 77 |
| [wireVSS-interleaved-copied](../../interleaved-v1/visitors/wireVSS-interleaved-copied.jsonl) | 5 | 229 | 174 | 403 | 540 | 237 | 329 | 806 | 106 |
| [toolVSS-separate-sum](../../interleaved-v1/visitors/toolVSS-separate-sum.jsonl) | 1 | 57 | 48 | 105 | 108 | 64 | 65 | 25 | 12 |
| [toolVSS-separate-sum](../../interleaved-v1/visitors/toolVSS-separate-sum.jsonl) | 3 | 179 | 131 | 310 | 324 | 188 | 196 | 81 | 22 |
| [toolVSS-separate-sum](../../interleaved-v1/visitors/toolVSS-separate-sum.jsonl) | 5 | 284 | 217 | 501 | 540 | 309 | 329 | 127 | 32 |
| [toolVSS-interleaved-sum](../../interleaved-v1/visitors/toolVSS-interleaved-sum.jsonl) | 1 | 58 | 47 | 105 | 108 | 63 | 65 | 39 | 4 |
| [toolVSS-interleaved-sum](../../interleaved-v1/visitors/toolVSS-interleaved-sum.jsonl) | 3 | 171 | 141 | 312 | 324 | 189 | 196 | 109 | 16 |
| [toolVSS-interleaved-sum](../../interleaved-v1/visitors/toolVSS-interleaved-sum.jsonl) | 5 | 282 | 226 | 508 | 540 | 312 | 329 | 170 | 22 |

[Full counts, per-visitor means and errors](report.json). Rejected and unreachable replies stay in the scheduled denominator. Selection of easy replies can improve conditional accuracy. The independent model cannot be used as a substitute for the joint policy.
