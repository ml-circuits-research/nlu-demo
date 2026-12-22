# Decision lengths · tables-v1

Additional visible diagnostic requested in review 24. Each row has 540 scheduled replies, including 497 verified directions. Above 20 recorded decisions the whole reply fails here, even if it committed. Direction columns count only verified replies with at most 20 decisions. The over-20 column covers all scheduled replies and is also shown within those 497. Do not add it to the failure count a second time. Skipped turns are kept. No runtime limit or original grade was changed.

Beyond 9 counts attempted profile observations exceeding the [maximum in recorded table replies](training.json). Repeated counts turns in that group where an axis was selected twice. Includes rejected attempts. Maximum is the number of decisions, including STOP when predicted. The log also preserves errors, operation counts in the tail, each affected visitor and the immutable input digests.

| Candidate | Invoked | Blocked | Max | Over 20 | Over 20 verified | Beyond 9 | Repeated | Right | Opposite | Failed of 497 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| [toolVSS-tables8-sum](../tables-v1/visitors/toolVSS-tables8-sum.jsonl) | 526 | 12 | 7 | 0 | 0 | 0 | 0 | 243 | 224 | 254 |
| [wireVSS-tables8-copied](../tables-v1/visitors/wireVSS-tables8-copied.jsonl) | 179 | 360 | 55 | 72 | 67 | 103 | 91 | 29 | 30 | 468 |

[Counts and failure records](tables-v1.json).
