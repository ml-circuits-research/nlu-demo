# Short and long replies, history-v1

Visible development data. Every row starts with the same 108 single questions. Each short and long reply in a pair has the same intended direction. Both start with a fresh world. A missing estimate and a rejected transaction both count against the full denominator. Additional axes are ungraded.

The majority column counts how many of the same scored replies a constant training majority per axis would get right. The last column counts follow-up questions.

| Policy | Length | Right | Opposite | Neutral | Omitted | Blocked | Majority | Extra | Asks |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [wireVSS-uniform-copied](wireVSS-uniform-copied.jsonl) | short | 44 | 28 | 0 | 12 | 24 | 34 | 11 | 79 |
| [wireVSS-uniform-copied](wireVSS-uniform-copied.jsonl) | long | 57 | 38 | 0 | 3 | 10 | 48 | 197 | 98 |
| [wireVSS-distinct-copied](wireVSS-distinct-copied.jsonl) | short | 45 | 28 | 0 | 11 | 24 | 31 | 21 | 80 |
| [wireVSS-distinct-copied](wireVSS-distinct-copied.jsonl) | long | 47 | 41 | 0 | 3 | 17 | 44 | 222 | 91 |
| [toolVSS-uniform-sum](toolVSS-uniform-sum.jsonl) | short | 4 | 1 | 0 | 75 | 28 | 3 | 0 | 22 |
| [toolVSS-uniform-sum](toolVSS-uniform-sum.jsonl) | long | 30 | 41 | 0 | 0 | 37 | 33 | 225 | 71 |
| [toolVSS-distinct-sum](toolVSS-distinct-sum.jsonl) | short | 3 | 0 | 0 | 80 | 25 | 2 | 0 | 25 |
| [toolVSS-distinct-sum](toolVSS-distinct-sum.jsonl) | long | 25 | 40 | 0 | 0 | 43 | 29 | 203 | 65 |

## Matched change

Percentage point change in correct direction across all scheduled replies, long minus short. The interval is the central 95% of 10,000 paired resamples with seed 731. It treats pairs as independent. The prompts repeat for each direction and the same author wrote all replies. Longer answers may also carry more evidence. This comparison cannot isolate token count or establish real-world accuracy.

| Policy | Both right | Only short | Only long | Change | Interval |
|---|---:|---:|---:|---:|---|
| wireVSS-uniform-copied | 23 | 21 | 34 | 12.04 | [-1.85, 25.0] |
| wireVSS-distinct-copied | 20 | 25 | 27 | 1.85 | [-11.11, 14.81] |
| toolVSS-uniform-sum | 1 | 3 | 29 | 24.07 | [14.81, 33.33] |
| toolVSS-distinct-sum | 0 | 3 | 25 | 20.37 | [12.04, 29.63] |

[Input pairs](../../../../../cases/context/lengths/) · [Readings](../readings.jsonl) · [Recount and hashes](report.json)
