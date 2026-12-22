# Short and long replies, return-v1

Visible development data. Every row starts with the same 108 single questions. Each short and long reply in a pair has the same intended direction. Both start with a fresh world. A missing estimate and a rejected transaction both count against the full denominator. Additional axes are ungraded.

The majority column counts how many of the same scored replies a constant training majority per axis would get right. The last column counts follow-up questions.

| Policy | Length | Right | Opposite | Neutral | Omitted | Blocked | Majority | Extra | Asks |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [wireVSS-before-copied](wireVSS-before-copied.jsonl) | short | 22 | 17 | 0 | 24 | 45 | 16 | 37 | 41 |
| [wireVSS-before-copied](wireVSS-before-copied.jsonl) | long | 49 | 42 | 0 | 10 | 7 | 45 | 221 | 101 |
| [wireVSS-after-copied](wireVSS-after-copied.jsonl) | short | 19 | 18 | 0 | 28 | 43 | 15 | 43 | 42 |
| [wireVSS-after-copied](wireVSS-after-copied.jsonl) | long | 45 | 41 | 0 | 9 | 13 | 41 | 192 | 95 |
| [toolVSS-before-sum](toolVSS-before-sum.jsonl) | short | 7 | 1 | 0 | 62 | 38 | 4 | 1 | 32 |
| [toolVSS-before-sum](toolVSS-before-sum.jsonl) | long | 57 | 40 | 0 | 1 | 10 | 49 | 204 | 97 |
| [toolVSS-after-sum](toolVSS-after-sum.jsonl) | short | 4 | 1 | 0 | 67 | 36 | 2 | 0 | 38 |
| [toolVSS-after-sum](toolVSS-after-sum.jsonl) | long | 56 | 47 | 0 | 0 | 5 | 51 | 196 | 103 |

## Matched change

Percentage point change in correct direction across all scheduled replies, long minus short. The interval is the central 95% of 10,000 paired resamples with seed 731. It treats pairs as independent. The prompts repeat for each direction and the same author wrote all replies. Longer answers may also carry more evidence. This comparison cannot isolate token count or establish real-world accuracy.

| Policy | Both right | Only short | Only long | Change | Interval |
|---|---:|---:|---:|---:|---|
| wireVSS-before-copied | 11 | 11 | 38 | 25.0 | [12.96, 37.04] |
| wireVSS-after-copied | 5 | 14 | 40 | 24.07 | [11.11, 36.11] |
| toolVSS-before-sum | 4 | 3 | 53 | 46.3 | [36.11, 56.48] |
| toolVSS-after-sum | 0 | 4 | 56 | 48.15 | [37.04, 58.33] |

[Input pairs](../../../../../cases/context/lengths/) · [Readings](../readings.jsonl) · [Recount and hashes](report.json)
