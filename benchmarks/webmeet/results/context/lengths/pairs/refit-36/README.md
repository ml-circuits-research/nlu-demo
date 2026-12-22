# Short and long replies, refit-36

Visible development data. Every row starts with the same 108 single questions. Each short and long reply in a pair has the same intended direction. Both start with a fresh world. A missing estimate and a rejected transaction both count against the full denominator. Additional axes are ungraded.

The majority column counts how many of the same scored replies a constant training majority per axis would get right. The last column counts follow-up questions.

| Policy | Length | Right | Opposite | Neutral | Omitted | Blocked | Majority | Extra | Asks |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [wireVSS-refit36-copied](wireVSS-refit36-copied.jsonl) | short | 33 | 14 | 0 | 48 | 13 | 23 | 9 | 82 |
| [wireVSS-refit36-copied](wireVSS-refit36-copied.jsonl) | long | 37 | 36 | 0 | 6 | 29 | 36 | 318 | 79 |
| [toolVSS-refit36-sum](toolVSS-refit36-sum.jsonl) | short | 15 | 6 | 0 | 78 | 9 | 8 | 1 | 95 |
| [toolVSS-refit36-sum](toolVSS-refit36-sum.jsonl) | long | 61 | 36 | 0 | 7 | 4 | 50 | 198 | 104 |

## Matched change

Percentage point change in correct direction across all scheduled replies, long minus short. The interval is the central 95% of 10,000 paired resamples with seed 731. It treats pairs as independent. The prompts repeat for each direction and the same author wrote all replies. Longer answers may also carry more evidence. This comparison cannot isolate token count or establish real-world accuracy.

| Policy | Both right | Only short | Only long | Change | Interval |
|---|---:|---:|---:|---:|---|
| wireVSS-refit36-copied | 18 | 15 | 19 | 3.7 | [-6.48, 13.89] |
| toolVSS-refit36-sum | 7 | 8 | 54 | 42.59 | [30.56, 53.7] |

[Input pairs](../../../../../cases/context/lengths/) · [Readings](../readings.jsonl) · [Recount and hashes](report.json)
