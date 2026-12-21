# Effect of 437 additional messages · f3b4cc9aacd3b470

The same messages, readers, initialization, thresholds and session logic are used on both sides. The training set grew from 2,365 to 2,802 messages. Both the fitted policy and its literal counts changed. The two MiniLM-trained controls use vectors without the literal counts. The deployed MiniLM path is fixed and has no before/after estimate.

Gains and losses count turns that switched result. Exact also rejects extra axes. A complete story requires five successful turns. The interval is a descriptive 95% percentile interval on the change in success rate, in percentage points, from 10,000 paired draws of whole stories with replacement. It reflects variation across these stories only. The stories were written to cover specific axes. They are neither a random sample of users nor independent human annotations. The intervals exclude model seed variation.

## 12 stories written after release

| Strategy | Before | After | Gained | Lost | Change in pp [95%] | Exact before → after | Complete before → after |
|---|---:|---:|---:|---:|---:|---:|---:|
| rvss-toolVSS | 30/60 | 30/60 | 1 | 1 | 0.0 [-5.0, 5.0] | 26 → 24 | 0 → 0 / 12 |
| rvss-wireVSS | 29/60 | 30/60 | 1 | 0 | 1.7 [0.0, 5.0] | 23 → 26 | 0 → 0 / 12 |
| brainvss-toolVSS | 31/60 | 30/60 | 0 | 1 | -1.7 [-5.0, 0.0] | 27 → 27 | 0 → 0 / 12 |
| brainvss-wireVSS | 27/60 | 29/60 | 3 | 1 | 3.3 [-3.3, 10.0] | 22 → 23 | 0 → 0 / 12 |
| MiniLM-trained-toolVSS | 22/60 | 28/60 | 9 | 3 | 10.0 [0.0, 20.0] | 21 → 26 | 0 → 0 / 12 |
| MiniLM-trained-wireVSS | 27/60 | 27/60 | 8 | 8 | 0.0 [-11.7, 11.7] | 25 → 25 | 0 → 0 / 12 |
| MiniLM-toolVSS | fixed | 34/60 | — | — | — | 24 | 0/12 |
| MiniLM-wireVSS | fixed | 33/60 | — | — | — | 23 | 0/12 |

[Before](axes-v1-blind/REPORT.md) · [After](axes-blind/REPORT.md)

## 32 stories used during development

| Strategy | Before | After | Gained | Lost | Change in pp [95%] | Exact before → after | Complete before → after |
|---|---:|---:|---:|---:|---:|---:|---:|
| rvss-toolVSS | 67/160 | 72/160 | 9 | 4 | 3.1 [-1.3, 7.5] | 28 → 31 | 2 → 2 / 32 |
| rvss-wireVSS | 67/160 | 71/160 | 7 | 3 | 2.5 [-0.6, 5.6] | 28 → 31 | 1 → 2 / 32 |
| brainvss-toolVSS | 66/160 | 74/160 | 10 | 2 | 5.0 [0.6, 10.0] | 28 → 33 | 2 → 3 / 32 |
| brainvss-wireVSS | 70/160 | 72/160 | 5 | 3 | 1.3 [-1.9, 4.4] | 28 → 31 | 2 → 3 / 32 |
| MiniLM-trained-toolVSS | 28/160 | 42/160 | 20 | 6 | 8.8 [3.1, 14.4] | 24 → 34 | 0 → 0 / 32 |
| MiniLM-trained-wireVSS | 35/160 | 38/160 | 13 | 10 | 1.9 [-5.0, 8.8] | 33 → 29 | 0 → 0 / 32 |
| MiniLM-toolVSS | fixed | 80/160 | — | — | — | 33 | 2/32 |
| MiniLM-wireVSS | fixed | 80/160 | — | — | — | 33 | 2/32 |

[Before](axes-v1/REPORT.md) · [After](axes/REPORT.md)

## New stories by target type

The first three columns partition the 60 turns. The last two count individual target directions in the same turns. A negative label indicates the low pole of an axis. It need not be a grammatical negation.

| Strategy | Controls | One axis | Two axes | Low pole | High pole |
|---|---:|---:|---:|---:|---:|
| rvss-toolVSS | 10 → 10 / 12 | 17 → 18 / 36 | 3 → 2 / 12 | 1 → 2 / 11 | 28 → 28 / 49 |
| rvss-wireVSS | 10 → 10 / 12 | 17 → 18 / 36 | 2 → 2 / 12 | 1 → 2 / 11 | 28 → 27 / 49 |
| brainvss-toolVSS | 10 → 10 / 12 | 18 → 18 / 36 | 3 → 2 / 12 | 2 → 2 / 11 | 28 → 28 / 49 |
| brainvss-wireVSS | 10 → 10 / 12 | 15 → 17 / 36 | 2 → 2 / 12 | 0 → 2 / 11 | 27 → 26 / 49 |
| MiniLM-toolVSS | 11 / 12 | 19 / 36 | 4 / 12 | 4 / 11 | 29 / 49 |
| MiniLM-wireVSS | 10 / 12 | 19 / 36 | 4 / 12 | 4 / 11 | 29 / 49 |
