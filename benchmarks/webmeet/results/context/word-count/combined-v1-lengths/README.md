# Reply-only comparison for combined-v1

Visible development. The independent logistic reader receives only reply text. Reader all is correct directions among all scheduled replies. Reader same counts the correct directions on exactly the replies for which VSS scored the requested dimension. The VSS strategy chooses the tool, dimension, score and stopping point. High and low extra observations are ungraded. Only the requested axis is labelled here.

[Reader results](../size-8/README.md) use 674 confirmed primary directions. The corresponding training replays contain 1160 high and 145 low secondary observations. This is the training distribution. There is no secondary reference for the visible visitor stories.

| Policy | Replies | Right | Opposite | Scored | Total | Reader same | Reader all | Extra high | Extra low |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [wireVSS-repeated8-copied](../../lengths/pairs/combined-v1/wireVSS-repeated8-copied.jsonl) | short | 43 | 33 | 76 | 108 | 45 | 66 | 1 | 2 |
| [wireVSS-repeated8-copied](../../lengths/pairs/combined-v1/wireVSS-repeated8-copied.jsonl) | long | 50 | 52 | 102 | 108 | 56 | 59 | 228 | 0 |
| [wireVSS-pending8-copied](../../lengths/pairs/combined-v1/wireVSS-pending8-copied.jsonl) | short | 52 | 33 | 85 | 108 | 52 | 66 | 7 | 1 |
| [wireVSS-pending8-copied](../../lengths/pairs/combined-v1/wireVSS-pending8-copied.jsonl) | long | 40 | 32 | 72 | 108 | 40 | 59 | 601 | 0 |
| [toolVSS-repeated8-sum](../../lengths/pairs/combined-v1/toolVSS-repeated8-sum.jsonl) | short | 3 | 1 | 4 | 108 | 4 | 66 | 0 | 0 |
| [toolVSS-repeated8-sum](../../lengths/pairs/combined-v1/toolVSS-repeated8-sum.jsonl) | long | 54 | 50 | 104 | 108 | 57 | 59 | 120 | 11 |
| [toolVSS-pending8-sum](../../lengths/pairs/combined-v1/toolVSS-pending8-sum.jsonl) | short | 3 | 1 | 4 | 108 | 3 | 66 | 0 | 0 |
| [toolVSS-pending8-sum](../../lengths/pairs/combined-v1/toolVSS-pending8-sum.jsonl) | long | 52 | 51 | 103 | 108 | 55 | 59 | 108 | 16 |

[Full counts, per-visitor means and errors](report.json). Rejected and unreachable replies stay in the scheduled denominator. Selection of easy replies can improve conditional accuracy. The independent model cannot be used as a substitute for the joint policy.
