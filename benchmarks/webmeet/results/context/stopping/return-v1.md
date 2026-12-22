# Decision lengths · return-v1

Additional visible diagnostic requested in review 24. Each row has 540 scheduled replies, including 497 verified directions. Above 20 recorded decisions the whole reply fails here, even if it committed. Direction columns count only verified replies with at most 20 decisions. The over-20 column covers all scheduled replies and is also shown within those 497. Do not add it to the failure count a second time. Skipped turns are kept. No runtime limit or original grade was changed.

Beyond 9 counts attempted profile observations exceeding the [maximum in recorded table replies](training.json). Repeated counts turns in that group where an axis was selected twice. Includes rejected attempts. Maximum is the number of decisions, including STOP when predicted. The log also preserves errors, operation counts in the tail, each affected visitor and the immutable input digests.

| Candidate | Invoked | Blocked | Max | Over 20 | Over 20 verified | Beyond 9 | Repeated | Right | Opposite | Failed of 497 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| [toolVSS-after-sum](../return-v1/visitors/toolVSS-after-sum.jsonl) | 507 | 31 | 6 | 0 | 0 | 0 | 0 | 228 | 171 | 269 |
| [toolVSS-before-sum](../return-v1/visitors/toolVSS-before-sum.jsonl) | 485 | 53 | 7 | 0 | 0 | 0 | 0 | 218 | 159 | 279 |
| [wireVSS-after-copied](../return-v1/visitors/wireVSS-after-copied.jsonl) | 471 | 67 | 9 | 0 | 0 | 0 | 0 | 200 | 153 | 297 |
| [wireVSS-before-copied](../return-v1/visitors/wireVSS-before-copied.jsonl) | 454 | 84 | 15 | 0 | 0 | 1 | 1 | 215 | 137 | 282 |

[Counts and failure records](return-v1.json).
