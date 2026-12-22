# Reply-only comparison for joint-100

Visible development. The independent logistic reader receives only reply text. Reader all is correct directions among all scheduled replies. Reader same counts the correct directions on exactly the replies for which VSS scored the requested dimension. The VSS strategy chooses the tool, dimension, score and stopping point. High and low extra observations are ungraded. Only the requested axis is labelled here.

[Reader results](../size-100/README.md) use 3029 confirmed primary directions. The corresponding training replays contain 4394 high and 584 low secondary observations. This is the training distribution. There is no secondary reference for the visible visitor stories.

| Policy | Replies | Right | Opposite | Scored | Total | Reader same | Reader all | Extra high | Extra low |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [wireVSS-joint100-copied](../../joint-100/visitors/wireVSS-joint100-copied.jsonl) | 1 | 50 | 36 | 86 | 108 | 58 | 72 | 166 | 2 |
| [wireVSS-joint100-copied](../../joint-100/visitors/wireVSS-joint100-copied.jsonl) | 3 | 158 | 101 | 259 | 324 | 168 | 212 | 567 | 17 |
| [wireVSS-joint100-copied](../../joint-100/visitors/wireVSS-joint100-copied.jsonl) | 5 | 236 | 168 | 404 | 540 | 257 | 346 | 959 | 20 |
| [toolVSS-joint100-sum](../../joint-100/visitors/toolVSS-joint100-sum.jsonl) | 1 | 72 | 33 | 105 | 108 | 70 | 72 | 41 | 2 |
| [toolVSS-joint100-sum](../../joint-100/visitors/toolVSS-joint100-sum.jsonl) | 3 | 200 | 112 | 312 | 324 | 207 | 212 | 118 | 7 |
| [toolVSS-joint100-sum](../../joint-100/visitors/toolVSS-joint100-sum.jsonl) | 5 | 315 | 190 | 505 | 540 | 327 | 346 | 188 | 7 |

[Full counts, per-visitor means and errors](report.json). Rejected and unreachable replies stay in the scheduled denominator. Selection of easy replies can improve conditional accuracy. The independent model cannot be used as a substitute for the joint policy.
