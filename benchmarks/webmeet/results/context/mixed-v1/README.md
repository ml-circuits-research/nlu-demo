# Mixed context comparison

Development inputs seen during earlier diagnostics. This pilot applies an operation loss mask to uncertain observation boundaries. The masked controls use 510 personal replies. The mixed candidates add 88 turns from five completed mixed conversations, with the same 4,035 base turns. Each model learned from frozen lexical features in five passes. The 72 output classes include stop. See [training](https://github.com/ml-circuits-research/wireVM-webmeet/blob/db33f58/tools/simulation/mixed.py). Jobs gpu-4123d26ebc9b and gpu-4d09669acb24 trained wireVSS and toolVSS respectively. Jobs gpu-26ce79c968f0 and gpu-65594d74bd8b ran the development suites. Job gpu-3dea15cba30a ran the separate [session interruption probe](session/) with the original messages and an unchanged demo session module.

Each visitor column reports cumulative correct directions / estimates on the intended axis. The denominator for coverage is 108, 216, 324 and 540 scheduled replies, respectively. Majority is the number right on the same final scored subset. The final columns use the [32 paired short answers](questions/) and [effect-based continuity controls](continuity/). Stored facts are distinct from general knowledge. Follow-up questions use a controlled schedule. The model must request a follow-up to continue.

| Policy | 1 | 2 | 3 | 5 | Majority | Missing | Blocked | Short / 32 | Drawing / 32 | Stored / 141 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| [wireVSS-masked-copied](visitors/wireVSS-masked-copied.jsonl) | 40/67 | 40/67 | 40/67 | 40/67 | 34 | 41 | 432 | 11 | 31 | 62 |
| [wireVSS-mixed-copied](visitors/wireVSS-mixed-copied.jsonl) | 40/80 | 40/80 | 40/80 | 40/80 | 39 | 28 | 432 | 10 | 32 | 43 |
| [wireVSS-mixed-relative](visitors/wireVSS-mixed-relative.jsonl) | 35/64 | 35/64 | 35/64 | 35/64 | 28 | 44 | 432 | 12 | 32 | 61 |
| [wireVSS-mixed-split](visitors/wireVSS-mixed-split.jsonl) | 28/45 | 28/45 | 28/45 | 28/45 | 20 | 63 | 432 | 13 | 32 | 61 |
| [toolVSS-masked-sum](visitors/toolVSS-masked-sum.jsonl) | 50/95 | 50/95 | 50/95 | 50/95 | 50 | 13 | 432 | 0 | 32 | 41 |
| [toolVSS-mixed-sum](visitors/toolVSS-mixed-sum.jsonl) | 57/100 | 57/100 | 57/100 | 57/100 | 51 | 8 | 432 | 0 | 31 | 46 |

## Does the interview continue?

| Policy | Asked | Missing follow-up | Rejected | Extra scores | Reached five | Finished five |
|---|---:|---:|---:|---:|---:|---:|
| wireVSS-masked-copied | 0 | 69 | 38 | 519 | 0 | 0 |
| wireVSS-mixed-copied | 0 | 80 | 27 | 1088 | 0 | 0 |
| wireVSS-mixed-relative | 0 | 64 | 43 | 1167 | 0 | 0 |
| wireVSS-mixed-split | 0 | 48 | 59 | 942 | 0 | 0 |
| toolVSS-masked-sum | 0 | 105 | 2 | 16 | 0 | 0 |
| toolVSS-mixed-sum | 0 | 103 | 4 | 36 | 0 | 0 |

[Raw summary](report.json) records hashes and all prefixes. The interval uses the 2.5th and 97.5th percentiles of 10,000 visitor-level bootstrap samples, seed 731, for the paired accuracy difference against the majority on scored replies. A missing interval means no supported comparison. Failure to continue removes later replies from the accuracy denominator. Extra scores have no direction label on that reply and are not counted as successes. The independent session probe records board labels and calls but cannot establish a colour from a status alone. Repeated calls and refusals are kept. This is a training diagnostic on visible data, with one seed.
