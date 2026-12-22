# Reply-only comparison for paired-v1

Visible development. The independent logistic reader receives only reply text. Reader all is correct directions among all scheduled replies. Reader same counts the correct directions on exactly the replies for which VSS scored the requested dimension. The VSS strategy chooses the tool, dimension, score and stopping point. High and low extra observations are ungraded. Only the requested axis is labelled here.

[Reader results](../size-0/README.md) use 402 confirmed primary directions. The corresponding training replays contain 816 high and 107 low secondary observations. This is the training distribution. There is no secondary reference for the visible visitor stories.

| Policy | Replies | Right | Opposite | Scored | Total | Reader same | Reader all | Extra high | Extra low |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [wireVSS-repeated-copied](../../lengths/pairs/paired-v1/wireVSS-repeated-copied.jsonl) | short | 19 | 13 | 32 | 108 | 26 | 79 | 1 | 21 |
| [wireVSS-repeated-copied](../../lengths/pairs/paired-v1/wireVSS-repeated-copied.jsonl) | long | 26 | 33 | 59 | 108 | 33 | 66 | 26 | 63 |
| [wireVSS-pending-copied](../../lengths/pairs/paired-v1/wireVSS-pending-copied.jsonl) | short | 14 | 6 | 20 | 108 | 17 | 79 | 15 | 11 |
| [wireVSS-pending-copied](../../lengths/pairs/paired-v1/wireVSS-pending-copied.jsonl) | long | 38 | 35 | 73 | 108 | 44 | 66 | 22 | 76 |
| [toolVSS-repeated-sum](../../lengths/pairs/paired-v1/toolVSS-repeated-sum.jsonl) | short | 4 | 1 | 5 | 108 | 3 | 79 | 0 | 0 |
| [toolVSS-repeated-sum](../../lengths/pairs/paired-v1/toolVSS-repeated-sum.jsonl) | long | 54 | 43 | 97 | 108 | 56 | 66 | 1 | 191 |
| [toolVSS-pending-sum](../../lengths/pairs/paired-v1/toolVSS-pending-sum.jsonl) | short | 4 | 2 | 6 | 108 | 4 | 79 | 1 | 1 |
| [toolVSS-pending-sum](../../lengths/pairs/paired-v1/toolVSS-pending-sum.jsonl) | long | 56 | 42 | 98 | 108 | 58 | 66 | 6 | 197 |

[Full counts, per-visitor means and errors](report.json). Rejected and unreachable replies stay in the scheduled denominator. Selection of easy replies can improve conditional accuracy. The independent model cannot be used as a substitute for the joint policy.
