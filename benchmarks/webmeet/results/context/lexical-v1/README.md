# Matched lexical comparison

Development data only. All cases were visible and used in earlier diagnostic runs. No threshold or winner is selected from this table. Training used the same 102 accepted visitors and 2,048 verified historical sessions, with a single decision policy and 71 operations. See [the recipe](https://github.com/ml-circuits-research/wireVM-webmeet/blob/68eb7ab/tools/simulation/lexical.md). Jobs gpu-85e07e0651bc and gpu-8f14e8d97e2e trained the archives. Jobs gpu-28b6884b34c2 and gpu-5c97668ec63d evaluated wireVSS and toolVSS respectively.

Each visitor column reports cumulative correct directions / estimates on the intended axis. The denominator for coverage is 108, 216, 324 and 540 scheduled replies, respectively. Majority is the number right on the same final scored subset. Missing estimates and blocked replies are distinct. The final columns use the [32 paired short answers](questions/) and [effect-based continuity controls](continuity/). Stored facts are distinct from general knowledge. Follow-up questions come from a controlled schedule, not free choice of topic.

| Policy | 1 | 2 | 3 | 5 | Majority | Missing | Blocked | Short / 32 | Drawing / 32 | Stored / 141 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| [wireVSS-frozen](visitors/wireVSS-frozen.jsonl) | 39/74 | 89/155 | 131/228 | 221/378 | 197 | 153 | 9 | 6 | 31 | 48 |
| [wireVSS-copy](visitors/wireVSS-copy.jsonl) | 46/82 | 93/172 | 136/247 | 226/406 | 208 | 124 | 10 | 11 | 31 | 61 |
| [wireVSS-categories](visitors/wireVSS-categories.jsonl) | 29/41 | 51/84 | 76/124 | 104/176 | 96 | 351 | 13 | 4 | 32 | 47 |
| [toolVSS-frozen](visitors/toolVSS-frozen.jsonl) | 0/3 | 3/9 | 5/11 | 14/21 | 11 | 491 | 28 | 0 | 32 | 47 |
| [toolVSS-copy](visitors/toolVSS-copy.jsonl) | 0/2 | 6/11 | 10/15 | 26/33 | 19 | 476 | 31 | 0 | 32 | 48 |
| [toolVSS-categories](visitors/toolVSS-categories.jsonl) | 3/6 | 12/19 | 16/24 | 31/44 | 24 | 468 | 28 | 0 | 32 | 41 |

[Raw summary](report.json) contains weights, hashes, all prefixes and visitor-level percentile intervals for the paired difference in direction accuracy in percentage points. These are descriptive 2.5th and 97.5th percentiles over 10,000 whole-visitor resamples with seed 731. One training seed does not measure variation across fits. A high precision on a few observed directions can coexist with very low coverage. The [separate interruption diagnostic](../review-session/) illustrates why clean drawing controls are insufficient.
