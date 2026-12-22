# Short and long replies, role-fit-v1

Visible development data. Every row starts with the same 108 single questions. Each short and long reply in a pair has the same intended direction. Both start with a fresh world. A missing estimate and a rejected transaction both count against the full denominator. Additional axes are ungraded.

The majority column counts how many of the same scored replies a constant training majority per axis would get right. The last column counts follow-up questions.

| Policy | Length | Right | Opposite | Neutral | Omitted | Blocked | Majority | Extra | Asks |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [wireVSS-solo16-copied](wireVSS-solo16-copied.jsonl) | short | 25 | 20 | 0 | 50 | 13 | 23 | 12 | 82 |
| [wireVSS-solo16-copied](wireVSS-solo16-copied.jsonl) | long | 37 | 31 | 0 | 10 | 30 | 32 | 367 | 78 |
| [wireVSS-wide16-copied](wireVSS-wide16-copied.jsonl) | short | 25 | 20 | 0 | 50 | 13 | 23 | 12 | 82 |
| [wireVSS-wide16-copied](wireVSS-wide16-copied.jsonl) | long | 36 | 32 | 0 | 10 | 30 | 32 | 367 | 78 |
| [toolVSS-solo16-sum](toolVSS-solo16-sum.jsonl) | short | 10 | 11 | 0 | 78 | 9 | 8 | 1 | 95 |
| [toolVSS-solo16-sum](toolVSS-solo16-sum.jsonl) | long | 59 | 44 | 0 | 1 | 4 | 52 | 190 | 104 |
| [toolVSS-wide16-sum](toolVSS-wide16-sum.jsonl) | short | 10 | 11 | 0 | 78 | 9 | 8 | 1 | 95 |
| [toolVSS-wide16-sum](toolVSS-wide16-sum.jsonl) | long | 59 | 44 | 0 | 1 | 4 | 52 | 190 | 104 |

## Matched change

Percentage point change in correct direction across all scheduled replies, long minus short. The interval is the central 95% of 10,000 paired resamples with seed 731. It treats pairs as independent. The prompts repeat for each direction and the same author wrote all replies. Longer answers may also carry more evidence. This comparison cannot isolate token count or establish real-world accuracy.

| Policy | Both right | Only short | Only long | Change | Interval |
|---|---:|---:|---:|---:|---|
| wireVSS-solo16-copied | 13 | 12 | 24 | 11.11 | [0.93, 22.22] |
| wireVSS-wide16-copied | 13 | 12 | 23 | 10.19 | [0.0, 21.3] |
| toolVSS-solo16-sum | 4 | 6 | 55 | 45.37 | [34.26, 56.48] |
| toolVSS-wide16-sum | 4 | 6 | 55 | 45.37 | [34.26, 56.48] |

[Input pairs](../../../../../cases/context/lengths/) · [Readings](../readings.jsonl) · [Recount and hashes](report.json)
