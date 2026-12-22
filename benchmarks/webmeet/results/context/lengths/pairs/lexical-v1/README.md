# Short and long replies, lexical-v1

Visible development data. Every row starts with the same 108 single questions. Each short and long reply in a pair has the same intended direction. Both start with a fresh world. A missing estimate and a rejected transaction both count against the full denominator. Additional axes are ungraded.

The majority column counts how many of the same scored replies a constant training majority per axis would get right. The last column counts follow-up questions.

| Policy | Length | Right | Opposite | Neutral | Omitted | Blocked | Majority | Extra | Asks |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [wireVSS-frozen](wireVSS-frozen.jsonl) | short | 15 | 16 | 0 | 51 | 26 | 12 | 2 | 77 |
| [wireVSS-frozen](wireVSS-frozen.jsonl) | long | 36 | 43 | 0 | 26 | 3 | 40 | 0 | 105 |
| [toolVSS-frozen](toolVSS-frozen.jsonl) | short | 0 | 0 | 0 | 77 | 31 | 0 | 0 | 29 |
| [toolVSS-frozen](toolVSS-frozen.jsonl) | long | 32 | 25 | 0 | 43 | 8 | 29 | 0 | 100 |

## Matched change

Percentage point change in correct direction across all scheduled replies, long minus short. The interval is the central 95% of 10,000 paired resamples with seed 731. It treats pairs as independent. The prompts repeat for each direction and the same author wrote all replies. Longer answers may also carry more evidence. This comparison cannot isolate token count or establish real-world accuracy.

| Policy | Both right | Only short | Only long | Change | Interval |
|---|---:|---:|---:|---:|---|
| wireVSS-frozen | 8 | 7 | 28 | 19.44 | [9.26, 29.63] |
| toolVSS-frozen | 0 | 0 | 32 | 29.63 | [21.3, 37.96] |

[Input pairs](../../../../../cases/context/lengths/) · [Readings](../readings.jsonl) · [Recount and hashes](report.json)
