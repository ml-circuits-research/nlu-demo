# Short and long replies, binding-v1

Visible development data. Every row starts with the same 108 single questions. Each short and long reply in a pair has the same intended direction. Both start with a fresh world. A missing estimate and a rejected transaction both count against the full denominator. Additional axes are ungraded.

The majority column counts how many of the same scored replies a constant training majority per axis would get right. The last column counts follow-up questions.

| Policy | Length | Right | Opposite | Neutral | Omitted | Blocked | Majority | Extra | Asks |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [wireVSS-binding16-copied](wireVSS-binding16-copied.jsonl) | short | 24 | 21 | 0 | 50 | 13 | 23 | 11 | 82 |
| [wireVSS-binding16-copied](wireVSS-binding16-copied.jsonl) | long | 41 | 32 | 0 | 7 | 28 | 36 | 396 | 80 |
| [toolVSS-binding16-sum](toolVSS-binding16-sum.jsonl) | short | 11 | 10 | 0 | 78 | 9 | 8 | 1 | 95 |
| [toolVSS-binding16-sum](toolVSS-binding16-sum.jsonl) | long | 58 | 45 | 0 | 1 | 4 | 52 | 191 | 104 |

## Matched change

Percentage point change in correct direction across all scheduled replies, long minus short. The interval is the central 95% of 10,000 paired resamples with seed 731. It treats pairs as independent. The prompts repeat for each direction and the same author wrote all replies. Longer answers may also carry more evidence. This comparison cannot isolate token count or establish real-world accuracy.

| Policy | Both right | Only short | Only long | Change | Interval |
|---|---:|---:|---:|---:|---|
| wireVSS-binding16-copied | 11 | 13 | 30 | 15.74 | [4.63, 27.78] |
| toolVSS-binding16-sum | 4 | 7 | 54 | 43.52 | [31.48, 54.63] |

[Input pairs](../../../../../cases/context/lengths/) · [Readings](../readings.jsonl) · [Recount and hashes](report.json)
