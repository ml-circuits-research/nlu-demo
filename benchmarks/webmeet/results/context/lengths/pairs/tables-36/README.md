# Short and long replies, tables-36

Visible development data. Every row starts with the same 108 single questions. Each short and long reply in a pair has the same intended direction. Both start with a fresh world. A missing estimate and a rejected transaction both count against the full denominator. Additional axes are ungraded.

The majority column counts how many of the same scored replies a constant training majority per axis would get right. The last column counts follow-up questions.

| Policy | Length | Right | Opposite | Neutral | Omitted | Blocked | Majority | Extra | Asks |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [wireVSS-tables36-copied](wireVSS-tables36-copied.jsonl) | short | 47 | 27 | 0 | 34 | 0 | 36 | 0 | 108 |
| [wireVSS-tables36-copied](wireVSS-tables36-copied.jsonl) | long | 58 | 29 | 0 | 14 | 7 | 43 | 149 | 101 |
| [toolVSS-tables36-sum](toolVSS-tables36-sum.jsonl) | short | 33 | 23 | 0 | 52 | 0 | 28 | 4 | 108 |
| [toolVSS-tables36-sum](toolVSS-tables36-sum.jsonl) | long | 57 | 42 | 0 | 6 | 3 | 50 | 235 | 105 |

## Matched change

Percentage point change in correct direction across all scheduled replies, long minus short. The interval is the central 95% of 10,000 paired resamples with seed 731. It treats pairs as independent. The prompts repeat for each direction and the same author wrote all replies. Longer answers may also carry more evidence. This comparison cannot isolate token count or establish real-world accuracy.

| Policy | Both right | Only short | Only long | Change | Interval |
|---|---:|---:|---:|---:|---|
| wireVSS-tables36-copied | 23 | 24 | 35 | 10.19 | [-3.7, 24.07] |
| toolVSS-tables36-sum | 19 | 14 | 38 | 22.22 | [10.19, 34.26] |

[Input pairs](../../../../../cases/context/lengths/) · [Readings](../readings.jsonl) · [Recount and hashes](report.json)
