# Decision lengths · combined-v1

Additional visible diagnostic requested in review 24. Each row has 540 scheduled replies, including 497 verified directions. Above 20 recorded decisions the whole reply fails here, even if it committed. Direction columns count only verified replies with at most 20 decisions. The over-20 column covers all scheduled replies and is also shown within those 497. Do not add it to the failure count a second time. Skipped turns are kept. No runtime limit or original grade was changed.

Beyond 9 counts attempted profile observations exceeding the [maximum in recorded table replies](training.json). Repeated counts turns in that group where an axis was selected twice. Includes rejected attempts. Maximum is the number of decisions, including STOP when predicted. The log also preserves errors, operation counts in the tail, each affected visitor and the immutable input digests.

| Candidate | Invoked | Blocked | Max | Over 20 | Over 20 verified | Beyond 9 | Repeated | Right | Opposite | Failed of 497 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| [toolVSS-pending8-sum](../combined-v1/visitors/toolVSS-pending8-sum.jsonl) | 522 | 16 | 5 | 0 | 0 | 0 | 0 | 257 | 173 | 240 |
| [toolVSS-repeated8-sum](../combined-v1/visitors/toolVSS-repeated8-sum.jsonl) | 528 | 10 | 6 | 0 | 0 | 0 | 0 | 273 | 171 | 224 |
| [wireVSS-pending8-copied](../combined-v1/visitors/wireVSS-pending8-copied.jsonl) | 498 | 41 | 26 | 4 | 4 | 10 | 2 | 231 | 202 | 266 |
| [wireVSS-repeated8-copied](../combined-v1/visitors/wireVSS-repeated8-copied.jsonl) | 529 | 9 | 16 | 0 | 0 | 2 | 0 | 270 | 194 | 227 |

[Counts and failure records](combined-v1.json).
