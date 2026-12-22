# Is the syntax of earlier exchanges helpful?

[Protocol](../../../scripts/context/world22.md) · [Counts and hashes](counts.json) · [Jobs](jobs.txt) · [Full-history reference](../joint-100/same-weights.md)

The two runs of each joint100 model share weights, questions, rVSS readings and initial worlds. Both accumulate the actual profile, including wrong estimates. The second run drops only the earlier question and reply readings before each decision sequence. Both keep the open question and the current answer. All first-turn decisions, calls, statuses and observations must match. The prepared first question is not a prediction. Future question options follow the published schedule. This is visible development, not an independent test.

| Model | Earlier syntax | Right / 497 | Opposite / 497 | Right at end / 497 | Committed / 540 | Blocked / 540 | Over 20 decisions / 540 | Finished / 108 |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| toolVSS | full | 295 | 170 | 285 | 532 | 6 | 0 | 106 |
| toolVSS | omitted | 285 | 151 | 282 | 529 | 8 | 0 | 105 |
| wireVSS | full | 221 | 146 | 211 | 443 | 68 | 16 | 79 |
| wireVSS | omitted | 219 | 155 | 204 | 436 | 72 | 19 | 74 |

* toolVSS gained 14 and lost 24 confirmed directions. Change -2.0 percentage points, descriptive interval [-4.5, 0.4]. Where both runs produced a direction, the full run got 277 right and the reduced run got 280 right out of 429.
* wireVSS gained 33 and lost 35 confirmed directions. Change -0.4 percentage points, descriptive interval [-4.6, 3.7]. Where both runs produced a direction, the full run got 204 right and the reduced run got 199 right out of 343.

Directions use 497 confirmed answers. Blocked slots, rejected transactions and programs over 20 decisions receive no credit. Final direction reads the accumulated score for the same axis. The paired 95% percentile intervals resample 108 whole visitors 10,000 times, seed 731. They omit uncertainty from training and selection. The on-both count excludes abstentions and failures and can look better. Later inputs differ through earlier model choices. No retraining or history-only model was tested.
