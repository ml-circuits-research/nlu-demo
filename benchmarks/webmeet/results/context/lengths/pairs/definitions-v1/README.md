# Short and long replies, definitions-v1

Visible development data. Every row starts with the same 108 single questions. Each short and long reply in a pair has the same intended direction. Both start with a fresh world. A missing estimate and a rejected transaction both count against the full denominator. Additional axes are ungraded.

The majority column counts how many of the same scored replies a constant training majority per axis would get right. The last column counts follow-up questions.

| Policy | Length | Right | Opposite | Neutral | Omitted | Blocked | Majority | Extra | Asks |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [wireVSS-defnone-split](wireVSS-defnone-split.jsonl) | short | 28 | 28 | 0 | 28 | 24 | 25 | 13 | 49 |
| [wireVSS-defnone-split](wireVSS-defnone-split.jsonl) | long | 48 | 40 | 0 | 3 | 17 | 45 | 190 | 91 |
| [wireVSS-defasked-split](wireVSS-defasked-split.jsonl) | short | 56 | 34 | 0 | 1 | 17 | 43 | 6 | 91 |
| [wireVSS-defasked-split](wireVSS-defasked-split.jsonl) | long | 33 | 19 | 0 | 0 | 56 | 27 | 32 | 52 |
| [wireVSS-defall-split](wireVSS-defall-split.jsonl) | short | 32 | 26 | 0 | 0 | 50 | 26 | 82 | 58 |
| [wireVSS-defall-split](wireVSS-defall-split.jsonl) | long | 50 | 39 | 0 | 0 | 19 | 42 | 107 | 89 |

## Matched change

Percentage point change in correct direction across all scheduled replies, long minus short. The interval is the central 95% of 10,000 paired resamples with seed 731. It treats pairs as independent. The prompts repeat for each direction and the same author wrote all replies. Longer answers may also carry more evidence. This comparison cannot isolate token count or establish real-world accuracy.

| Policy | Both right | Only short | Only long | Change | Interval |
|---|---:|---:|---:|---:|---|
| wireVSS-defnone-split | 9 | 19 | 39 | 18.52 | [4.63, 31.48] |
| wireVSS-defasked-split | 19 | 37 | 14 | -21.3 | [-33.33, -9.26] |
| wireVSS-defall-split | 21 | 11 | 29 | 16.67 | [5.56, 27.78] |

[Input pairs](../../../../../cases/context/lengths/) · [Readings](../readings.jsonl) · [Recount and hashes](report.json)
