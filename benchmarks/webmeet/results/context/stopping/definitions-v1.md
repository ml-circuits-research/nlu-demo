# Decision lengths · definitions-v1

Additional visible diagnostic requested in review 24. Each row has 540 scheduled replies, including 497 verified directions. Above 20 recorded decisions the whole reply fails here, even if it committed. Direction columns count only verified replies with at most 20 decisions. The over-20 column covers all scheduled replies and is also shown within those 497. Do not add it to the failure count a second time. Skipped turns are kept. No runtime limit or original grade was changed.

Beyond 9 counts attempted profile observations exceeding the [maximum in recorded table replies](training.json). Repeated counts turns in that group where an axis was selected twice. Includes rejected attempts. Maximum is the number of decisions, including STOP when predicted. The log also preserves errors, operation counts in the tail, each affected visitor and the immutable input digests.

| Candidate | Invoked | Blocked | Max | Over 20 | Over 20 verified | Beyond 9 | Repeated | Right | Opposite | Failed of 497 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| [wireVSS-defall-split](../definitions-v1/visitors/wireVSS-defall-split.jsonl) | 332 | 207 | 32 | 2 | 2 | 4 | 0 | 122 | 102 | 375 |
| [wireVSS-defasked-split](../definitions-v1/visitors/wireVSS-defasked-split.jsonl) | 256 | 282 | 14 | 0 | 0 | 1 | 1 | 71 | 74 | 426 |
| [wireVSS-defnone-split](../definitions-v1/visitors/wireVSS-defnone-split.jsonl) | 452 | 86 | 14 | 0 | 0 | 2 | 0 | 185 | 191 | 312 |

[Counts and failure records](definitions-v1.json).
