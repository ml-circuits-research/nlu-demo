# Decision lengths · mixed-v1

Additional visible diagnostic requested in review 24. Each row has 540 scheduled replies, including 497 verified directions. Above 20 recorded decisions the whole reply fails here, even if it committed. Direction columns count only verified replies with at most 20 decisions. The over-20 column covers all scheduled replies and is also shown within those 497. Do not add it to the failure count a second time. Skipped turns are kept. No runtime limit or original grade was changed.

Beyond 9 counts attempted profile observations exceeding the [maximum in recorded table replies](training.json). Repeated counts turns in that group where an axis was selected twice. Includes rejected attempts. Maximum is the number of decisions, including STOP when predicted. The log also preserves errors, operation counts in the tail, each affected visitor and the immutable input digests.

| Candidate | Invoked | Blocked | Max | Over 20 | Over 20 verified | Beyond 9 | Repeated | Right | Opposite | Failed of 497 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| [toolVSS-masked-sum](../mixed-v1/visitors/toolVSS-masked-sum.jsonl) | 107 | 432 | 4 | 0 | 0 | 0 | 0 | 44 | 41 | 453 |
| [toolVSS-mixed-sum](../mixed-v1/visitors/toolVSS-mixed-sum.jsonl) | 107 | 432 | 4 | 0 | 0 | 0 | 0 | 50 | 39 | 447 |
| [wireVSS-masked-copied](../mixed-v1/visitors/wireVSS-masked-copied.jsonl) | 107 | 432 | 32 | 9 | 9 | 33 | 11 | 30 | 23 | 467 |
| [wireVSS-mixed-copied](../mixed-v1/visitors/wireVSS-mixed-copied.jsonl) | 107 | 432 | 52 | 35 | 33 | 73 | 18 | 23 | 26 | 474 |
| [wireVSS-mixed-relative](../mixed-v1/visitors/wireVSS-mixed-relative.jsonl) | 107 | 432 | 55 | 62 | 57 | 91 | 36 | 13 | 15 | 484 |
| [wireVSS-mixed-split](../mixed-v1/visitors/wireVSS-mixed-split.jsonl) | 107 | 432 | 56 | 68 | 61 | 87 | 48 | 9 | 7 | 488 |

[Counts and failure records](mixed-v1.json).
