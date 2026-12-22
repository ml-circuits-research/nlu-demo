# Decision lengths · tables-v2

Additional visible diagnostic requested in review 24. Each row has 540 scheduled replies, including 497 verified directions. Above 20 recorded decisions the whole reply fails here, even if it committed. Direction columns count only verified replies with at most 20 decisions. The over-20 column covers all scheduled replies and is also shown within those 497. Do not add it to the failure count a second time. Skipped turns are kept. No runtime limit or original grade was changed.

Beyond 9 counts attempted profile observations exceeding the [maximum in recorded table replies](training.json). Repeated counts turns in that group where an axis was selected twice. Includes rejected attempts. Maximum is the number of decisions, including STOP when predicted. The log also preserves errors, operation counts in the tail, each affected visitor and the immutable input digests.

| Candidate | Invoked | Blocked | Max | Over 20 | Over 20 verified | Beyond 9 | Repeated | Right | Opposite | Failed of 497 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| [toolVSS-tables100-sum](../tables-v2/visitors/toolVSS-tables100-sum.jsonl) | 532 | 6 | 7 | 0 | 0 | 0 | 0 | 244 | 154 | 253 |
| [wireVSS-tables100-copied](../tables-v2/visitors/wireVSS-tables100-copied.jsonl) | 522 | 16 | 56 | 9 | 7 | 11 | 4 | 253 | 167 | 244 |

[Counts and failure records](tables-v2.json).
