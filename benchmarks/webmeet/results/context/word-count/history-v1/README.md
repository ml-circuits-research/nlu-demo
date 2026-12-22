# Reply-only comparison for history-v1

Visible development. The independent logistic reader receives only reply text. Reader all is correct directions among all scheduled replies. Reader same counts the correct directions on exactly the replies for which VSS scored the requested dimension. The VSS strategy chooses the tool, dimension, score and stopping point. High and low extra observations are ungraded. Only the requested axis is labelled here.

[Reader results](../size-0/README.md) use 402 confirmed primary directions. The corresponding training replays contain 816 high and 107 low secondary observations. This is the training distribution. There is no secondary reference for the visible visitor stories.

| Policy | Replies | Right | Opposite | Scored | Total | Reader same | Reader all | Extra high | Extra low |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [wireVSS-uniform-copied](../../history-v1/visitors/wireVSS-uniform-copied.jsonl) | 1 | 52 | 42 | 94 | 108 | 61 | 72 | 74 | 12 |
| [wireVSS-uniform-copied](../../history-v1/visitors/wireVSS-uniform-copied.jsonl) | 3 | 158 | 111 | 269 | 324 | 170 | 206 | 121 | 40 |
| [wireVSS-uniform-copied](../../history-v1/visitors/wireVSS-uniform-copied.jsonl) | 5 | 242 | 185 | 427 | 540 | 264 | 336 | 146 | 74 |
| [wireVSS-distinct-copied](../../history-v1/visitors/wireVSS-distinct-copied.jsonl) | 1 | 47 | 43 | 90 | 108 | 60 | 72 | 77 | 36 |
| [wireVSS-distinct-copied](../../history-v1/visitors/wireVSS-distinct-copied.jsonl) | 3 | 143 | 109 | 252 | 324 | 161 | 206 | 125 | 77 |
| [wireVSS-distinct-copied](../../history-v1/visitors/wireVSS-distinct-copied.jsonl) | 5 | 221 | 167 | 388 | 540 | 238 | 336 | 155 | 127 |
| [toolVSS-uniform-sum](../../history-v1/visitors/toolVSS-uniform-sum.jsonl) | 1 | 62 | 37 | 99 | 108 | 66 | 72 | 75 | 31 |
| [toolVSS-uniform-sum](../../history-v1/visitors/toolVSS-uniform-sum.jsonl) | 3 | 160 | 115 | 275 | 324 | 174 | 206 | 221 | 70 |
| [toolVSS-uniform-sum](../../history-v1/visitors/toolVSS-uniform-sum.jsonl) | 5 | 241 | 191 | 432 | 540 | 267 | 336 | 355 | 100 |
| [toolVSS-distinct-sum](../../history-v1/visitors/toolVSS-distinct-sum.jsonl) | 1 | 61 | 39 | 100 | 108 | 67 | 72 | 82 | 27 |
| [toolVSS-distinct-sum](../../history-v1/visitors/toolVSS-distinct-sum.jsonl) | 3 | 164 | 118 | 282 | 324 | 178 | 206 | 220 | 68 |
| [toolVSS-distinct-sum](../../history-v1/visitors/toolVSS-distinct-sum.jsonl) | 5 | 241 | 201 | 442 | 540 | 273 | 336 | 327 | 105 |

[Full counts, per-visitor means and errors](report.json). Rejected and unreachable replies stay in the scheduled denominator. Selection of easy replies can improve conditional accuracy. The independent model cannot be used as a substitute for the joint policy.
