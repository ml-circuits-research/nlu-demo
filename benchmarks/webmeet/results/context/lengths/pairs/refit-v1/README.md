# Short and long replies, refit-v1

Visible development data. Every row starts with the same 108 single questions. Each short and long reply in a pair has the same intended direction. Both start with a fresh world. A missing estimate and a rejected transaction both count against the full denominator. Additional axes are ungraded.

The majority column counts how many of the same scored replies a constant training majority per axis would get right. The last column counts follow-up questions.

| Policy | Length | Right | Opposite | Neutral | Omitted | Blocked | Majority | Extra | Asks |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [wireVSS-refit16-copied](wireVSS-refit16-copied.jsonl) | short | 31 | 15 | 0 | 49 | 13 | 23 | 10 | 82 |
| [wireVSS-refit16-copied](wireVSS-refit16-copied.jsonl) | long | 39 | 35 | 0 | 5 | 29 | 37 | 347 | 79 |
| [toolVSS-refit16-sum](toolVSS-refit16-sum.jsonl) | short | 14 | 7 | 0 | 78 | 9 | 8 | 1 | 95 |
| [toolVSS-refit16-sum](toolVSS-refit16-sum.jsonl) | long | 57 | 43 | 0 | 4 | 4 | 50 | 193 | 104 |

## Matched change

Percentage point change in correct direction across all scheduled replies, long minus short. The interval is the central 95% of 10,000 paired resamples with seed 731. It treats pairs as independent. The prompts repeat for each direction and the same author wrote all replies. Longer answers may also carry more evidence. This comparison cannot isolate token count or establish real-world accuracy.

| Policy | Both right | Only short | Only long | Change | Interval |
|---|---:|---:|---:|---:|---|
| wireVSS-refit16-copied | 18 | 13 | 21 | 7.41 | [-2.78, 17.59] |
| toolVSS-refit16-sum | 5 | 9 | 52 | 39.81 | [27.78, 51.85] |

[Input pairs](../../../../../cases/context/lengths/) · [Readings](../readings.jsonl) · [Recount and hashes](report.json)
