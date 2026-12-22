# Reply-only comparison for role-fit-v1

Visible development. The independent logistic reader receives only reply text. Reader all is correct directions among all scheduled replies. Reader same counts the correct directions on exactly the replies for which VSS scored the requested dimension. The VSS strategy chooses the tool, dimension, score and stopping point. High and low extra observations are ungraded. Only the requested axis is labelled here.

[Reader results](../size-16/README.md) use 892 confirmed primary directions. The corresponding training replays contain 1436 high and 180 low secondary observations. This is the training distribution. There is no secondary reference for the visible visitor stories.

| Policy | Replies | Right | Opposite | Scored | Total | Reader same | Reader all | Extra high | Extra low |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [wireVSS-solo16-copied](../../role-fit-v1/visitors/wireVSS-solo16-copied.jsonl) | 1 | 50 | 36 | 86 | 108 | 51 | 65 | 168 | 0 |
| [wireVSS-solo16-copied](../../role-fit-v1/visitors/wireVSS-solo16-copied.jsonl) | 3 | 151 | 109 | 260 | 324 | 153 | 196 | 572 | 7 |
| [wireVSS-solo16-copied](../../role-fit-v1/visitors/wireVSS-solo16-copied.jsonl) | 5 | 222 | 182 | 404 | 540 | 242 | 329 | 965 | 10 |
| [wireVSS-wide16-copied](../../role-fit-v1/visitors/wireVSS-wide16-copied.jsonl) | 1 | 50 | 36 | 86 | 108 | 51 | 65 | 168 | 0 |
| [wireVSS-wide16-copied](../../role-fit-v1/visitors/wireVSS-wide16-copied.jsonl) | 3 | 150 | 109 | 259 | 324 | 152 | 196 | 574 | 7 |
| [wireVSS-wide16-copied](../../role-fit-v1/visitors/wireVSS-wide16-copied.jsonl) | 5 | 221 | 182 | 403 | 540 | 241 | 329 | 967 | 10 |
| [toolVSS-solo16-sum](../../role-fit-v1/visitors/toolVSS-solo16-sum.jsonl) | 1 | 59 | 46 | 105 | 108 | 63 | 65 | 40 | 3 |
| [toolVSS-solo16-sum](../../role-fit-v1/visitors/toolVSS-solo16-sum.jsonl) | 3 | 168 | 143 | 311 | 324 | 189 | 196 | 115 | 10 |
| [toolVSS-solo16-sum](../../role-fit-v1/visitors/toolVSS-solo16-sum.jsonl) | 5 | 266 | 238 | 504 | 540 | 308 | 329 | 184 | 11 |
| [toolVSS-wide16-sum](../../role-fit-v1/visitors/toolVSS-wide16-sum.jsonl) | 1 | 59 | 46 | 105 | 108 | 63 | 65 | 40 | 3 |
| [toolVSS-wide16-sum](../../role-fit-v1/visitors/toolVSS-wide16-sum.jsonl) | 3 | 168 | 143 | 311 | 324 | 189 | 196 | 115 | 10 |
| [toolVSS-wide16-sum](../../role-fit-v1/visitors/toolVSS-wide16-sum.jsonl) | 5 | 267 | 237 | 504 | 540 | 308 | 329 | 184 | 11 |

[Full counts, per-visitor means and errors](report.json). Rejected and unreachable replies stay in the scheduled denominator. Selection of easy replies can improve conditional accuracy. The independent model cannot be used as a substitute for the joint policy.
