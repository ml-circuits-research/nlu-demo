# Reply-only comparison for input-v1

Visible development. The independent logistic reader receives only reply text. Reader all is correct directions among all scheduled replies. Reader same counts the correct directions on exactly the replies for which VSS scored the requested dimension. The VSS strategy chooses the tool, dimension, score and stopping point. High and low extra observations are ungraded. Only the requested axis is labelled here.

[Reader results](../size-0/README.md) use 402 confirmed primary directions. The corresponding training replays contain 816 high and 107 low secondary observations. This is the training distribution. There is no secondary reference for the visible visitor stories.

| Policy | Replies | Right | Opposite | Scored | Total | Reader same | Reader all | Extra high | Extra low |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [wireVSS-values-copied](../../input-v1/visitors/wireVSS-values-copied.jsonl) | 1 | 56 | 39 | 95 | 108 | 65 | 72 | 152 | 21 |
| [wireVSS-values-copied](../../input-v1/visitors/wireVSS-values-copied.jsonl) | 3 | 137 | 109 | 246 | 324 | 157 | 206 | 372 | 66 |
| [wireVSS-values-copied](../../input-v1/visitors/wireVSS-values-copied.jsonl) | 5 | 205 | 167 | 372 | 540 | 228 | 336 | 554 | 121 |
| [wireVSS-pointer-copied](../../input-v1/visitors/wireVSS-pointer-copied.jsonl) | 1 | 54 | 43 | 97 | 108 | 66 | 72 | 218 | 1 |
| [wireVSS-pointer-copied](../../input-v1/visitors/wireVSS-pointer-copied.jsonl) | 3 | 146 | 119 | 265 | 324 | 169 | 206 | 552 | 14 |
| [wireVSS-pointer-copied](../../input-v1/visitors/wireVSS-pointer-copied.jsonl) | 5 | 233 | 182 | 415 | 540 | 262 | 336 | 869 | 39 |
| [toolVSS-values-sum](../../input-v1/visitors/toolVSS-values-sum.jsonl) | 1 | 48 | 33 | 81 | 108 | 52 | 72 | 66 | 20 |
| [toolVSS-values-sum](../../input-v1/visitors/toolVSS-values-sum.jsonl) | 3 | 137 | 100 | 237 | 324 | 146 | 206 | 216 | 38 |
| [toolVSS-values-sum](../../input-v1/visitors/toolVSS-values-sum.jsonl) | 5 | 204 | 168 | 372 | 540 | 230 | 336 | 361 | 71 |
| [toolVSS-pointer-sum](../../input-v1/visitors/toolVSS-pointer-sum.jsonl) | 1 | 66 | 34 | 100 | 108 | 66 | 72 | 70 | 42 |
| [toolVSS-pointer-sum](../../input-v1/visitors/toolVSS-pointer-sum.jsonl) | 3 | 153 | 112 | 265 | 324 | 168 | 206 | 225 | 95 |
| [toolVSS-pointer-sum](../../input-v1/visitors/toolVSS-pointer-sum.jsonl) | 5 | 218 | 160 | 378 | 540 | 232 | 336 | 372 | 135 |

[Full counts, per-visitor means and errors](report.json). Rejected and unreachable replies stay in the scheduled denominator. Selection of easy replies can improve conditional accuracy. The independent model cannot be used as a substitute for the joint policy.
