# Reply-only comparison for state-100

Visible development. The independent logistic reader receives only reply text. Reader all is correct directions among all scheduled replies. Reader same counts the correct directions on exactly the replies for which VSS scored the requested dimension. The VSS strategy chooses the tool, dimension, score and stopping point. High and low extra observations are ungraded. Only the requested axis is labelled here.

[Reader results](../size-100/README.md) use 3029 confirmed primary directions. The corresponding training replays contain 4394 high and 584 low secondary observations. This is the training distribution. There is no secondary reference for the visible visitor stories.

| Policy | Replies | Right | Opposite | Scored | Total | Reader same | Reader all | Extra high | Extra low |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [wireVSS-state100-copied](../../state-100/visitors/wireVSS-state100-copied.jsonl) | 1 | 30 | 21 | 51 | 108 | 32 | 72 | 155 | 45 |
| [wireVSS-state100-copied](../../state-100/visitors/wireVSS-state100-copied.jsonl) | 3 | 46 | 36 | 82 | 324 | 52 | 212 | 238 | 94 |
| [wireVSS-state100-copied](../../state-100/visitors/wireVSS-state100-copied.jsonl) | 5 | 52 | 42 | 94 | 540 | 58 | 346 | 261 | 95 |
| [toolVSS-state100-sum](../../state-100/visitors/toolVSS-state100-sum.jsonl) | 1 | 31 | 22 | 53 | 108 | 36 | 72 | 187 | 38 |
| [toolVSS-state100-sum](../../state-100/visitors/toolVSS-state100-sum.jsonl) | 3 | 81 | 52 | 133 | 324 | 89 | 212 | 418 | 85 |
| [toolVSS-state100-sum](../../state-100/visitors/toolVSS-state100-sum.jsonl) | 5 | 103 | 61 | 164 | 540 | 113 | 346 | 552 | 96 |

[Full counts, per-visitor means and errors](report.json). Rejected and unreachable replies stay in the scheduled denominator. Selection of easy replies can improve conditional accuracy. The independent model cannot be used as a substitute for the joint policy.
