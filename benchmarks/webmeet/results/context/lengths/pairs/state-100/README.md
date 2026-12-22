# Short and long replies, state-100

Visible development data. Every row starts with the same 108 single questions. Each short and long reply in a pair has the same intended direction. Both start with a fresh world. A missing estimate and a rejected transaction both count against the full denominator. Additional axes are ungraded.

The majority column counts how many of the same scored replies a constant training majority per axis would get right. The last column counts follow-up questions.

| Policy | Length | Right | Opposite | Neutral | Omitted | Blocked | Majority | Extra | Asks |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [wireVSS-state100-copied](wireVSS-state100-copied.jsonl) | short | 30 | 14 | 0 | 48 | 16 | 23 | 23 | 76 |
| [wireVSS-state100-copied](wireVSS-state100-copied.jsonl) | long | 1 | 0 | 0 | 10 | 97 | 1 | 11 | 10 |
| [toolVSS-state100-sum](toolVSS-state100-sum.jsonl) | short | 29 | 15 | 0 | 53 | 11 | 20 | 20 | 91 |
| [toolVSS-state100-sum](toolVSS-state100-sum.jsonl) | long | 0 | 1 | 0 | 6 | 101 | 0 | 5 | 7 |

## Matched change

Percentage point change in correct direction across all scheduled replies, long minus short. The interval is the central 95% of 10,000 paired resamples with seed 731. It treats pairs as independent. The prompts repeat for each direction and the same author wrote all replies. Longer answers may also carry more evidence. This comparison cannot isolate token count or establish real-world accuracy.

| Policy | Both right | Only short | Only long | Change | Interval |
|---|---:|---:|---:|---:|---|
| wireVSS-state100-copied | 0 | 30 | 1 | -26.85 | [-35.19, -18.52] |
| toolVSS-state100-sum | 0 | 29 | 0 | -26.85 | [-35.19, -18.52] |

[Input pairs](../../../../../cases/context/lengths/) · [Readings](../readings.jsonl) · [Recount and hashes](report.json)
