# Short and long replies, abstain-v1

Visible development data. Every row starts with the same 108 single questions. Each short and long reply in a pair has the same intended direction. Both start with a fresh world. A missing estimate and a rejected transaction both count against the full denominator. Additional axes are ungraded.

The majority column counts how many of the same scored replies a constant training majority per axis would get right. The last column counts follow-up questions.

| Policy | Length | Right | Opposite | Neutral | Omitted | Blocked | Majority | Extra | Asks |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [wireVSS-control16-copied](wireVSS-control16-copied.jsonl) | short | 27 | 22 | 0 | 50 | 9 | 24 | 10 | 86 |
| [wireVSS-control16-copied](wireVSS-control16-copied.jsonl) | long | 56 | 42 | 0 | 5 | 5 | 50 | 143 | 103 |
| [wireVSS-abstain16-copied](wireVSS-abstain16-copied.jsonl) | short | 20 | 16 | 0 | 63 | 9 | 18 | 11 | 88 |
| [wireVSS-abstain16-copied](wireVSS-abstain16-copied.jsonl) | long | 51 | 35 | 0 | 15 | 7 | 43 | 126 | 101 |
| [toolVSS-control16-sum](toolVSS-control16-sum.jsonl) | short | 12 | 6 | 0 | 80 | 10 | 9 | 0 | 93 |
| [toolVSS-control16-sum](toolVSS-control16-sum.jsonl) | long | 63 | 42 | 0 | 0 | 3 | 52 | 164 | 105 |
| [toolVSS-abstain16-sum](toolVSS-abstain16-sum.jsonl) | short | 3 | 0 | 0 | 96 | 9 | 1 | 0 | 94 |
| [toolVSS-abstain16-sum](toolVSS-abstain16-sum.jsonl) | long | 62 | 40 | 0 | 3 | 3 | 52 | 96 | 105 |

## Matched change

Percentage point change in correct direction across all scheduled replies, long minus short. The interval is the central 95% of 10,000 paired resamples with seed 731. It treats pairs as independent. The prompts repeat for each direction and the same author wrote all replies. Longer answers may also carry more evidence. This comparison cannot isolate token count or establish real-world accuracy.

| Policy | Both right | Only short | Only long | Change | Interval |
|---|---:|---:|---:|---:|---|
| wireVSS-control16-copied | 22 | 5 | 34 | 26.85 | [16.67, 37.04] |
| wireVSS-abstain16-copied | 16 | 4 | 35 | 28.7 | [18.52, 38.89] |
| toolVSS-control16-sum | 6 | 6 | 57 | 47.22 | [35.19, 58.33] |
| toolVSS-abstain16-sum | 0 | 3 | 62 | 54.63 | [44.44, 64.81] |

[Input pairs](../../../../../cases/context/lengths/) · [Readings](../readings.jsonl) · [Recount and hashes](report.json)
