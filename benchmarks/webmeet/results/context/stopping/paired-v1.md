# Decision lengths · paired-v1

Additional visible diagnostic requested in review 24. Each row has 540 scheduled replies, including 497 verified directions. Above 20 recorded decisions the whole reply fails here, even if it committed. Direction columns count only verified replies with at most 20 decisions. The over-20 column covers all scheduled replies and is also shown within those 497. Do not add it to the failure count a second time. Skipped turns are kept. No runtime limit or original grade was changed.

Beyond 9 counts attempted profile observations exceeding the [maximum in recorded table replies](training.json). Repeated counts turns in that group where an axis was selected twice. Includes rejected attempts. Maximum is the number of decisions, including STOP when predicted. The log also preserves errors, operation counts in the tail, each affected visitor and the immutable input digests.

| Candidate | Invoked | Blocked | Max | Over 20 | Over 20 verified | Beyond 9 | Repeated | Right | Opposite | Failed of 497 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| [toolVSS-pending-sum](../paired-v1/visitors/toolVSS-pending-sum.jsonl) | 491 | 47 | 7 | 0 | 0 | 0 | 0 | 207 | 218 | 290 |
| [toolVSS-repeated-sum](../paired-v1/visitors/toolVSS-repeated-sum.jsonl) | 502 | 36 | 6 | 0 | 0 | 0 | 0 | 195 | 216 | 302 |
| [wireVSS-pending-copied](../paired-v1/visitors/wireVSS-pending-copied.jsonl) | 365 | 173 | 8 | 0 | 0 | 0 | 0 | 139 | 112 | 358 |
| [wireVSS-repeated-copied](../paired-v1/visitors/wireVSS-repeated-copied.jsonl) | 345 | 194 | 9 | 0 | 0 | 0 | 0 | 118 | 113 | 379 |

[Counts and failure records](paired-v1.json).
