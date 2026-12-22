# Decision lengths · input-v1

Additional visible diagnostic requested in review 24. Each row has 540 scheduled replies, including 497 verified directions. Above 20 recorded decisions the whole reply fails here, even if it committed. Direction columns count only verified replies with at most 20 decisions. The over-20 column covers all scheduled replies and is also shown within those 497. Do not add it to the failure count a second time. Skipped turns are kept. No runtime limit or original grade was changed.

Beyond 9 counts attempted profile observations exceeding the [maximum in recorded table replies](training.json). Repeated counts turns in that group where an axis was selected twice. Includes rejected attempts. Maximum is the number of decisions, including STOP when predicted. The log also preserves errors, operation counts in the tail, each affected visitor and the immutable input digests.

| Candidate | Invoked | Blocked | Max | Over 20 | Over 20 verified | Beyond 9 | Repeated | Right | Opposite | Failed of 497 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| [toolVSS-pointer-sum](../input-v1/visitors/toolVSS-pointer-sum.jsonl) | 467 | 71 | 7 | 0 | 0 | 0 | 0 | 196 | 153 | 301 |
| [toolVSS-values-sum](../input-v1/visitors/toolVSS-values-sum.jsonl) | 466 | 72 | 8 | 0 | 0 | 0 | 0 | 190 | 154 | 307 |
| [wireVSS-pointer-copied](../input-v1/visitors/wireVSS-pointer-copied.jsonl) | 480 | 58 | 16 | 0 | 0 | 5 | 4 | 220 | 161 | 277 |
| [wireVSS-values-copied](../input-v1/visitors/wireVSS-values-copied.jsonl) | 431 | 107 | 12 | 0 | 0 | 1 | 1 | 191 | 149 | 306 |

[Counts and failure records](input-v1.json).
