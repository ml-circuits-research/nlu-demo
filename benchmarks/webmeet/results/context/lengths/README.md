# Reply length on visible development interviews

The 108 first replies span 24–49 words. Across the 540 scheduled slots, the range is 18–49 words. **Every reply is medium.** This cohort cannot show whether short or long replies change performance. Low and high occur equally often in the schedule. Coverage can still differ by direction.

Words are whitespace-separated. Short means 1–12 words, medium 13–65 and long 66 or more. The five-slot total includes the first reply and every blocked slot.

| Slots | Length | Scheduled | Low | High | Majority | Min / median / max words |
|---|---|---:|---:|---:|---|---|
| 1 | short | 0 | 0 | 0 | — | — |
| 1 | medium | 108 | 54 | 54 | tie | 24 / 35 / 49 |
| 1 | long | 0 | 0 | 0 | — | — |
| 5 | short | 0 | 0 | 0 | — | — |
| 5 | medium | 540 | 270 | 270 | tie | 18 / 34 / 49 |
| 5 | long | 0 | 0 | 0 | — | — |

Only the intended dimension on each reply counts here. Missing includes failed attempts. Blocked means an earlier failure or absent follow-up prevented the attempt. A score of three is balanced and earns no directional credit. Empty buckets have no estimates.

Train counts correct predictions from the original per-axis training majority, high on ties, on exactly the same scored replies. Bucket counts the larger of low and high labels among those replies, a descriptive hindsight comparison. Both use the scored denominator. Low / high columns give actual counts, with balanced scores separate.

Δ is accuracy minus Train in percentage points. The paired percentile interval uses 10,000 resamples of 108 whole visitors with replacement, seed 731, excluding draws without scores. Intervals describe these visitors and omit variation across fits and model selection.

## First reply · medium

| Policy | Scored | Right | Opposite | Balanced | Missing | Blocked | Expected low / high scored | Predicted low / high | Train | Bucket | Δ pp | 95% interval | Empty draws |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| [lexical-v1/toolVSS-categories](../lexical-v1/visitors/toolVSS-categories.jsonl) | 6 | 3 | 3 | 0 | 102 | 0 | 2 / 4 | 1 / 5 | 4 | 4 | -16.67 | -75.00 to +50.00 | 22 |
| [lexical-v1/toolVSS-copy](../lexical-v1/visitors/toolVSS-copy.jsonl) | 2 | 0 | 2 | 0 | 106 | 0 | 1 / 1 | 1 / 1 | 0 | 1 | +0.00 | +0.00 to +0.00 | 1340 |
| [lexical-v1/toolVSS-frozen](../lexical-v1/visitors/toolVSS-frozen.jsonl) | 3 | 0 | 3 | 0 | 105 | 0 | 1 / 2 | 2 / 1 | 1 | 2 | -33.33 | -100.00 to +0.00 | 502 |
| [lexical-v1/wireVSS-categories](../lexical-v1/visitors/wireVSS-categories.jsonl) | 41 | 29 | 12 | 0 | 67 | 0 | 17 / 24 | 9 / 32 | 24 | 24 | +12.20 | -6.38 to +30.43 | 0 |
| [lexical-v1/wireVSS-copy](../lexical-v1/visitors/wireVSS-copy.jsonl) | 82 | 46 | 36 | 0 | 26 | 0 | 38 / 44 | 26 / 56 | 45 | 44 | +1.22 | -12.35 to +15.00 | 0 |
| [lexical-v1/wireVSS-frozen](../lexical-v1/visitors/wireVSS-frozen.jsonl) | 74 | 39 | 35 | 0 | 34 | 0 | 37 / 37 | 24 / 50 | 41 | 37 | -2.70 | -17.81 to +12.86 | 0 |
| [mixed-v1/toolVSS-masked-sum](../mixed-v1/visitors/toolVSS-masked-sum.jsonl) | 95 | 50 | 45 | 0 | 13 | 0 | 44 / 51 | 55 / 40 | 50 | 51 | +0.00 | -14.61 to +14.14 | 0 |
| [mixed-v1/toolVSS-mixed-sum](../mixed-v1/visitors/toolVSS-mixed-sum.jsonl) | 100 | 57 | 43 | 0 | 8 | 0 | 48 / 52 | 37 / 63 | 51 | 52 | +6.00 | -6.93 to +19.39 | 0 |
| [mixed-v1/wireVSS-masked-copied](../mixed-v1/visitors/wireVSS-masked-copied.jsonl) | 67 | 40 | 27 | 0 | 41 | 0 | 33 / 34 | 12 / 55 | 34 | 34 | +8.96 | -7.58 to +25.00 | 0 |
| [mixed-v1/wireVSS-mixed-copied](../mixed-v1/visitors/wireVSS-mixed-copied.jsonl) | 80 | 40 | 40 | 0 | 28 | 0 | 43 / 37 | 3 / 77 | 39 | 43 | +1.25 | -11.54 to +13.95 | 0 |
| [mixed-v1/wireVSS-mixed-relative](../mixed-v1/visitors/wireVSS-mixed-relative.jsonl) | 64 | 35 | 29 | 0 | 44 | 0 | 36 / 28 | 9 / 55 | 28 | 36 | +10.94 | -6.06 to +27.87 | 0 |
| [mixed-v1/wireVSS-mixed-split](../mixed-v1/visitors/wireVSS-mixed-split.jsonl) | 45 | 28 | 17 | 0 | 63 | 0 | 21 / 24 | 10 / 35 | 20 | 24 | +17.78 | -2.63 to +38.46 | 0 |

