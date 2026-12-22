# Short and long replies, boundary-v1

Visible development data. Every row starts with the same 108 single questions. Each short and long reply in a pair has the same intended direction. Both start with a fresh world. A missing estimate and a rejected transaction both count against the full denominator. Additional axes are ungraded.

The majority column counts how many of the same scored replies a constant training majority per axis would get right. The last column counts follow-up questions.

| Policy | Length | Right | Opposite | Neutral | Omitted | Blocked | Majority | Extra | Asks |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [wireVSS-unused8-copied](wireVSS-unused8-copied.jsonl) | short | 47 | 44 | 0 | 13 | 4 | 44 | 37 | 101 |
| [wireVSS-unused8-copied](wireVSS-unused8-copied.jsonl) | long | 6 | 7 | 0 | 0 | 95 | 7 | 116 | 13 |
| [wireVSS-batch8-copied](wireVSS-batch8-copied.jsonl) | short | 51 | 47 | 0 | 5 | 5 | 47 | 54 | 99 |
| [wireVSS-batch8-copied](wireVSS-batch8-copied.jsonl) | long | 28 | 12 | 0 | 0 | 68 | 24 | 226 | 40 |
| [wireVSS-both8-copied](wireVSS-both8-copied.jsonl) | short | 52 | 46 | 0 | 5 | 5 | 47 | 41 | 100 |
| [wireVSS-both8-copied](wireVSS-both8-copied.jsonl) | long | 33 | 25 | 0 | 0 | 50 | 33 | 462 | 58 |
| [toolVSS-unused8-sum](toolVSS-unused8-sum.jsonl) | short | 7 | 8 | 0 | 89 | 4 | 8 | 0 | 102 |
| [toolVSS-unused8-sum](toolVSS-unused8-sum.jsonl) | long | 55 | 50 | 0 | 0 | 3 | 52 | 276 | 105 |
| [toolVSS-batch8-sum](toolVSS-batch8-sum.jsonl) | short | 19 | 23 | 0 | 54 | 12 | 23 | 0 | 89 |
| [toolVSS-batch8-sum](toolVSS-batch8-sum.jsonl) | long | 61 | 44 | 0 | 0 | 3 | 52 | 303 | 105 |
| [toolVSS-both8-sum](toolVSS-both8-sum.jsonl) | short | 20 | 23 | 0 | 55 | 10 | 23 | 1 | 92 |
| [toolVSS-both8-sum](toolVSS-both8-sum.jsonl) | long | 61 | 44 | 0 | 0 | 3 | 52 | 298 | 105 |

## Matched change

Percentage point change in correct direction across all scheduled replies, long minus short. The interval is the central 95% of 10,000 paired resamples with seed 731. It treats pairs as independent. The prompts repeat for each direction and the same author wrote all replies. Longer answers may also carry more evidence. This comparison cannot isolate token count or establish real-world accuracy.

| Policy | Both right | Only short | Only long | Change | Interval |
|---|---:|---:|---:|---:|---|
| wireVSS-unused8-copied | 2 | 45 | 4 | -37.96 | [-48.15, -27.78] |
| wireVSS-batch8-copied | 14 | 37 | 14 | -21.3 | [-33.33, -9.26] |
| wireVSS-both8-copied | 12 | 40 | 21 | -17.59 | [-31.48, -3.7] |
| toolVSS-unused8-sum | 6 | 1 | 49 | 44.44 | [35.19, 53.7] |
| toolVSS-batch8-sum | 11 | 8 | 50 | 38.89 | [26.85, 50.0] |
| toolVSS-both8-sum | 11 | 9 | 50 | 37.96 | [25.93, 50.0] |

[Input pairs](../../../../../cases/context/lengths/) · [Readings](../readings.jsonl) · [Recount and hashes](report.json)
