# Decision lengths · history-v1

Additional visible diagnostic requested in review 24. Each row has 540 scheduled replies, including 497 verified directions. Above 20 recorded decisions the whole reply fails here, even if it committed. Direction columns count only verified replies with at most 20 decisions. The over-20 column covers all scheduled replies and is also shown within those 497. Do not add it to the failure count a second time. Skipped turns are kept. No runtime limit or original grade was changed.

Beyond 9 counts attempted profile observations exceeding the [maximum in recorded table replies](training.json). Repeated counts turns in that group where an axis was selected twice. Includes rejected attempts. Maximum is the number of decisions, including STOP when predicted. The log also preserves errors, operation counts in the tail, each affected visitor and the immutable input digests.

| Candidate | Invoked | Blocked | Max | Over 20 | Over 20 verified | Beyond 9 | Repeated | Right | Opposite | Failed of 497 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| [toolVSS-distinct-sum](../history-v1/visitors/toolVSS-distinct-sum.jsonl) | 478 | 60 | 7 | 0 | 0 | 0 | 0 | 224 | 182 | 273 |
| [toolVSS-uniform-sum](../history-v1/visitors/toolVSS-uniform-sum.jsonl) | 470 | 68 | 8 | 0 | 0 | 0 | 0 | 225 | 172 | 272 |
| [wireVSS-distinct-copied](../history-v1/visitors/wireVSS-distinct-copied.jsonl) | 444 | 94 | 12 | 0 | 0 | 0 | 0 | 194 | 159 | 303 |
| [wireVSS-uniform-copied](../history-v1/visitors/wireVSS-uniform-copied.jsonl) | 472 | 66 | 10 | 0 | 0 | 0 | 0 | 215 | 174 | 282 |

[Counts and failure records](history-v1.json).
