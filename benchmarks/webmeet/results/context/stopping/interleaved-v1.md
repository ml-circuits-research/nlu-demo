# Decision lengths · interleaved-v1

Additional visible diagnostic requested in review 24. Each row has 540 scheduled replies, including 497 verified directions. Above 20 recorded decisions the whole reply fails here, even if it committed. Direction columns count only verified replies with at most 20 decisions. The over-20 column covers all scheduled replies and is also shown within those 497. Do not add it to the failure count a second time. Skipped turns are kept. No runtime limit or original grade was changed.

Beyond 9 counts attempted profile observations exceeding the [maximum in recorded table replies](training.json). Repeated counts turns in that group where an axis was selected twice. Includes rejected attempts. Maximum is the number of decisions, including STOP when predicted. The log also preserves errors, operation counts in the tail, each affected visitor and the immutable input digests.

| Candidate | Invoked | Blocked | Max | Over 20 | Over 20 verified | Beyond 9 | Repeated | Right | Opposite | Failed of 497 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| [toolVSS-interleaved-sum](../interleaved-v1/visitors/toolVSS-interleaved-sum.jsonl) | 532 | 6 | 6 | 0 | 0 | 0 | 0 | 251 | 216 | 246 |
| [toolVSS-separate-sum](../interleaved-v1/visitors/toolVSS-separate-sum.jsonl) | 528 | 10 | 6 | 0 | 0 | 0 | 0 | 254 | 205 | 243 |
| [wireVSS-interleaved-copied](../interleaved-v1/visitors/wireVSS-interleaved-copied.jsonl) | 464 | 74 | 55 | 16 | 14 | 33 | 18 | 210 | 155 | 287 |
| [wireVSS-separate-copied](../interleaved-v1/visitors/wireVSS-separate-copied.jsonl) | 483 | 55 | 50 | 10 | 9 | 41 | 13 | 197 | 172 | 300 |

[Counts and failure records](interleaved-v1.json).
