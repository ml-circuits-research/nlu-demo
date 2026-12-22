# Decision lengths · consensus-v1

Additional visible diagnostic requested in review 24. Each row has 540 scheduled replies, including 497 verified directions. Above 20 recorded decisions the whole reply fails here, even if it committed. Direction columns count only verified replies with at most 20 decisions. The over-20 column covers all scheduled replies and is also shown within those 497. Do not add it to the failure count a second time. Skipped turns are kept. No runtime limit or original grade was changed.

Beyond 9 counts attempted profile observations exceeding the [maximum in recorded table replies](training.json). Repeated counts turns in that group where an axis was selected twice. Includes rejected attempts. Maximum is the number of decisions, including STOP when predicted. The log also preserves errors, operation counts in the tail, each affected visitor and the immutable input digests.

| Candidate | Invoked | Blocked | Max | Over 20 | Over 20 verified | Beyond 9 | Repeated | Right | Opposite | Failed of 497 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| [toolVSS-agreed-sum](../consensus-v1/visitors/toolVSS-agreed-sum.jsonl) | 458 | 80 | 7 | 0 | 0 | 0 | 0 | 184 | 175 | 313 |
| [toolVSS-complete-sum](../consensus-v1/visitors/toolVSS-complete-sum.jsonl) | 463 | 75 | 7 | 0 | 0 | 0 | 0 | 186 | 177 | 311 |
| [toolVSS-target-sum](../consensus-v1/visitors/toolVSS-target-sum.jsonl) | 458 | 80 | 7 | 0 | 0 | 0 | 0 | 184 | 172 | 313 |
| [wireVSS-agreed-copied](../consensus-v1/visitors/wireVSS-agreed-copied.jsonl) | 416 | 122 | 10 | 0 | 0 | 0 | 0 | 169 | 154 | 328 |
| [wireVSS-complete-copied](../consensus-v1/visitors/wireVSS-complete-copied.jsonl) | 380 | 158 | 14 | 0 | 0 | 1 | 1 | 164 | 118 | 333 |
| [wireVSS-target-copied](../consensus-v1/visitors/wireVSS-target-copied.jsonl) | 405 | 133 | 9 | 0 | 0 | 0 | 0 | 177 | 137 | 320 |

[Counts and failure records](consensus-v1.json).
