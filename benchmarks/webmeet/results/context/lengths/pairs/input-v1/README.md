# Short and long replies, input-v1

Visible development data. Every row starts with the same 108 single questions. Each short and long reply in a pair has the same intended direction. Both start with a fresh world. A missing estimate and a rejected transaction both count against the full denominator. Additional axes are ungraded.

The majority column counts how many of the same scored replies a constant training majority per axis would get right. The last column counts follow-up questions.

| Policy | Length | Right | Opposite | Neutral | Omitted | Blocked | Majority | Extra | Asks |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [wireVSS-values-copied](wireVSS-values-copied.jsonl) | short | 27 | 18 | 0 | 36 | 27 | 21 | 40 | 31 |
| [wireVSS-values-copied](wireVSS-values-copied.jsonl) | long | 43 | 34 | 0 | 4 | 27 | 38 | 255 | 81 |
| [wireVSS-pointer-copied](wireVSS-pointer-copied.jsonl) | short | 46 | 24 | 0 | 20 | 18 | 32 | 76 | 71 |
| [wireVSS-pointer-copied](wireVSS-pointer-copied.jsonl) | long | 45 | 40 | 0 | 7 | 16 | 46 | 389 | 92 |
| [toolVSS-values-sum](toolVSS-values-sum.jsonl) | short | 1 | 0 | 0 | 45 | 62 | 1 | 0 | 5 |
| [toolVSS-values-sum](toolVSS-values-sum.jsonl) | long | 48 | 40 | 0 | 2 | 18 | 44 | 279 | 89 |
| [toolVSS-pointer-sum](toolVSS-pointer-sum.jsonl) | short | 7 | 3 | 0 | 65 | 33 | 4 | 2 | 37 |
| [toolVSS-pointer-sum](toolVSS-pointer-sum.jsonl) | long | 42 | 33 | 0 | 0 | 33 | 35 | 227 | 75 |

## Matched change

Percentage point change in correct direction across all scheduled replies, long minus short. The interval is the central 95% of 10,000 paired resamples with seed 731. It treats pairs as independent. The prompts repeat for each direction and the same author wrote all replies. Longer answers may also carry more evidence. This comparison cannot isolate token count or establish real-world accuracy.

| Policy | Both right | Only short | Only long | Change | Interval |
|---|---:|---:|---:|---:|---|
| wireVSS-values-copied | 12 | 15 | 31 | 14.81 | [2.78, 26.85] |
| wireVSS-pointer-copied | 22 | 24 | 23 | -0.93 | [-13.89, 11.11] |
| toolVSS-values-sum | 0 | 1 | 48 | 43.52 | [34.26, 53.7] |
| toolVSS-pointer-sum | 1 | 6 | 41 | 32.41 | [21.3, 43.52] |

[Input pairs](../../../../../cases/context/lengths/) · [Readings](../readings.jsonl) · [Recount and hashes](report.json)
