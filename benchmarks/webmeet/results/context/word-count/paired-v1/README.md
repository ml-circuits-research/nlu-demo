# Reply-only comparison for paired-v1

Visible development. The independent logistic reader receives only reply text. Reader all is correct directions among all scheduled replies. Reader same counts the correct directions on exactly the replies for which VSS scored the requested dimension. The VSS strategy chooses the tool, dimension, score and stopping point. High and low extra observations are ungraded. Only the requested axis is labelled here.

[Reader results](../size-0/README.md) use 402 confirmed primary directions. The corresponding training replays contain 816 high and 107 low secondary observations. This is the training distribution. There is no secondary reference for the visible visitor stories.

| Policy | Replies | Right | Opposite | Scored | Total | Reader same | Reader all | Extra high | Extra low |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [wireVSS-repeated-copied](../../paired-v1/visitors/wireVSS-repeated-copied.jsonl) | 1 | 38 | 34 | 72 | 108 | 49 | 72 | 12 | 43 |
| [wireVSS-repeated-copied](../../paired-v1/visitors/wireVSS-repeated-copied.jsonl) | 3 | 101 | 84 | 185 | 324 | 123 | 206 | 14 | 92 |
| [wireVSS-repeated-copied](../../paired-v1/visitors/wireVSS-repeated-copied.jsonl) | 5 | 142 | 118 | 260 | 540 | 165 | 336 | 14 | 136 |
| [wireVSS-pending-copied](../../paired-v1/visitors/wireVSS-pending-copied.jsonl) | 1 | 43 | 32 | 75 | 108 | 50 | 72 | 11 | 54 |
| [wireVSS-pending-copied](../../paired-v1/visitors/wireVSS-pending-copied.jsonl) | 3 | 112 | 86 | 198 | 324 | 129 | 206 | 15 | 124 |
| [wireVSS-pending-copied](../../paired-v1/visitors/wireVSS-pending-copied.jsonl) | 5 | 162 | 119 | 281 | 540 | 178 | 336 | 17 | 185 |
| [toolVSS-repeated-sum](../../paired-v1/visitors/toolVSS-repeated-sum.jsonl) | 1 | 51 | 52 | 103 | 108 | 70 | 72 | 0 | 54 |
| [toolVSS-repeated-sum](../../paired-v1/visitors/toolVSS-repeated-sum.jsonl) | 3 | 145 | 149 | 294 | 324 | 191 | 206 | 2 | 115 |
| [toolVSS-repeated-sum](../../paired-v1/visitors/toolVSS-repeated-sum.jsonl) | 5 | 224 | 224 | 448 | 540 | 283 | 336 | 3 | 161 |
| [toolVSS-pending-sum](../../paired-v1/visitors/toolVSS-pending-sum.jsonl) | 1 | 52 | 49 | 101 | 108 | 67 | 72 | 5 | 57 |
| [toolVSS-pending-sum](../../paired-v1/visitors/toolVSS-pending-sum.jsonl) | 3 | 146 | 143 | 289 | 324 | 185 | 206 | 6 | 138 |
| [toolVSS-pending-sum](../../paired-v1/visitors/toolVSS-pending-sum.jsonl) | 5 | 237 | 226 | 463 | 540 | 285 | 336 | 17 | 207 |

[Full counts, per-visitor means and errors](report.json). Rejected and unreachable replies stay in the scheduled denominator. Selection of easy replies can improve conditional accuracy. The independent model cannot be used as a substitute for the joint policy.
