# Short and long replies, paired-v1

Visible development data. Every row starts with the same 108 single questions. Each short and long reply in a pair has the same intended direction. Both start with a fresh world. A missing estimate and a rejected transaction both count against the full denominator. Additional axes are ungraded.

The majority column counts how many of the same scored replies a constant training majority per axis would get right. The last column counts follow-up questions.

| Policy | Length | Right | Opposite | Neutral | Omitted | Blocked | Majority | Extra | Asks |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [wireVSS-repeated-copied](wireVSS-repeated-copied.jsonl) | short | 19 | 13 | 0 | 32 | 44 | 15 | 22 | 38 |
| [wireVSS-repeated-copied](wireVSS-repeated-copied.jsonl) | long | 26 | 33 | 0 | 3 | 46 | 32 | 89 | 61 |
| [wireVSS-pending-copied](wireVSS-pending-copied.jsonl) | short | 14 | 6 | 0 | 38 | 50 | 12 | 26 | 20 |
| [wireVSS-pending-copied](wireVSS-pending-copied.jsonl) | long | 38 | 35 | 0 | 1 | 34 | 36 | 98 | 74 |
| [toolVSS-repeated-sum](toolVSS-repeated-sum.jsonl) | short | 4 | 1 | 0 | 63 | 40 | 2 | 0 | 26 |
| [toolVSS-repeated-sum](toolVSS-repeated-sum.jsonl) | long | 54 | 43 | 0 | 0 | 11 | 48 | 192 | 95 |
| [toolVSS-pending-sum](toolVSS-pending-sum.jsonl) | short | 4 | 2 | 0 | 45 | 57 | 3 | 2 | 20 |
| [toolVSS-pending-sum](toolVSS-pending-sum.jsonl) | long | 56 | 42 | 0 | 0 | 10 | 50 | 203 | 98 |

## Matched change

Percentage point change in correct direction across all scheduled replies, long minus short. The interval is the central 95% of 10,000 paired resamples with seed 731. It treats pairs as independent. The prompts repeat for each direction and the same author wrote all replies. Longer answers may also carry more evidence. This comparison cannot isolate token count or establish real-world accuracy.

| Policy | Both right | Only short | Only long | Change | Interval |
|---|---:|---:|---:|---:|---|
| wireVSS-repeated-copied | 9 | 10 | 17 | 6.48 | [-2.78, 15.74] |
| wireVSS-pending-copied | 8 | 6 | 30 | 22.22 | [12.96, 32.41] |
| toolVSS-repeated-sum | 3 | 1 | 51 | 46.3 | [36.11, 55.56] |
| toolVSS-pending-sum | 3 | 1 | 53 | 48.15 | [37.96, 57.41] |

[Input pairs](../../../../../cases/context/lengths/) · [Readings](../readings.jsonl) · [Recount and hashes](report.json)
