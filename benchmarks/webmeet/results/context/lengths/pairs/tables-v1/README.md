# Short and long replies, tables-v1

Visible development data. Every row starts with the same 108 single questions. Each short and long reply in a pair has the same intended direction. Both start with a fresh world. A missing estimate and a rejected transaction both count against the full denominator. Additional axes are ungraded.

The majority column counts how many of the same scored replies a constant training majority per axis would get right. The last column counts follow-up questions.

| Policy | Length | Right | Opposite | Neutral | Omitted | Blocked | Majority | Extra | Asks |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [wireVSS-tables8-copied](wireVSS-tables8-copied.jsonl) | short | 46 | 44 | 0 | 10 | 8 | 45 | 45 | 100 |
| [wireVSS-tables8-copied](wireVSS-tables8-copied.jsonl) | long | 3 | 4 | 0 | 0 | 101 | 4 | 77 | 7 |
| [toolVSS-tables8-sum](toolVSS-tables8-sum.jsonl) | short | 7 | 8 | 0 | 89 | 4 | 8 | 0 | 102 |
| [toolVSS-tables8-sum](toolVSS-tables8-sum.jsonl) | long | 54 | 50 | 0 | 0 | 4 | 51 | 273 | 104 |

## Matched change

Percentage point change in correct direction across all scheduled replies, long minus short. The interval is the central 95% of 10,000 paired resamples with seed 731. It treats pairs as independent. The prompts repeat for each direction and the same author wrote all replies. Longer answers may also carry more evidence. This comparison cannot isolate token count or establish real-world accuracy.

| Policy | Both right | Only short | Only long | Change | Interval |
|---|---:|---:|---:|---:|---|
| wireVSS-tables8-copied | 0 | 46 | 3 | -39.81 | [-50.0, -29.63] |
| toolVSS-tables8-sum | 6 | 1 | 48 | 43.52 | [34.26, 52.78] |

[Input pairs](../../../../../cases/context/lengths/) · [Readings](../readings.jsonl) · [Recount and hashes](report.json)
