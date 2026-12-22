# Decision lengths · constant-v1

Additional visible diagnostic requested in review 24. Each row has 540 scheduled replies, including 497 verified directions. Above 20 recorded decisions the whole reply fails here, even if it committed. Direction columns count only verified replies with at most 20 decisions. The over-20 column covers all scheduled replies and is also shown within those 497. Do not add it to the failure count a second time. Skipped turns are kept. No runtime limit or original grade was changed.

Beyond 9 counts attempted profile observations exceeding the [maximum in recorded table replies](training.json). Repeated counts turns in that group where an axis was selected twice. Includes rejected attempts. Maximum is the number of decisions, including STOP when predicted. The log also preserves errors, operation counts in the tail, each affected visitor and the immutable input digests.

| Candidate | Invoked | Blocked | Max | Over 20 | Over 20 verified | Beyond 9 | Repeated | Right | Opposite | Failed of 497 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| [toolVSS-constant-sum](../constant-v1/visitors/toolVSS-constant-sum.jsonl) | 480 | 58 | 7 | 0 | 0 | 0 | 0 | 186 | 189 | 311 |
| [wireVSS-constant-copied](../constant-v1/visitors/wireVSS-constant-copied.jsonl) | 407 | 131 | 10 | 0 | 0 | 0 | 0 | 176 | 141 | 321 |

[Counts and failure records](constant-v1.json).
