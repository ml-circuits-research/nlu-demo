# Decision lengths · original

Additional visible diagnostic requested in review 24. Each row has 540 scheduled replies, including 497 verified directions. Above 20 recorded decisions the whole reply fails here, even if it committed. Direction columns count only verified replies with at most 20 decisions. The over-20 column covers all scheduled replies and is also shown within those 497. Do not add it to the failure count a second time. Skipped turns are kept. No runtime limit or original grade was changed.

Beyond 9 counts attempted profile observations exceeding the [maximum in recorded table replies](training.json). Repeated counts turns in that group where an axis was selected twice. Includes rejected attempts. Maximum is the number of decisions, including STOP when predicted. The log also preserves errors, operation counts in the tail, each affected visitor and the immutable input digests.

| Candidate | Invoked | Blocked | Max | Over 20 | Over 20 verified | Beyond 9 | Repeated | Right | Opposite | Failed of 497 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| [toolVSS-adjacent](../visitors/toolVSS-adjacent.jsonl) | 520 | 18 | 4 | 0 | 0 | 0 | 0 | 6 | 3 | 491 |
| [toolVSS-full](../visitors/toolVSS-full.jsonl) | 520 | 18 | 4 | 0 | 0 | 0 | 0 | 6 | 1 | 491 |
| [toolVSS-lexical](../visitors/toolVSS-lexical.jsonl) | 520 | 18 | 4 | 0 | 0 | 0 | 0 | 5 | 2 | 492 |
| [toolVSS-state](../visitors/toolVSS-state.jsonl) | 524 | 14 | 4 | 0 | 0 | 0 | 0 | 3 | 8 | 494 |
| [toolVSS-withoutKinds](../visitors/toolVSS-withoutKinds.jsonl) | 528 | 10 | 4 | 0 | 0 | 0 | 0 | 13 | 6 | 484 |
| [wireVSS-adjacent](../visitors/wireVSS-adjacent.jsonl) | 512 | 26 | 4 | 0 | 0 | 0 | 0 | 193 | 158 | 304 |
| [wireVSS-full](../visitors/wireVSS-full.jsonl) | 501 | 37 | 4 | 0 | 0 | 0 | 0 | 160 | 168 | 337 |
| [wireVSS-lexical](../visitors/wireVSS-lexical.jsonl) | 513 | 25 | 4 | 0 | 0 | 0 | 0 | 203 | 183 | 294 |
| [wireVSS-state](../visitors/wireVSS-state.jsonl) | 527 | 11 | 4 | 0 | 0 | 0 | 0 | 125 | 129 | 372 |
| [wireVSS-withoutKinds](../visitors/wireVSS-withoutKinds.jsonl) | 516 | 22 | 4 | 0 | 0 | 0 | 0 | 121 | 93 | 376 |

[Counts and failure records](original.json).