Counts by intended direction follow the order right / opposite / balanced / missing / blocked.

| Policy | Low | High |
|---|---:|---:|
| lexical-v1/toolVSS-categories | 0 / 2 / 0 / 52 / 0 | 3 / 1 / 0 / 50 / 0 |
| lexical-v1/toolVSS-copy | 0 / 1 / 0 / 53 / 0 | 0 / 1 / 0 / 53 / 0 |
| lexical-v1/toolVSS-frozen | 0 / 1 / 0 / 53 / 0 | 0 / 2 / 0 / 52 / 0 |
| lexical-v1/wireVSS-categories | 7 / 10 / 0 / 37 / 0 | 22 / 2 / 0 / 30 / 0 |
| lexical-v1/wireVSS-copy | 14 / 24 / 0 / 16 / 0 | 32 / 12 / 0 / 10 / 0 |
| lexical-v1/wireVSS-frozen | 13 / 24 / 0 / 17 / 0 | 26 / 11 / 0 / 17 / 0 |
| mixed-v1/toolVSS-masked-sum | 27 / 17 / 0 / 10 / 0 | 23 / 28 / 0 / 3 / 0 |
| mixed-v1/toolVSS-mixed-sum | 21 / 27 / 0 / 6 / 0 | 36 / 16 / 0 / 2 / 0 |
| mixed-v1/wireVSS-masked-copied | 9 / 24 / 0 / 21 / 0 | 31 / 3 / 0 / 20 / 0 |
| mixed-v1/wireVSS-mixed-copied | 3 / 40 / 0 / 11 / 0 | 37 / 0 / 0 / 17 / 0 |
| mixed-v1/wireVSS-mixed-relative | 8 / 28 / 0 / 18 / 0 | 27 / 1 / 0 / 26 / 0 |
| mixed-v1/wireVSS-mixed-split | 7 / 14 / 0 / 33 / 0 | 21 / 3 / 0 / 30 / 0 |

## All five scheduled replies · medium

