# Short and long replies, joint-100

Visible development data. Every row starts with the same 108 single questions. Each short and long reply in a pair has the same intended direction. Both start with a fresh world. A missing estimate and a rejected transaction both count against the full denominator. Additional axes are ungraded.

The majority column counts how many of the same scored replies a constant training majority per axis would get right. The last column counts follow-up questions.

| Policy | Length | Right | Opposite | Neutral | Omitted | Blocked | Majority | Extra | Asks |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [wireVSS-joint100-copied](wireVSS-joint100-copied.jsonl) | short | 26 | 19 | 0 | 50 | 13 | 23 | 12 | 82 |
| [wireVSS-joint100-copied](wireVSS-joint100-copied.jsonl) | long | 40 | 28 | 0 | 10 | 30 | 32 | 362 | 78 |
| [toolVSS-joint100-sum](toolVSS-joint100-sum.jsonl) | short | 15 | 6 | 0 | 78 | 9 | 8 | 1 | 95 |
| [toolVSS-joint100-sum](toolVSS-joint100-sum.jsonl) | long | 60 | 43 | 0 | 1 | 4 | 52 | 191 | 104 |

## Matched change

Percentage point change in correct direction across all scheduled replies, long minus short. The interval is the central 95% of 10,000 paired resamples with seed 731. It treats pairs as independent. The prompts repeat for each direction and the same author wrote all replies. Longer answers may also carry more evidence. This comparison cannot isolate token count or establish real-world accuracy.

| Policy | Both right | Only short | Only long | Change | Interval |
|---|---:|---:|---:|---:|---|
| wireVSS-joint100-copied | 16 | 10 | 24 | 12.96 | [2.78, 23.15] |
| toolVSS-joint100-sum | 6 | 9 | 54 | 41.67 | [29.63, 53.7] |

[Input pairs](../../../../../cases/context/lengths/) · [Readings](../readings.jsonl) · [Recount and hashes](report.json)
