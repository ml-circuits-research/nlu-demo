# Short and long replies, interleaved-v1

Visible development data. Every row starts with the same 108 single questions. Each short and long reply in a pair has the same intended direction. Both start with a fresh world. A missing estimate and a rejected transaction both count against the full denominator. Additional axes are ungraded.

The majority column counts how many of the same scored replies a constant training majority per axis would get right. The last column counts follow-up questions.

| Policy | Length | Right | Opposite | Neutral | Omitted | Blocked | Majority | Extra | Asks |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [wireVSS-separate-copied](wireVSS-separate-copied.jsonl) | short | 26 | 22 | 0 | 51 | 9 | 22 | 19 | 95 |
| [wireVSS-separate-copied](wireVSS-separate-copied.jsonl) | long | 38 | 31 | 0 | 3 | 36 | 37 | 833 | 72 |
| [wireVSS-interleaved-copied](wireVSS-interleaved-copied.jsonl) | short | 25 | 21 | 0 | 49 | 13 | 23 | 10 | 82 |
| [wireVSS-interleaved-copied](wireVSS-interleaved-copied.jsonl) | long | 40 | 35 | 0 | 4 | 29 | 38 | 350 | 79 |
| [toolVSS-separate-sum](toolVSS-separate-sum.jsonl) | short | 20 | 8 | 0 | 75 | 5 | 12 | 1 | 100 |
| [toolVSS-separate-sum](toolVSS-separate-sum.jsonl) | long | 58 | 46 | 0 | 0 | 4 | 52 | 175 | 104 |
| [toolVSS-interleaved-sum](toolVSS-interleaved-sum.jsonl) | short | 13 | 8 | 0 | 78 | 9 | 8 | 1 | 95 |
| [toolVSS-interleaved-sum](toolVSS-interleaved-sum.jsonl) | long | 56 | 48 | 0 | 0 | 4 | 52 | 188 | 104 |

## Matched change

Percentage point change in correct direction across all scheduled replies, long minus short. The interval is the central 95% of 10,000 paired resamples with seed 731. It treats pairs as independent. The prompts repeat for each direction and the same author wrote all replies. Longer answers may also carry more evidence. This comparison cannot isolate token count or establish real-world accuracy.

| Policy | Both right | Only short | Only long | Change | Interval |
|---|---:|---:|---:|---:|---|
| wireVSS-separate-copied | 11 | 15 | 27 | 11.11 | [-0.93, 23.15] |
| wireVSS-interleaved-copied | 13 | 12 | 27 | 13.89 | [2.78, 25.0] |
| toolVSS-separate-sum | 11 | 9 | 47 | 35.19 | [23.15, 46.3] |
| toolVSS-interleaved-sum | 7 | 6 | 49 | 39.81 | [28.7, 50.93] |

[Input pairs](../../../../../cases/context/lengths/) · [Readings](../readings.jsonl) · [Recount and hashes](report.json)
