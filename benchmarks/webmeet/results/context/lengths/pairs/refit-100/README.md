# Short and long replies, refit-100

Visible development data. Every row starts with the same 108 single questions. Each short and long reply in a pair has the same intended direction. Both start with a fresh world. A missing estimate and a rejected transaction both count against the full denominator. Additional axes are ungraded.

The majority column counts how many of the same scored replies a constant training majority per axis would get right. The last column counts follow-up questions.

| Policy | Length | Right | Opposite | Neutral | Omitted | Blocked | Majority | Extra | Asks |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [wireVSS-refit100-copied](wireVSS-refit100-copied.jsonl) | short | 33 | 12 | 0 | 50 | 13 | 23 | 12 | 82 |
| [wireVSS-refit100-copied](wireVSS-refit100-copied.jsonl) | long | 36 | 29 | 0 | 14 | 29 | 32 | 336 | 79 |
| [toolVSS-refit100-sum](toolVSS-refit100-sum.jsonl) | short | 17 | 4 | 0 | 78 | 9 | 8 | 1 | 95 |
| [toolVSS-refit100-sum](toolVSS-refit100-sum.jsonl) | long | 50 | 29 | 0 | 22 | 7 | 40 | 203 | 101 |

## Matched change

Percentage point change in correct direction across all scheduled replies, long minus short. The interval is the central 95% of 10,000 paired resamples with seed 731. It treats pairs as independent. The prompts repeat for each direction and the same author wrote all replies. Longer answers may also carry more evidence. This comparison cannot isolate token count or establish real-world accuracy.

| Policy | Both right | Only short | Only long | Change | Interval |
|---|---:|---:|---:|---:|---|
| wireVSS-refit100-copied | 14 | 19 | 22 | 2.78 | [-8.33, 13.89] |
| toolVSS-refit100-sum | 8 | 9 | 42 | 30.56 | [18.52, 41.67] |

[Input pairs](../../../../../cases/context/lengths/) · [Readings](../readings.jsonl) · [Recount and hashes](report.json)
