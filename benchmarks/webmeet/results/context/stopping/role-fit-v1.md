# Decision lengths · role-fit-v1

Additional visible diagnostic requested in review 24. Each row has 540 scheduled replies, including 497 verified directions. Above 20 recorded decisions the whole reply fails here, even if it committed. Direction columns count only verified replies with at most 20 decisions. The over-20 column covers all scheduled replies and is also shown within those 497. Do not add it to the failure count a second time. Skipped turns are kept. No runtime limit or original grade was changed.

Beyond 9 counts attempted profile observations exceeding the [maximum in recorded table replies](training.json). Repeated counts turns in that group where an axis was selected twice. Includes rejected attempts. Maximum is the number of decisions, including STOP when predicted. The log also preserves errors, operation counts in the tail, each affected visitor and the immutable input digests.

| Candidate | Invoked | Blocked | Max | Over 20 | Over 20 verified | Beyond 9 | Repeated | Right | Opposite | Failed of 497 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| [toolVSS-solo16-sum](../role-fit-v1/visitors/toolVSS-solo16-sum.jsonl) | 532 | 6 | 6 | 0 | 0 | 0 | 0 | 250 | 214 | 247 |
| [toolVSS-wide16-sum](../role-fit-v1/visitors/toolVSS-wide16-sum.jsonl) | 532 | 6 | 6 | 0 | 0 | 0 | 0 | 251 | 213 | 246 |
| [wireVSS-solo16-copied](../role-fit-v1/visitors/wireVSS-solo16-copied.jsonl) | 470 | 68 | 47 | 16 | 14 | 33 | 17 | 208 | 159 | 289 |
| [wireVSS-wide16-copied](../role-fit-v1/visitors/wireVSS-wide16-copied.jsonl) | 470 | 68 | 47 | 16 | 14 | 33 | 17 | 207 | 159 | 290 |

[Counts and failure records](role-fit-v1.json).
