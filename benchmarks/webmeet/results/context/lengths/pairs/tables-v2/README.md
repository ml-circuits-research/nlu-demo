# Short and long replies, tables-v2

Visible development data. Every row starts with the same 108 single questions. Each short and long reply in a pair has the same intended direction. Both start with a fresh world. A missing estimate and a rejected transaction both count against the full denominator. Additional axes are ungraded.

The majority column counts how many of the same scored replies a constant training majority per axis would get right. The last column counts follow-up questions.

| Policy | Length | Right | Opposite | Neutral | Omitted | Blocked | Majority | Extra | Asks |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [wireVSS-tables100-copied](wireVSS-tables100-copied.jsonl) | short | 48 | 37 | 0 | 23 | 0 | 44 | 4 | 108 |
| [wireVSS-tables100-copied](wireVSS-tables100-copied.jsonl) | long | 53 | 42 | 0 | 5 | 8 | 47 | 373 | 100 |
| [toolVSS-tables100-sum](toolVSS-tables100-sum.jsonl) | short | 27 | 23 | 0 | 58 | 0 | 23 | 0 | 108 |
| [toolVSS-tables100-sum](toolVSS-tables100-sum.jsonl) | long | 51 | 46 | 0 | 8 | 3 | 50 | 340 | 105 |

## Matched change

Percentage point change in correct direction across all scheduled replies, long minus short. The interval is the central 95% of 10,000 paired resamples with seed 731. It treats pairs as independent. The prompts repeat for each direction and the same author wrote all replies. Longer answers may also carry more evidence. This comparison cannot isolate token count or establish real-world accuracy.

| Policy | Both right | Only short | Only long | Change | Interval |
|---|---:|---:|---:|---:|---|
| wireVSS-tables100-copied | 33 | 15 | 20 | 4.63 | [-5.56, 15.74] |
| toolVSS-tables100-sum | 21 | 6 | 30 | 22.22 | [12.04, 32.41] |

[Input pairs](../../../../../cases/context/lengths/) · [Readings](../readings.jsonl) · [Recount and hashes](report.json)
