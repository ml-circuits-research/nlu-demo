# Short and long replies, consensus-v1

Visible development data. Every row starts with the same 108 single questions. Each short and long reply in a pair has the same intended direction. Both start with a fresh world. A missing estimate and a rejected transaction both count against the full denominator. Additional axes are ungraded.

The majority column counts how many of the same scored replies a constant training majority per axis would get right. The last column counts follow-up questions.

| Policy | Length | Right | Opposite | Neutral | Omitted | Blocked | Majority | Extra | Asks |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [wireVSS-agreed-copied](wireVSS-agreed-copied.jsonl) | short | 30 | 27 | 0 | 22 | 29 | 25 | 26 | 54 |
| [wireVSS-agreed-copied](wireVSS-agreed-copied.jsonl) | long | 50 | 33 | 0 | 5 | 20 | 39 | 199 | 87 |
| [wireVSS-target-copied](wireVSS-target-copied.jsonl) | short | 29 | 29 | 0 | 19 | 31 | 25 | 27 | 58 |
| [wireVSS-target-copied](wireVSS-target-copied.jsonl) | long | 45 | 42 | 0 | 2 | 19 | 41 | 212 | 88 |
| [wireVSS-complete-copied](wireVSS-complete-copied.jsonl) | short | 28 | 25 | 0 | 28 | 27 | 24 | 36 | 55 |
| [wireVSS-complete-copied](wireVSS-complete-copied.jsonl) | long | 40 | 34 | 0 | 3 | 31 | 44 | 228 | 77 |
| [toolVSS-agreed-sum](toolVSS-agreed-sum.jsonl) | short | 4 | 4 | 0 | 71 | 29 | 4 | 0 | 38 |
| [toolVSS-agreed-sum](toolVSS-agreed-sum.jsonl) | long | 47 | 37 | 0 | 0 | 24 | 42 | 254 | 84 |
| [toolVSS-target-sum](toolVSS-target-sum.jsonl) | short | 6 | 2 | 0 | 71 | 29 | 4 | 0 | 37 |
| [toolVSS-target-sum](toolVSS-target-sum.jsonl) | long | 46 | 40 | 0 | 0 | 22 | 43 | 260 | 86 |
| [toolVSS-complete-sum](toolVSS-complete-sum.jsonl) | short | 2 | 4 | 0 | 71 | 31 | 3 | 0 | 38 |
| [toolVSS-complete-sum](toolVSS-complete-sum.jsonl) | long | 47 | 40 | 0 | 0 | 21 | 43 | 247 | 87 |

## Matched change

Percentage point change in correct direction across all scheduled replies, long minus short. The interval is the central 95% of 10,000 paired resamples with seed 731. It treats pairs as independent. The prompts repeat for each direction and the same author wrote all replies. Longer answers may also carry more evidence. This comparison cannot isolate token count or establish real-world accuracy.

| Policy | Both right | Only short | Only long | Change | Interval |
|---|---:|---:|---:|---:|---|
| wireVSS-agreed-copied | 11 | 19 | 39 | 18.52 | [4.63, 31.48] |
| wireVSS-target-copied | 11 | 18 | 34 | 14.81 | [1.85, 27.78] |
| wireVSS-complete-copied | 9 | 19 | 31 | 11.11 | [-1.85, 24.07] |
| toolVSS-agreed-sum | 2 | 2 | 45 | 39.81 | [29.63, 50.0] |
| toolVSS-target-sum | 3 | 3 | 43 | 37.04 | [26.85, 47.22] |
| toolVSS-complete-sum | 1 | 1 | 46 | 41.67 | [32.41, 50.93] |

[Input pairs](../../../../../cases/context/lengths/) · [Readings](../readings.jsonl) · [Recount and hashes](report.json)
