# Reply-only comparison for balance-v1

Visible development. The independent logistic reader receives only reply text. Reader all is correct directions among all scheduled replies. Reader same counts the correct directions on exactly the replies for which VSS scored the requested dimension. The VSS strategy chooses the tool, dimension, score and stopping point. High and low extra observations are ungraded. Only the requested axis is labelled here.

[Reader results](../size-0/README.md) use 402 confirmed primary directions. The corresponding training replays contain 816 high and 107 low secondary observations. This is the training distribution. There is no secondary reference for the visible visitor stories.

| Policy | Replies | Right | Opposite | Scored | Total | Reader same | Reader all | Extra high | Extra low |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [wireVSS-allscore-copied](../../balance-v1/visitors/wireVSS-allscore-copied.jsonl) | 1 | 14 | 12 | 26 | 108 | 16 | 72 | 110 | 12 |
| [wireVSS-allscore-copied](../../balance-v1/visitors/wireVSS-allscore-copied.jsonl) | 3 | 21 | 17 | 38 | 324 | 24 | 206 | 135 | 13 |
| [wireVSS-allscore-copied](../../balance-v1/visitors/wireVSS-allscore-copied.jsonl) | 5 | 22 | 19 | 41 | 540 | 26 | 336 | 137 | 13 |
| [wireVSS-askedscore-copied](../../balance-v1/visitors/wireVSS-askedscore-copied.jsonl) | 1 | 37 | 22 | 59 | 108 | 39 | 72 | 33 | 75 |
| [wireVSS-askedscore-copied](../../balance-v1/visitors/wireVSS-askedscore-copied.jsonl) | 3 | 72 | 43 | 115 | 324 | 75 | 206 | 68 | 137 |
| [wireVSS-askedscore-copied](../../balance-v1/visitors/wireVSS-askedscore-copied.jsonl) | 5 | 79 | 53 | 132 | 540 | 88 | 336 | 69 | 152 |
| [toolVSS-allscore-sum](../../balance-v1/visitors/toolVSS-allscore-sum.jsonl) | 1 | 28 | 19 | 47 | 108 | 30 | 72 | 35 | 5 |
| [toolVSS-allscore-sum](../../balance-v1/visitors/toolVSS-allscore-sum.jsonl) | 3 | 41 | 37 | 78 | 324 | 48 | 206 | 76 | 7 |
| [toolVSS-allscore-sum](../../balance-v1/visitors/toolVSS-allscore-sum.jsonl) | 5 | 52 | 46 | 98 | 540 | 60 | 336 | 108 | 10 |
| [toolVSS-askedscore-sum](../../balance-v1/visitors/toolVSS-askedscore-sum.jsonl) | 1 | 24 | 17 | 41 | 108 | 27 | 72 | 31 | 10 |
| [toolVSS-askedscore-sum](../../balance-v1/visitors/toolVSS-askedscore-sum.jsonl) | 3 | 56 | 29 | 85 | 324 | 56 | 206 | 76 | 26 |
| [toolVSS-askedscore-sum](../../balance-v1/visitors/toolVSS-askedscore-sum.jsonl) | 5 | 73 | 44 | 117 | 540 | 75 | 336 | 137 | 46 |

[Full counts, per-visitor means and errors](report.json). Rejected and unreachable replies stay in the scheduled denominator. Selection of easy replies can improve conditional accuracy. The independent model cannot be used as a substitute for the joint policy.
