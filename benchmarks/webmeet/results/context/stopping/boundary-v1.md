# Decision lengths · boundary-v1

Additional visible diagnostic requested in review 24. Each row has 540 scheduled replies, including 497 verified directions. Above 20 recorded decisions the whole reply fails here, even if it committed. Direction columns count only verified replies with at most 20 decisions. The over-20 column covers all scheduled replies and is also shown within those 497. Do not add it to the failure count a second time. Skipped turns are kept. No runtime limit or original grade was changed.

Beyond 9 counts attempted profile observations exceeding the [maximum in recorded table replies](training.json). Repeated counts turns in that group where an axis was selected twice. Includes rejected attempts. Maximum is the number of decisions, including STOP when predicted. The log also preserves errors, operation counts in the tail, each affected visitor and the immutable input digests.

| Candidate | Invoked | Blocked | Max | Over 20 | Over 20 verified | Beyond 9 | Repeated | Right | Opposite | Failed of 497 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| [toolVSS-batch8-sum](../boundary-v1/visitors/toolVSS-batch8-sum.jsonl) | 526 | 12 | 7 | 0 | 0 | 0 | 0 | 255 | 222 | 242 |
| [toolVSS-both8-sum](../boundary-v1/visitors/toolVSS-both8-sum.jsonl) | 526 | 12 | 7 | 0 | 0 | 0 | 0 | 252 | 225 | 245 |
| [toolVSS-unused8-sum](../boundary-v1/visitors/toolVSS-unused8-sum.jsonl) | 528 | 10 | 7 | 0 | 0 | 0 | 0 | 243 | 227 | 254 |
| [wireVSS-batch8-copied](../boundary-v1/visitors/wireVSS-batch8-copied.jsonl) | 296 | 242 | 49 | 22 | 20 | 64 | 44 | 88 | 99 | 409 |
| [wireVSS-both8-copied](../boundary-v1/visitors/wireVSS-both8-copied.jsonl) | 364 | 174 | 45 | 24 | 22 | 52 | 32 | 132 | 139 | 365 |
| [wireVSS-unused8-copied](../boundary-v1/visitors/wireVSS-unused8-copied.jsonl) | 230 | 309 | 57 | 88 | 79 | 121 | 89 | 62 | 45 | 435 |

[Counts and failure records](boundary-v1.json).
