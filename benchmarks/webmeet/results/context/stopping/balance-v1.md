# Decision lengths · balance-v1

Additional visible diagnostic requested in review 24. Each row has 540 scheduled replies, including 497 verified directions. Above 20 recorded decisions the whole reply fails here, even if it committed. Direction columns count only verified replies with at most 20 decisions. The over-20 column covers all scheduled replies and is also shown within those 497. Do not add it to the failure count a second time. Skipped turns are kept. No runtime limit or original grade was changed.

Beyond 9 counts attempted profile observations exceeding the [maximum in recorded table replies](training.json). Repeated counts turns in that group where an axis was selected twice. Includes rejected attempts. Maximum is the number of decisions, including STOP when predicted. The log also preserves errors, operation counts in the tail, each affected visitor and the immutable input digests.

| Candidate | Invoked | Blocked | Max | Over 20 | Over 20 verified | Beyond 9 | Repeated | Right | Opposite | Failed of 497 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| [toolVSS-allscore-sum](../balance-v1/visitors/toolVSS-allscore-sum.jsonl) | 205 | 334 | 7 | 0 | 0 | 0 | 0 | 46 | 43 | 451 |
| [toolVSS-askedscore-sum](../balance-v1/visitors/toolVSS-askedscore-sum.jsonl) | 224 | 315 | 8 | 0 | 0 | 0 | 0 | 67 | 38 | 430 |
| [wireVSS-allscore-copied](../balance-v1/visitors/wireVSS-allscore-copied.jsonl) | 145 | 393 | 32 | 8 | 8 | 20 | 16 | 20 | 15 | 477 |
| [wireVSS-askedscore-copied](../balance-v1/visitors/wireVSS-askedscore-copied.jsonl) | 236 | 302 | 37 | 8 | 8 | 22 | 17 | 69 | 50 | 428 |

[Counts and failure records](balance-v1.json).
