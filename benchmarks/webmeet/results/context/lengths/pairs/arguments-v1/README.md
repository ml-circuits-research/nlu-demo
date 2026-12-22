# Short and long replies, arguments-v1

Visible development data. Every row starts with the same 108 single questions. Each short and long reply in a pair has the same intended direction. Both start with a fresh world. A missing estimate and a rejected transaction both count against the full denominator. Additional axes are ungraded.

The majority column counts how many of the same scored replies a constant training majority per axis would get right. The last column counts follow-up questions.

| Policy | Length | Right | Opposite | Neutral | Omitted | Blocked | Majority | Extra | Asks |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [wireVSS-previous-copied](wireVSS-previous-copied.jsonl) | short | 33 | 26 | 0 | 15 | 34 | 26 | 24 | 58 |
| [wireVSS-previous-copied](wireVSS-previous-copied.jsonl) | long | 43 | 36 | 0 | 1 | 28 | 41 | 115 | 80 |
| [toolVSS-previous-sum](toolVSS-previous-sum.jsonl) | short | 3 | 5 | 0 | 61 | 39 | 4 | 0 | 37 |
| [toolVSS-previous-sum](toolVSS-previous-sum.jsonl) | long | 50 | 43 | 0 | 0 | 15 | 45 | 275 | 93 |

## Matched change

Percentage point change in correct direction across all scheduled replies, long minus short. The interval is the central 95% of 10,000 paired resamples with seed 731. It treats pairs as independent. The prompts repeat for each direction and the same author wrote all replies. Longer answers may also carry more evidence. This comparison cannot isolate token count or establish real-world accuracy.

| Policy | Both right | Only short | Only long | Change | Interval |
|---|---:|---:|---:|---:|---|
| wireVSS-previous-copied | 13 | 20 | 30 | 9.26 | [-3.7, 22.22] |
| toolVSS-previous-sum | 2 | 1 | 48 | 43.52 | [34.26, 52.78] |

[Input pairs](../../../../../cases/context/lengths/) · [Readings](../readings.jsonl) · [Recount and hashes](report.json)
