# Reply-only comparison for interleaved-v1

Visible development. The independent logistic reader receives only reply text. Reader all is correct directions among all scheduled replies. Reader same counts the correct directions on exactly the replies for which VSS scored the requested dimension. The VSS strategy chooses the tool, dimension, score and stopping point. High and low extra observations are ungraded. Only the requested axis is labelled here.

[Reader results](../size-16/README.md) use 892 confirmed primary directions. The corresponding training replays contain 1436 high and 180 low secondary observations. This is the training distribution. There is no secondary reference for the visible visitor stories.

| Policy | Replies | Right | Opposite | Scored | Total | Reader same | Reader all | Extra high | Extra low |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [wireVSS-separate-copied](../../lengths/pairs/interleaved-v1/wireVSS-separate-copied.jsonl) | short | 26 | 22 | 48 | 108 | 33 | 69 | 18 | 1 |
| [wireVSS-separate-copied](../../lengths/pairs/interleaved-v1/wireVSS-separate-copied.jsonl) | long | 38 | 31 | 69 | 108 | 44 | 66 | 833 | 0 |
| [wireVSS-interleaved-copied](../../lengths/pairs/interleaved-v1/wireVSS-interleaved-copied.jsonl) | short | 25 | 21 | 46 | 108 | 32 | 69 | 7 | 3 |
| [wireVSS-interleaved-copied](../../lengths/pairs/interleaved-v1/wireVSS-interleaved-copied.jsonl) | long | 40 | 35 | 75 | 108 | 47 | 66 | 343 | 7 |
| [toolVSS-separate-sum](../../lengths/pairs/interleaved-v1/toolVSS-separate-sum.jsonl) | short | 20 | 8 | 28 | 108 | 18 | 69 | 1 | 0 |
| [toolVSS-separate-sum](../../lengths/pairs/interleaved-v1/toolVSS-separate-sum.jsonl) | long | 58 | 46 | 104 | 108 | 63 | 66 | 91 | 84 |
| [toolVSS-interleaved-sum](../../lengths/pairs/interleaved-v1/toolVSS-interleaved-sum.jsonl) | short | 13 | 8 | 21 | 108 | 13 | 69 | 1 | 0 |
| [toolVSS-interleaved-sum](../../lengths/pairs/interleaved-v1/toolVSS-interleaved-sum.jsonl) | long | 56 | 48 | 104 | 108 | 63 | 66 | 143 | 45 |

[Full counts, per-visitor means and errors](report.json). Rejected and unreachable replies stay in the scheduled denominator. Selection of easy replies can improve conditional accuracy. The independent model cannot be used as a substitute for the joint policy.
