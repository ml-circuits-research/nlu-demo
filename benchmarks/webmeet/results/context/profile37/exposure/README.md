# Did more matching examples predict a correct score?

In this development panel, the number of teaching replies for a particular axis and direction had little association with correctness. Both models gained most where there were two matching examples. There were too few cases to estimate the benefit of adding data.

The [offline recount](../../../../scripts/context/profile37/exposure.py) uses [the original paired runs](../report.json) and the same confirmed responses from [profile31](../../../../cases/context/profile31/). It checks the saved teaching ledger against the actual typed `tool.profile-infer` arguments and the training hashes of all six fits. The baseline is the corresponding [profile36 domain policy](../../profile36/). Profile37 supervised the score argument. No policy was rerun or retrained. No mixed35 records enter this calculation.

| Training examples with the same axis and direction | Distinct development replies | toolVSS baseline | toolVSS pointer | wireVSS baseline | wireVSS pointer |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 0 | 1 | 0/3 | 1/3 | 0/3 | 0/3 |
| 1 | 18 | 23/54 | 24/54 | 18/54 | 22/54 |
| 2 | 60 | 68/180 | 87/180 | 82/180 | 101/180 |
| 3 | 12 | 14/36 | 10/36 | 16/36 | 16/36 |
| All | 91 | 105/273 | 122/273 | 116/273 | 139/273 |

The denominator includes all three orders, 731 through 733, per confirmed directional reply. A correct result requires a committed score on the requested axis on the correct side of neutral. Missing scores, neutral scores and rejections are unsuccessful. Across orders toolVSS missed 63 opportunities and wireVSS missed 43. The 13 confirmed uninformative replies and 40 disputed replies retain their separate treatment in the [existing evaluation](../README.md).

## Association by reply

The exposure variable is the count of distinct matching training replies among the 205 used to supervise the added pointer. Forty passes reuse those examples. Counts describe the new supervision only. Both comparison arms also inherit existing training, including earlier operation supervision on the same passages.

Each of the 91 replies contributes one value, the fraction of its three orders correct. The change is the paired difference in this fraction. Correlations use 91 rows because the same replies recur across orders. [Per-reply rows](replies.jsonl) identify the exact development line and matching training keys. The underlying evidence lives in `wireVM-webmeet/tests/lineage/simulation/profile37/exposure.json`.

| Model | Pearson r, baseline | Pearson r, pointer | Pearson r, change | Spearman rank correlation, change | Pearson r, change within visitor and direction |
| --- | ---: | ---: | ---: | ---: | ---: |
| toolVSS | 0.003 | −0.076 | −0.063 | −0.067 | 0.015 |
| wireVSS | 0.104 | 0.082 | −0.025 | −0.016 | 0.013 |

The [complete report](report.json) also shows per-seed and per-direction results, separate calculations on the 89 unique axis-direction combinations, and sensitivity to dropping one visitor. Leaving one visitor out changed the correlation with the gain from −0.116 to +0.037 for toolVSS and from −0.101 to +0.025 for wireVSS. These are descriptive ranges. No sampling interval or significance level is claimed.

## What could flatter this result

This is a post hoc analysis of a repeatedly inspected panel of six fictional SOL visitors. The counts were determined by available labels and were never randomized. Of 108 axis-direction combinations, 22 had one training example, 72 had two and 13 had three. The only missing combination was low inquiry. Training examples can differ in difficulty and resemble a visitor to different degrees. Each gain occurred on a low reply and every loss on a high reply. A shift away from a high default can improve the total without establishing broader understanding. A direct data-volume experiment would vary the number of independent examples per axis while keeping the comparison visitors and training procedure fixed.

Recount from the workspace root with Python and the three checked-out repositories.

```sh
python3 -B nlu-demo/benchmarks/webmeet/scripts/context/profile37/exposure.py --check
```
