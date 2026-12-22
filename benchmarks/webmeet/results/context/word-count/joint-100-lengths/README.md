# Reply-only comparison for joint-100

Visible development. The independent logistic reader receives only reply text. Reader all is correct directions among all scheduled replies. Reader same counts the correct directions on exactly the replies for which VSS scored the requested dimension. The VSS strategy chooses the tool, dimension, score and stopping point. High and low extra observations are ungraded. Only the requested axis is labelled here.

[Reader results](../size-100/README.md) use 3029 confirmed primary directions. The corresponding training replays contain 4394 high and 584 low secondary observations. This is the training distribution. There is no secondary reference for the visible visitor stories.

| Policy | Replies | Right | Opposite | Scored | Total | Reader same | Reader all | Extra high | Extra low |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [wireVSS-joint100-copied](../../lengths/pairs/joint-100/wireVSS-joint100-copied.jsonl) | short | 26 | 19 | 45 | 108 | 33 | 72 | 11 | 1 |
| [wireVSS-joint100-copied](../../lengths/pairs/joint-100/wireVSS-joint100-copied.jsonl) | long | 40 | 28 | 68 | 108 | 49 | 77 | 362 | 0 |
| [toolVSS-joint100-sum](../../lengths/pairs/joint-100/toolVSS-joint100-sum.jsonl) | short | 15 | 6 | 21 | 108 | 15 | 72 | 1 | 0 |
| [toolVSS-joint100-sum](../../lengths/pairs/joint-100/toolVSS-joint100-sum.jsonl) | long | 60 | 43 | 103 | 108 | 72 | 77 | 178 | 13 |

[Full counts, per-visitor means and errors](report.json). Rejected and unreachable replies stay in the scheduled denominator. Selection of easy replies can improve conditional accuracy. The independent model cannot be used as a substitute for the joint policy.
