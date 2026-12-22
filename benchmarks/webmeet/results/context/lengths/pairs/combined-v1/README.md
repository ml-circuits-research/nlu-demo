# Short and long replies, combined-v1

Visible development data. Every row starts with the same 108 single questions. Each short and long reply in a pair has the same intended direction. Both start with a fresh world. A missing estimate and a rejected transaction both count against the full denominator. Additional axes are ungraded.

The majority column counts how many of the same scored replies a constant training majority per axis would get right. The last column counts follow-up questions.

| Policy | Length | Right | Opposite | Neutral | Omitted | Blocked | Majority | Extra | Asks |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [wireVSS-repeated8-copied](wireVSS-repeated8-copied.jsonl) | short | 43 | 33 | 0 | 29 | 3 | 32 | 3 | 105 |
| [wireVSS-repeated8-copied](wireVSS-repeated8-copied.jsonl) | long | 50 | 52 | 0 | 1 | 5 | 50 | 228 | 103 |
| [wireVSS-pending8-copied](wireVSS-pending8-copied.jsonl) | short | 52 | 33 | 0 | 16 | 7 | 40 | 8 | 96 |
| [wireVSS-pending8-copied](wireVSS-pending8-copied.jsonl) | long | 40 | 32 | 0 | 4 | 32 | 37 | 601 | 75 |
| [toolVSS-repeated8-sum](toolVSS-repeated8-sum.jsonl) | short | 3 | 1 | 0 | 101 | 3 | 2 | 0 | 100 |
| [toolVSS-repeated8-sum](toolVSS-repeated8-sum.jsonl) | long | 54 | 50 | 0 | 1 | 3 | 52 | 131 | 105 |
| [toolVSS-pending8-sum](toolVSS-pending8-sum.jsonl) | short | 3 | 1 | 0 | 98 | 6 | 2 | 0 | 96 |
| [toolVSS-pending8-sum](toolVSS-pending8-sum.jsonl) | long | 52 | 51 | 0 | 0 | 5 | 50 | 124 | 103 |

## Matched change

Percentage point change in correct direction across all scheduled replies, long minus short. The interval is the central 95% of 10,000 paired resamples with seed 731. It treats pairs as independent. The prompts repeat for each direction and the same author wrote all replies. Longer answers may also carry more evidence. This comparison cannot isolate token count or establish real-world accuracy.

| Policy | Both right | Only short | Only long | Change | Interval |
|---|---:|---:|---:|---:|---|
| wireVSS-repeated8-copied | 27 | 16 | 23 | 6.48 | [-4.63, 17.59] |
| wireVSS-pending8-copied | 27 | 25 | 13 | -11.11 | [-22.22, 0.0] |
| toolVSS-repeated8-sum | 2 | 1 | 52 | 47.22 | [37.04, 56.48] |
| toolVSS-pending8-sum | 0 | 3 | 52 | 45.37 | [35.19, 55.56] |

[Input pairs](../../../../../cases/context/lengths/) · [Readings](../readings.jsonl) · [Recount and hashes](report.json)
