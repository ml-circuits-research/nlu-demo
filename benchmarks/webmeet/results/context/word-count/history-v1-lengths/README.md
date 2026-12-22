# Reply-only comparison for history-v1

Visible development. The independent logistic reader receives only reply text. Reader all is correct directions among all scheduled replies. Reader same counts the correct directions on exactly the replies for which VSS scored the requested dimension. The VSS strategy chooses the tool, dimension, score and stopping point. High and low extra observations are ungraded. Only the requested axis is labelled here.

[Reader results](../size-0/README.md) use 402 confirmed primary directions. The corresponding training replays contain 816 high and 107 low secondary observations. This is the training distribution. There is no secondary reference for the visible visitor stories.

| Policy | Replies | Right | Opposite | Scored | Total | Reader same | Reader all | Extra high | Extra low |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [wireVSS-uniform-copied](../../lengths/pairs/history-v1/wireVSS-uniform-copied.jsonl) | short | 44 | 28 | 72 | 108 | 53 | 79 | 7 | 4 |
| [wireVSS-uniform-copied](../../lengths/pairs/history-v1/wireVSS-uniform-copied.jsonl) | long | 57 | 38 | 95 | 108 | 56 | 66 | 170 | 27 |
| [wireVSS-distinct-copied](../../lengths/pairs/history-v1/wireVSS-distinct-copied.jsonl) | short | 45 | 28 | 73 | 108 | 54 | 79 | 9 | 12 |
| [wireVSS-distinct-copied](../../lengths/pairs/history-v1/wireVSS-distinct-copied.jsonl) | long | 47 | 41 | 88 | 108 | 49 | 66 | 163 | 59 |
| [toolVSS-uniform-sum](../../lengths/pairs/history-v1/toolVSS-uniform-sum.jsonl) | short | 4 | 1 | 5 | 108 | 3 | 79 | 0 | 0 |
| [toolVSS-uniform-sum](../../lengths/pairs/history-v1/toolVSS-uniform-sum.jsonl) | long | 30 | 41 | 71 | 108 | 40 | 66 | 179 | 46 |
| [toolVSS-distinct-sum](../../lengths/pairs/history-v1/toolVSS-distinct-sum.jsonl) | short | 3 | 0 | 3 | 108 | 2 | 79 | 0 | 0 |
| [toolVSS-distinct-sum](../../lengths/pairs/history-v1/toolVSS-distinct-sum.jsonl) | long | 25 | 40 | 65 | 108 | 34 | 66 | 177 | 26 |

[Full counts, per-visitor means and errors](report.json). Rejected and unreachable replies stay in the scheduled denominator. Selection of easy replies can improve conditional accuracy. The independent model cannot be used as a substitute for the joint policy.
