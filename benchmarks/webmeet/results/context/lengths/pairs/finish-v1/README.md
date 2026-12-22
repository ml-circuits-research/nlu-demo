# Short and long replies, finish-v1

Visible development data. Every row starts with the same 108 single questions. Each short and long reply in a pair has the same intended direction. Both start with a fresh world. A missing estimate and a rejected transaction both count against the full denominator. Additional axes are ungraded.

The majority column counts how many of the same scored replies a constant training majority per axis would get right. The last column counts follow-up questions.

| Policy | Length | Right | Opposite | Neutral | Omitted | Blocked | Majority | Extra | Asks |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [wireVSS-finish16-copied](wireVSS-finish16-copied.jsonl) | short | 30 | 21 | 0 | 48 | 9 | 25 | 7 | 88 |
| [wireVSS-finish16-copied](wireVSS-finish16-copied.jsonl) | long | 57 | 42 | 0 | 6 | 3 | 50 | 94 | 105 |
| [toolVSS-finish16-sum](toolVSS-finish16-sum.jsonl) | short | 7 | 3 | 0 | 88 | 10 | 3 | 0 | 93 |
| [toolVSS-finish16-sum](toolVSS-finish16-sum.jsonl) | long | 63 | 42 | 0 | 0 | 3 | 52 | 97 | 105 |

## Matched change

Percentage point change in correct direction across all scheduled replies, long minus short. The interval is the central 95% of 10,000 paired resamples with seed 731. It treats pairs as independent. The prompts repeat for each direction and the same author wrote all replies. Longer answers may also carry more evidence. This comparison cannot isolate token count or establish real-world accuracy.

| Policy | Both right | Only short | Only long | Change | Interval |
|---|---:|---:|---:|---:|---|
| wireVSS-finish16-copied | 23 | 7 | 34 | 25.0 | [13.89, 35.19] |
| toolVSS-finish16-sum | 3 | 4 | 60 | 51.85 | [40.74, 62.04] |

[Input pairs](../../../../../cases/context/lengths/) · [Readings](../readings.jsonl) · [Recount and hashes](report.json)
