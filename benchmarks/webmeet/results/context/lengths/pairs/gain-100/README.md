# Short and long replies, gain-100

Visible development data. Every row starts with the same 108 single questions. Each short and long reply in a pair has the same intended direction. Both start with a fresh world. A missing estimate and a rejected transaction both count against the full denominator. Additional axes are ungraded.

The majority column counts how many of the same scored replies a constant training majority per axis would get right. The last column counts follow-up questions.

| Policy | Length | Right | Opposite | Neutral | Omitted | Blocked | Majority | Extra | Asks |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [wireVSS-gain100-copied](wireVSS-gain100-copied.jsonl) | short | 25 | 21 | 0 | 49 | 13 | 23 | 10 | 82 |
| [wireVSS-gain100-copied](wireVSS-gain100-copied.jsonl) | long | 44 | 31 | 0 | 4 | 29 | 38 | 354 | 79 |
| [toolVSS-gain100-sum](toolVSS-gain100-sum.jsonl) | short | 14 | 7 | 0 | 78 | 9 | 8 | 1 | 95 |
| [toolVSS-gain100-sum](toolVSS-gain100-sum.jsonl) | long | 69 | 35 | 0 | 0 | 4 | 52 | 190 | 104 |

## Matched change

Percentage point change in correct direction across all scheduled replies, long minus short. The interval is the central 95% of 10,000 paired resamples with seed 731. It treats pairs as independent. The prompts repeat for each direction and the same author wrote all replies. Longer answers may also carry more evidence. This comparison cannot isolate token count or establish real-world accuracy.

| Policy | Both right | Only short | Only long | Change | Interval |
|---|---:|---:|---:|---:|---|
| wireVSS-gain100-copied | 15 | 10 | 29 | 17.59 | [6.48, 28.7] |
| toolVSS-gain100-sum | 6 | 8 | 63 | 50.93 | [38.89, 62.04] |

[Input pairs](../../../../../cases/context/lengths/) · [Readings](../readings.jsonl) · [Recount and hashes](report.json)
