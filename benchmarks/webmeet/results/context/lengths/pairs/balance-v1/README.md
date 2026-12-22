# Short and long replies, balance-v1

Visible development data. Every row starts with the same 108 single questions. Each short and long reply in a pair has the same intended direction. Both start with a fresh world. A missing estimate and a rejected transaction both count against the full denominator. Additional axes are ungraded.

The majority column counts how many of the same scored replies a constant training majority per axis would get right. The last column counts follow-up questions.

| Policy | Length | Right | Opposite | Neutral | Omitted | Blocked | Majority | Extra | Asks |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [wireVSS-allscore-copied](wireVSS-allscore-copied.jsonl) | short | 13 | 10 | 0 | 34 | 51 | 7 | 56 | 18 |
| [wireVSS-allscore-copied](wireVSS-allscore-copied.jsonl) | long | 10 | 10 | 0 | 1 | 87 | 9 | 108 | 20 |
| [wireVSS-askedscore-copied](wireVSS-askedscore-copied.jsonl) | short | 18 | 24 | 0 | 27 | 39 | 18 | 17 | 41 |
| [wireVSS-askedscore-copied](wireVSS-askedscore-copied.jsonl) | long | 18 | 16 | 0 | 0 | 74 | 18 | 71 | 34 |
| [toolVSS-allscore-sum](toolVSS-allscore-sum.jsonl) | short | 4 | 6 | 0 | 62 | 36 | 4 | 1 | 27 |
| [toolVSS-allscore-sum](toolVSS-allscore-sum.jsonl) | long | 17 | 15 | 0 | 4 | 72 | 16 | 68 | 33 |
| [toolVSS-askedscore-sum](toolVSS-askedscore-sum.jsonl) | short | 6 | 4 | 0 | 63 | 35 | 3 | 3 | 37 |
| [toolVSS-askedscore-sum](toolVSS-askedscore-sum.jsonl) | long | 10 | 14 | 0 | 2 | 82 | 11 | 54 | 25 |

## Matched change

Percentage point change in correct direction across all scheduled replies, long minus short. The interval is the central 95% of 10,000 paired resamples with seed 731. It treats pairs as independent. The prompts repeat for each direction and the same author wrote all replies. Longer answers may also carry more evidence. This comparison cannot isolate token count or establish real-world accuracy.

| Policy | Both right | Only short | Only long | Change | Interval |
|---|---:|---:|---:|---:|---|
| wireVSS-allscore-copied | 1 | 12 | 9 | -2.78 | [-11.11, 5.56] |
| wireVSS-askedscore-copied | 5 | 13 | 13 | 0.0 | [-9.26, 9.26] |
| toolVSS-allscore-sum | 0 | 4 | 17 | 12.04 | [3.7, 20.37] |
| toolVSS-askedscore-sum | 1 | 5 | 9 | 3.7 | [-2.78, 10.19] |

[Input pairs](../../../../../cases/context/lengths/) · [Readings](../readings.jsonl) · [Recount and hashes](report.json)
