# Reply-only comparison for refit-v1

Visible development. The independent logistic reader receives only reply text. Reader all is correct directions among all scheduled replies. Reader same counts the correct directions on exactly the replies for which VSS scored the requested dimension. The VSS strategy chooses the tool, dimension, score and stopping point. High and low extra observations are ungraded. Only the requested axis is labelled here.

[Reader results](../size-16/README.md) use 892 confirmed primary directions. The corresponding training replays contain 1436 high and 180 low secondary observations. This is the training distribution. There is no secondary reference for the visible visitor stories.

| Policy | Replies | Right | Opposite | Scored | Total | Reader same | Reader all | Extra high | Extra low |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [wireVSS-refit16-copied](../../refit-v1/visitors/wireVSS-refit16-copied.jsonl) | 1 | 52 | 35 | 87 | 108 | 52 | 65 | 154 | 9 |
| [wireVSS-refit16-copied](../../refit-v1/visitors/wireVSS-refit16-copied.jsonl) | 3 | 174 | 88 | 262 | 324 | 155 | 196 | 501 | 67 |
| [wireVSS-refit16-copied](../../refit-v1/visitors/wireVSS-refit16-copied.jsonl) | 5 | 273 | 147 | 420 | 540 | 251 | 329 | 805 | 169 |
| [toolVSS-refit16-sum](../../refit-v1/visitors/toolVSS-refit16-sum.jsonl) | 1 | 66 | 38 | 104 | 108 | 62 | 65 | 40 | 3 |
| [toolVSS-refit16-sum](../../refit-v1/visitors/toolVSS-refit16-sum.jsonl) | 3 | 188 | 122 | 310 | 324 | 187 | 196 | 118 | 8 |
| [toolVSS-refit16-sum](../../refit-v1/visitors/toolVSS-refit16-sum.jsonl) | 5 | 301 | 198 | 499 | 540 | 304 | 329 | 186 | 12 |

[Full counts, per-visitor means and errors](report.json). Rejected and unreachable replies stay in the scheduled denominator. Selection of easy replies can improve conditional accuracy. The independent model cannot be used as a substitute for the joint policy.