| Policy | Scored | Right | Opposite | Balanced | Missing | Blocked | Expected low / high scored | Predicted low / high | Train | Bucket | Δ pp | 95% interval | Empty draws |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| [lexical-v1/toolVSS-categories](../lexical-v1/visitors/toolVSS-categories.jsonl) | 44 | 31 | 13 | 0 | 468 | 28 | 13 / 31 | 2 / 42 | 24 | 31 | +15.91 | -2.08 to +34.38 | 0 |
| [lexical-v1/toolVSS-copy](../lexical-v1/visitors/toolVSS-copy.jsonl) | 33 | 26 | 7 | 0 | 476 | 31 | 5 / 28 | 2 / 31 | 19 | 28 | +21.21 | +0.00 to +42.86 | 0 |
| [lexical-v1/toolVSS-frozen](../lexical-v1/visitors/toolVSS-frozen.jsonl) | 21 | 14 | 7 | 0 | 491 | 28 | 4 / 17 | 3 / 18 | 11 | 17 | +14.29 | -13.33 to +44.44 | 0 |
| [lexical-v1/wireVSS-categories](../lexical-v1/visitors/wireVSS-categories.jsonl) | 176 | 104 | 72 | 0 | 351 | 13 | 77 / 99 | 51 / 125 | 96 | 99 | +4.55 | -4.95 to +14.04 | 0 |
| [lexical-v1/wireVSS-copy](../lexical-v1/visitors/wireVSS-copy.jsonl) | 406 | 226 | 180 | 0 | 124 | 10 | 197 / 209 | 175 / 231 | 208 | 209 | +4.43 | -2.00 to +10.59 | 0 |
| [lexical-v1/wireVSS-frozen](../lexical-v1/visitors/wireVSS-frozen.jsonl) | 378 | 221 | 157 | 0 | 153 | 9 | 184 / 194 | 177 / 201 | 197 | 194 | +6.35 | -1.24 to +13.66 | 0 |
| [mixed-v1/toolVSS-masked-sum](../mixed-v1/visitors/toolVSS-masked-sum.jsonl) | 95 | 50 | 45 | 0 | 13 | 432 | 44 / 51 | 55 / 40 | 50 | 51 | +0.00 | -14.61 to +14.14 | 0 |
| [mixed-v1/toolVSS-mixed-sum](../mixed-v1/visitors/toolVSS-mixed-sum.jsonl) | 100 | 57 | 43 | 0 | 8 | 432 | 48 / 52 | 37 / 63 | 51 | 52 | +6.00 | -6.93 to +19.39 | 0 |
| [mixed-v1/wireVSS-masked-copied](../mixed-v1/visitors/wireVSS-masked-copied.jsonl) | 67 | 40 | 27 | 0 | 41 | 432 | 33 / 34 | 12 / 55 | 34 | 34 | +8.96 | -7.58 to +25.00 | 0 |
| [mixed-v1/wireVSS-mixed-copied](../mixed-v1/visitors/wireVSS-mixed-copied.jsonl) | 80 | 40 | 40 | 0 | 28 | 432 | 43 / 37 | 3 / 77 | 39 | 43 | +1.25 | -11.54 to +13.95 | 0 |
| [mixed-v1/wireVSS-mixed-relative](../mixed-v1/visitors/wireVSS-mixed-relative.jsonl) | 64 | 35 | 29 | 0 | 44 | 432 | 36 / 28 | 9 / 55 | 28 | 36 | +10.94 | -6.06 to +27.87 | 0 |
| [mixed-v1/wireVSS-mixed-split](../mixed-v1/visitors/wireVSS-mixed-split.jsonl) | 45 | 28 | 17 | 0 | 63 | 432 | 21 / 24 | 10 / 35 | 20 | 24 | +17.78 | -2.63 to +38.46 | 0 |

Counts by intended direction follow the order right / opposite / balanced / missing / blocked.

| Policy | Low | High |
|---|---:|---:|
| lexical-v1/toolVSS-categories | 1 / 12 / 0 / 245 / 12 | 30 / 1 / 0 / 223 / 16 |
| lexical-v1/toolVSS-copy | 0 / 5 / 0 / 252 / 13 | 26 / 2 / 0 / 224 / 18 |
| lexical-v1/toolVSS-frozen | 0 / 4 / 0 / 253 / 13 | 14 / 3 / 0 / 238 / 15 |
| lexical-v1/wireVSS-categories | 28 / 49 / 0 / 189 / 4 | 76 / 23 / 0 / 162 / 9 |
| lexical-v1/wireVSS-copy | 96 / 101 / 0 / 71 / 2 | 130 / 79 / 0 / 53 / 8 |
| lexical-v1/wireVSS-frozen | 102 / 82 / 0 / 84 / 2 | 119 / 75 / 0 / 69 / 7 |
| mixed-v1/toolVSS-masked-sum | 27 / 17 / 0 / 10 / 216 | 23 / 28 / 0 / 3 / 216 |
| mixed-v1/toolVSS-mixed-sum | 21 / 27 / 0 / 6 / 216 | 36 / 16 / 0 / 2 / 216 |
| mixed-v1/wireVSS-masked-copied | 9 / 24 / 0 / 21 / 216 | 31 / 3 / 0 / 20 / 216 |
| mixed-v1/wireVSS-mixed-copied | 3 / 40 / 0 / 11 / 216 | 37 / 0 / 0 / 17 / 216 |
| mixed-v1/wireVSS-mixed-relative | 8 / 28 / 0 / 18 / 216 | 27 / 1 / 0 / 26 / 216 |
| mixed-v1/wireVSS-mixed-split | 7 / 14 / 0 / 33 / 216 | 21 / 3 / 0 / 30 / 216 |

[Full counts, direction-specific paired intervals and SHA-256 input hashes](report.json) include empty buckets. Reproduce from `nlu-demo/benchmarks/webmeet` with `python3 scripts/context/lengths.py --verify`.
