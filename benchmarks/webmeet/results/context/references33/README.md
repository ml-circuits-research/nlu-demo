# Inspection supervision and argument training

[Original protocol](../../../../../../wireVM-webmeet/tools/simulation/references33/) · [Cases](../../../cases/context/references31/) · [Matched parents](../references32/) · [Raw comparisons](report.json) · [Pworker jobs](jobs.json)

All cells use input4. Follow teaches the edit twice. Full teaches the preceding inspection and the edit once each. None is that unprojected parent. Random and contrast add the original fit31 argument projection after training the parent. Each projection is refitted to its own parent on the original 846 verified rows. Contrast trains against the highest scoring conflicting object, random against a uniformly sampled conflicting object. No extra order features are active.

The ranking uses the mean number of prepared pairs with both branches correct. Each triplet lists counts for seeds 731, 732 and 733. Prepared pairs provide the earlier exchange. Own requires the same policy to reproduce all earlier effects and responses too. Controls stay separate. Setup counts own-history branches with a correct preceding exchange.

## toolVSS

| Rank | Allocation + projection | Mean /32 | Prepared /32 | Setup /48 | Own /24 | Invariant /8 | Selection /8 |
|---:|---|---:|---|---|---|---|---|
| 1 | follow + random | 17.33 | 19, 15, 18 | 10, 10, 8 | 3, 1, 2 | 3, 3, 6 | 6, 6, 6 |
| 2 | follow + contrast | 16.67 | 19, 16, 15 | 10, 10, 8 | 3, 2, 1 | 2, 1, 2 | 6, 6, 6 |
| 3 | full + contrast | 16.00 | 18, 16, 14 | 17, 22, 20 | 6, 7, 6 | 2, 1, 2 | 6, 8, 7 |
| 4 | full + random | 15.33 | 18, 14, 14 | 19, 22, 20 | 8, 5, 7 | 3, 2, 5 | 6, 7, 7 |
| 5 | follow + none | 0.33 | 0, 0, 1 | 7, 7, 6 | 0, 0, 1 | 3, 3, 3 | 5, 5, 5 |
| 5 | full + none | 0.33 | 1, 0, 0 | 6, 5, 3 | 1, 0, 0 | 4, 3, 4 | 5, 6, 6 |

### Prepared pairs

| First minus second | Won / lost / tied per seed | Change, pp | Paired interval, pp |
|---|---|---:|---:|
| full + none minus follow + none | 1/0/31 · 0/0/32 · 0/1/31 | +0.00 | -4.17 to 4.17 |
| full + random minus follow + random | 1/2/29 · 2/3/27 · 2/6/24 | -6.25 | -20.83 to 6.25 |
| full + contrast minus follow + contrast | 1/2/29 · 3/3/26 · 1/2/29 | -2.08 | -12.5 to 9.38 |
| follow + contrast minus follow + random | 0/0/32 · 2/1/29 · 1/4/27 | -2.08 | -12.5 to 6.25 |
| follow + contrast minus follow + none | 19/0/13 · 16/0/16 · 15/1/16 | +51.04 | 33.33 to 68.75 |
| follow + random minus follow + none | 19/0/13 · 15/0/17 · 17/0/15 | +53.12 | 35.42 to 70.83 |
| full + contrast minus full + random | 0/0/32 · 3/1/28 · 2/2/28 | +2.08 | -6.25 to 10.42 |
| full + contrast minus full + none | 17/0/15 · 16/0/16 · 14/0/18 | +48.96 | 32.29 to 65.62 |
| full + random minus full + none | 17/0/15 · 14/0/18 · 14/0/18 | +46.88 | 30.21 to 64.58 |

### Own-history pairs

| First minus second | Won / lost / tied per seed | Change, pp | Paired interval, pp |
|---|---|---:|---:|
| full + none minus follow + none | 1/0/23 · 0/0/24 · 0/1/23 | +0.00 | -5.56 to 5.56 |
| full + random minus follow + random | 6/1/17 · 5/1/18 · 7/2/15 | +19.44 | 0.0 to 40.28 |
| full + contrast minus follow + contrast | 4/1/19 · 6/1/17 · 6/1/17 | +18.06 | 0.0 to 37.5 |
| follow + contrast minus follow + random | 0/0/24 · 1/0/23 · 0/1/23 | +0.00 | -5.56 to 5.56 |
| follow + contrast minus follow + none | 3/0/21 · 2/0/22 · 1/1/22 | +6.94 | -2.78 to 20.83 |
| follow + random minus follow + none | 3/0/21 · 1/0/23 · 1/0/23 | +6.94 | 0.0 to 18.06 |
| full + contrast minus full + random | 0/2/22 · 2/0/22 · 0/1/23 | -1.39 | -12.5 to 9.72 |
| full + contrast minus full + none | 5/0/19 · 7/0/17 · 6/0/18 | +25.00 | 9.72 to 43.06 |
| full + random minus full + none | 7/0/17 · 5/0/19 · 7/0/17 | +26.39 | 9.72 to 45.83 |

### First tool on the initial request

| Allocation + projection | Inspection chosen /48 | Right inspection call /48 | Returned reply /48 | Inspection on count /16 | Inspection on select /16 |
|---|---|---|---|---|---|
| follow + random | 11, 10, 10 | 9, 10, 8 | 9, 10, 8 | 0, 0, 0 | 0, 0, 0 |
| follow + contrast | 11, 10, 10 | 9, 10, 9 | 9, 10, 9 | 0, 0, 0 | 0, 0, 0 |
| full + contrast | 42, 47, 44 | 38, 46, 43 | 38, 46, 43 | 7, 7, 4 | 7, 7, 7 |
| full + random | 42, 47, 44 | 41, 47, 43 | 41, 47, 43 | 7, 7, 4 | 7, 7, 7 |
| follow + none | 11, 10, 10 | 5, 5, 5 | 5, 5, 5 | 0, 0, 0 | 0, 0, 0 |
| full + none | 42, 47, 44 | 17, 15, 12 | 17, 15, 12 | 7, 7, 4 | 7, 7, 7 |

## wireVSS

| Rank | Allocation + projection | Mean /32 | Prepared /32 | Setup /48 | Own /24 | Invariant /8 | Selection /8 |
|---:|---|---:|---|---|---|---|---|
| 1 | full + contrast | 18.67 | 19, 18, 19 | 28, 28, 29 | 8, 7, 8 | 6, 4, 1 | 7, 7, 7 |
| 2 | full + random | 18.00 | 17, 17, 20 | 28, 28, 29 | 8, 8, 8 | 3, 5, 4 | 7, 6, 7 |
| 3 | follow + contrast | 17.67 | 20, 16, 17 | 14, 13, 12 | 2, 3, 3 | 5, 3, 3 | 7, 7, 7 |
| 4 | follow + random | 14.67 | 15, 15, 14 | 14, 13, 12 | 1, 3, 2 | 4, 4, 3 | 7, 6, 7 |
| 5 | full + none | 3.67 | 4, 3, 4 | 23, 23, 24 | 1, 1, 2 | 3, 3, 3 | 6, 5, 5 |
| 6 | follow + none | 2.67 | 4, 3, 1 | 13, 13, 12 | 0, 1, 0 | 3, 4, 5 | 5, 5, 5 |

### Prepared pairs

| First minus second | Won / lost / tied per seed | Change, pp | Paired interval, pp |
|---|---|---:|---:|
| full + none minus follow + none | 2/2/28 · 1/1/30 · 4/1/27 | +3.12 | -7.29 to 14.58 |
| full + random minus follow + random | 4/2/26 · 3/1/28 · 6/0/26 | +10.42 | -1.04 to 21.88 |
| full + contrast minus follow + contrast | 1/2/29 · 4/2/26 · 5/3/24 | +3.12 | -9.38 to 15.62 |
| follow + contrast minus follow + random | 5/0/27 · 2/1/29 · 4/1/27 | +9.38 | -1.04 to 20.83 |
| follow + contrast minus follow + none | 16/0/16 · 13/0/19 · 16/0/16 | +46.88 | 30.21 to 63.54 |
| follow + random minus follow + none | 11/0/21 · 12/0/20 · 13/0/19 | +37.50 | 22.92 to 52.08 |
| full + contrast minus full + random | 2/0/30 · 2/1/29 · 2/3/27 | +2.08 | -8.33 to 12.5 |
| full + contrast minus full + none | 15/0/17 · 15/0/17 · 15/0/17 | +46.88 | 31.25 to 62.5 |
| full + random minus full + none | 13/0/19 · 14/0/18 · 16/0/16 | +44.79 | 28.12 to 60.42 |

### Own-history pairs

| First minus second | Won / lost / tied per seed | Change, pp | Paired interval, pp |
|---|---|---:|---:|
| full + none minus follow + none | 1/0/23 · 1/1/22 · 2/0/22 | +4.17 | -4.17 to 15.28 |
| full + random minus follow + random | 8/1/15 · 8/3/13 · 7/1/16 | +25.00 | 2.78 to 45.83 |
| full + contrast minus follow + contrast | 7/1/16 · 7/3/14 · 7/2/15 | +20.83 | -1.39 to 43.06 |
| follow + contrast minus follow + random | 1/0/23 · 0/0/24 · 1/0/23 | +2.78 | 0.0 to 8.33 |
| follow + contrast minus follow + none | 2/0/22 · 2/0/22 · 3/0/21 | +9.72 | 0.0 to 20.83 |
| follow + random minus follow + none | 1/0/23 · 2/0/22 · 2/0/22 | +6.94 | 0.0 to 18.06 |
| full + contrast minus full + random | 0/0/24 · 0/1/23 · 1/1/22 | -1.39 | -8.33 to 5.56 |
| full + contrast minus full + none | 7/0/17 · 6/0/18 · 6/0/18 | +26.39 | 11.11 to 43.06 |
| full + random minus full + none | 7/0/17 · 7/0/17 · 6/0/18 | +27.78 | 12.5 to 44.44 |

### First tool on the initial request

| Allocation + projection | Inspection chosen /48 | Right inspection call /48 | Returned reply /48 | Inspection on count /16 | Inspection on select /16 |
|---|---|---|---|---|---|
| full + contrast | 38, 38, 41 | 37, 37, 40 | 37, 37, 40 | 4, 4, 4 | 2, 3, 3 |
| full + random | 38, 38, 41 | 36, 36, 39 | 36, 36, 39 | 4, 4, 4 | 2, 3, 3 |
| follow + contrast | 7, 4, 3 | 6, 4, 3 | 6, 4, 3 | 1, 0, 0 | 0, 0, 0 |
| follow + random | 7, 4, 3 | 6, 4, 3 | 6, 4, 3 | 1, 0, 0 | 0, 0, 0 |
| full + none | 38, 38, 41 | 26, 27, 28 | 26, 27, 28 | 4, 4, 4 | 2, 3, 3 |
| follow + none | 7, 4, 3 | 3, 3, 2 | 3, 3, 2 | 1, 0, 0 | 0, 0, 0 |

## What could flatter these results?

These are visible development cases from a single author. Earlier results suggested the combined intervention. The 23 original paired training prefixes occur in both adaptation stages. A prepared exchange can conceal a failed first step in a real session. An improvement in inspection frequency may impair counting or selecting. The first-turn diagnostic includes the invariant control and never contributes extra credit. The descriptive 95% intervals use 4,000 matched resamples of seeds and whole pairs. The many comparisons and only three seeds do not support a general ranking of architectures.

Per-run elapsed time is stored in report.json as ms for 272 policy turns. Projection seconds cover both projections fitted to that parent. Timings include contention with simultaneous jobs. They are not browser latency measurements.

## Prepared history

History requires a different object for the two branches. Both, one and neither count pairs. Same end scene includes refusals. Invariant and selection count pairs with both effects correct in the two control groups.

| Archive | Both / 32 | One / 32 | Neither / 32 | Branches / 64 | Same end scene / 32 | Invariant / 8 | Selection / 8 |
|---|---:|---:|---:|---:|---:|---:|---:|
| [toolVSS-input4-references32-follow-731](../references31/runs/toolVSS-input4-references32-follow-731/) | 0 | 8 | 24 | 8 | 24 | 3 | 5 |
| [toolVSS-input4-references32-follow-732](../references31/runs/toolVSS-input4-references32-follow-732/) | 0 | 7 | 25 | 7 | 20 | 3 | 5 |
| [toolVSS-input4-references32-follow-733](../references31/runs/toolVSS-input4-references32-follow-733/) | 1 | 8 | 23 | 10 | 20 | 3 | 5 |
| [toolVSS-input4-references33-follow-random-731](../references31/runs/toolVSS-input4-references33-follow-random-731/) | 19 | 2 | 11 | 40 | 8 | 3 | 6 |
| [toolVSS-input4-references33-follow-random-732](../references31/runs/toolVSS-input4-references33-follow-random-732/) | 15 | 5 | 12 | 35 | 11 | 3 | 6 |
| [toolVSS-input4-references33-follow-random-733](../references31/runs/toolVSS-input4-references33-follow-random-733/) | 18 | 4 | 10 | 40 | 9 | 6 | 6 |
| [toolVSS-input4-references33-follow-contrast-731](../references31/runs/toolVSS-input4-references33-follow-contrast-731/) | 19 | 2 | 11 | 40 | 9 | 2 | 6 |
| [toolVSS-input4-references33-follow-contrast-732](../references31/runs/toolVSS-input4-references33-follow-contrast-732/) | 16 | 5 | 11 | 37 | 10 | 1 | 6 |
| [toolVSS-input4-references33-follow-contrast-733](../references31/runs/toolVSS-input4-references33-follow-contrast-733/) | 15 | 8 | 9 | 38 | 12 | 2 | 6 |
| [toolVSS-input4-references32-full-731](../references31/runs/toolVSS-input4-references32-full-731/) | 1 | 10 | 21 | 12 | 19 | 4 | 5 |
| [toolVSS-input4-references32-full-732](../references31/runs/toolVSS-input4-references32-full-732/) | 0 | 10 | 22 | 10 | 18 | 3 | 6 |
| [toolVSS-input4-references32-full-733](../references31/runs/toolVSS-input4-references32-full-733/) | 0 | 10 | 22 | 10 | 21 | 4 | 6 |
| [toolVSS-input4-references33-full-random-731](../references31/runs/toolVSS-input4-references33-full-random-731/) | 18 | 4 | 10 | 40 | 10 | 3 | 6 |
| [toolVSS-input4-references33-full-random-732](../references31/runs/toolVSS-input4-references33-full-random-732/) | 14 | 7 | 11 | 35 | 12 | 2 | 7 |
| [toolVSS-input4-references33-full-random-733](../references31/runs/toolVSS-input4-references33-full-random-733/) | 14 | 6 | 12 | 34 | 13 | 5 | 7 |
| [toolVSS-input4-references33-full-contrast-731](../references31/runs/toolVSS-input4-references33-full-contrast-731/) | 18 | 4 | 10 | 40 | 11 | 2 | 6 |
| [toolVSS-input4-references33-full-contrast-732](../references31/runs/toolVSS-input4-references33-full-contrast-732/) | 16 | 5 | 11 | 37 | 11 | 1 | 8 |
| [toolVSS-input4-references33-full-contrast-733](../references31/runs/toolVSS-input4-references33-full-contrast-733/) | 14 | 7 | 11 | 35 | 13 | 2 | 7 |
| [wireVSS-input4-references32-follow-731](../references31/runs/wireVSS-input4-references32-follow-731/) | 4 | 13 | 15 | 21 | 16 | 3 | 5 |
| [wireVSS-input4-references32-follow-732](../references31/runs/wireVSS-input4-references32-follow-732/) | 3 | 15 | 14 | 21 | 15 | 4 | 5 |
| [wireVSS-input4-references32-follow-733](../references31/runs/wireVSS-input4-references32-follow-733/) | 1 | 16 | 15 | 18 | 19 | 5 | 5 |
| [wireVSS-input4-references33-follow-random-731](../references31/runs/wireVSS-input4-references33-follow-random-731/) | 15 | 10 | 7 | 40 | 12 | 4 | 7 |
| [wireVSS-input4-references33-follow-random-732](../references31/runs/wireVSS-input4-references33-follow-random-732/) | 15 | 9 | 8 | 39 | 12 | 4 | 6 |
| [wireVSS-input4-references33-follow-random-733](../references31/runs/wireVSS-input4-references33-follow-random-733/) | 14 | 9 | 9 | 37 | 10 | 3 | 7 |
| [wireVSS-input4-references33-follow-contrast-731](../references31/runs/wireVSS-input4-references33-follow-contrast-731/) | 20 | 5 | 7 | 45 | 9 | 5 | 7 |
| [wireVSS-input4-references33-follow-contrast-732](../references31/runs/wireVSS-input4-references33-follow-contrast-732/) | 16 | 8 | 8 | 40 | 10 | 3 | 7 |
| [wireVSS-input4-references33-follow-contrast-733](../references31/runs/wireVSS-input4-references33-follow-contrast-733/) | 17 | 6 | 9 | 40 | 11 | 3 | 7 |
| [wireVSS-input4-references32-full-731](../references31/runs/wireVSS-input4-references32-full-731/) | 4 | 13 | 15 | 21 | 18 | 3 | 6 |
| [wireVSS-input4-references32-full-732](../references31/runs/wireVSS-input4-references32-full-732/) | 3 | 11 | 18 | 17 | 22 | 3 | 5 |
| [wireVSS-input4-references32-full-733](../references31/runs/wireVSS-input4-references32-full-733/) | 4 | 16 | 12 | 24 | 18 | 3 | 5 |
| [wireVSS-input4-references33-full-random-731](../references31/runs/wireVSS-input4-references33-full-random-731/) | 17 | 7 | 8 | 41 | 10 | 3 | 7 |
| [wireVSS-input4-references33-full-random-732](../references31/runs/wireVSS-input4-references33-full-random-732/) | 17 | 7 | 8 | 41 | 10 | 5 | 6 |
| [wireVSS-input4-references33-full-random-733](../references31/runs/wireVSS-input4-references33-full-random-733/) | 20 | 5 | 7 | 45 | 8 | 4 | 7 |
| [wireVSS-input4-references33-full-contrast-731](../references31/runs/wireVSS-input4-references33-full-contrast-731/) | 19 | 5 | 8 | 43 | 12 | 6 | 7 |
| [wireVSS-input4-references33-full-contrast-732](../references31/runs/wireVSS-input4-references33-full-contrast-732/) | 18 | 6 | 8 | 42 | 11 | 4 | 7 |
| [wireVSS-input4-references33-full-contrast-733](../references31/runs/wireVSS-input4-references33-full-contrast-733/) | 19 | 6 | 7 | 44 | 10 | 1 | 7 |

### What changed between the two prepared histories?

Both branches must reach the correct final board. One pair means two separate conversations. Each family has eight pairs.

| Archive | Earlier user mention | Earlier assistant answer | Both speakers | Count interruption |
|---|---:|---:|---:|---:|
| [toolVSS-input4-references32-follow-731](../references31/runs/toolVSS-input4-references32-follow-731/) | 0 | 0 | 0 | 0 |
| [toolVSS-input4-references32-follow-732](../references31/runs/toolVSS-input4-references32-follow-732/) | 0 | 0 | 0 | 0 |
| [toolVSS-input4-references32-follow-733](../references31/runs/toolVSS-input4-references32-follow-733/) | 1 | 0 | 0 | 0 |
| [toolVSS-input4-references33-follow-random-731](../references31/runs/toolVSS-input4-references33-follow-random-731/) | 5 | 3 | 7 | 4 |
| [toolVSS-input4-references33-follow-random-732](../references31/runs/toolVSS-input4-references33-follow-random-732/) | 3 | 3 | 5 | 4 |
| [toolVSS-input4-references33-follow-random-733](../references31/runs/toolVSS-input4-references33-follow-random-733/) | 5 | 3 | 6 | 4 |
| [toolVSS-input4-references33-follow-contrast-731](../references31/runs/toolVSS-input4-references33-follow-contrast-731/) | 5 | 3 | 7 | 4 |
| [toolVSS-input4-references33-follow-contrast-732](../references31/runs/toolVSS-input4-references33-follow-contrast-732/) | 3 | 3 | 6 | 4 |
| [toolVSS-input4-references33-follow-contrast-733](../references31/runs/toolVSS-input4-references33-follow-contrast-733/) | 3 | 2 | 6 | 4 |
| [toolVSS-input4-references32-full-731](../references31/runs/toolVSS-input4-references32-full-731/) | 1 | 0 | 0 | 0 |
| [toolVSS-input4-references32-full-732](../references31/runs/toolVSS-input4-references32-full-732/) | 0 | 0 | 0 | 0 |
| [toolVSS-input4-references32-full-733](../references31/runs/toolVSS-input4-references32-full-733/) | 0 | 0 | 0 | 0 |
| [toolVSS-input4-references33-full-random-731](../references31/runs/toolVSS-input4-references33-full-random-731/) | 5 | 1 | 7 | 5 |
| [toolVSS-input4-references33-full-random-732](../references31/runs/toolVSS-input4-references33-full-random-732/) | 3 | 2 | 5 | 4 |
| [toolVSS-input4-references33-full-random-733](../references31/runs/toolVSS-input4-references33-full-random-733/) | 3 | 0 | 7 | 4 |
| [toolVSS-input4-references33-full-contrast-731](../references31/runs/toolVSS-input4-references33-full-contrast-731/) | 5 | 1 | 7 | 5 |
| [toolVSS-input4-references33-full-contrast-732](../references31/runs/toolVSS-input4-references33-full-contrast-732/) | 4 | 2 | 6 | 4 |
| [toolVSS-input4-references33-full-contrast-733](../references31/runs/toolVSS-input4-references33-full-contrast-733/) | 2 | 2 | 6 | 4 |
| [wireVSS-input4-references32-follow-731](../references31/runs/wireVSS-input4-references32-follow-731/) | 1 | 0 | 0 | 3 |
| [wireVSS-input4-references32-follow-732](../references31/runs/wireVSS-input4-references32-follow-732/) | 1 | 0 | 0 | 2 |
| [wireVSS-input4-references32-follow-733](../references31/runs/wireVSS-input4-references32-follow-733/) | 0 | 0 | 0 | 1 |
| [wireVSS-input4-references33-follow-random-731](../references31/runs/wireVSS-input4-references33-follow-random-731/) | 2 | 1 | 7 | 5 |
| [wireVSS-input4-references33-follow-random-732](../references31/runs/wireVSS-input4-references33-follow-random-732/) | 4 | 1 | 6 | 4 |
| [wireVSS-input4-references33-follow-random-733](../references31/runs/wireVSS-input4-references33-follow-random-733/) | 3 | 2 | 5 | 4 |
| [wireVSS-input4-references33-follow-contrast-731](../references31/runs/wireVSS-input4-references33-follow-contrast-731/) | 4 | 3 | 7 | 6 |
| [wireVSS-input4-references33-follow-contrast-732](../references31/runs/wireVSS-input4-references33-follow-contrast-732/) | 3 | 1 | 7 | 5 |
| [wireVSS-input4-references33-follow-contrast-733](../references31/runs/wireVSS-input4-references33-follow-contrast-733/) | 4 | 2 | 6 | 5 |
| [wireVSS-input4-references32-full-731](../references31/runs/wireVSS-input4-references32-full-731/) | 2 | 1 | 0 | 1 |
| [wireVSS-input4-references32-full-732](../references31/runs/wireVSS-input4-references32-full-732/) | 2 | 0 | 0 | 1 |
| [wireVSS-input4-references32-full-733](../references31/runs/wireVSS-input4-references32-full-733/) | 1 | 1 | 1 | 1 |
| [wireVSS-input4-references33-full-random-731](../references31/runs/wireVSS-input4-references33-full-random-731/) | 5 | 1 | 7 | 4 |
| [wireVSS-input4-references33-full-random-732](../references31/runs/wireVSS-input4-references33-full-random-732/) | 5 | 1 | 6 | 5 |
| [wireVSS-input4-references33-full-random-733](../references31/runs/wireVSS-input4-references33-full-random-733/) | 5 | 4 | 6 | 5 |
| [wireVSS-input4-references33-full-contrast-731](../references31/runs/wireVSS-input4-references33-full-contrast-731/) | 5 | 1 | 7 | 6 |
| [wireVSS-input4-references33-full-contrast-732](../references31/runs/wireVSS-input4-references33-full-contrast-732/) | 5 | 2 | 5 | 6 |
| [wireVSS-input4-references33-full-contrast-733](../references31/runs/wireVSS-input4-references33-full-contrast-733/) | 5 | 3 | 6 | 5 |

## Model conducts the conversation

The policy starts from the board and chooses all operations. Setup counts branches with the correct earlier responses and state. Final counts final effects including accidental recoveries. Passed requires the complete setup and final effect in the same branch. Answer-only pairs are excluded here as specified before fitting.

| Archive | Setup / 48 | Final / 48 | Passed / 48 | Both / 24 | One / 24 | Neither / 24 | Invariant / 8 | Selection / 8 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [toolVSS-input4-references32-follow-731](../references31/runs/toolVSS-input4-references32-follow-731/) | 7 | 7 | 1 | 0 | 1 | 23 | 0 | 0 |
| [toolVSS-input4-references32-follow-732](../references31/runs/toolVSS-input4-references32-follow-732/) | 7 | 6 | 1 | 0 | 1 | 23 | 0 | 0 |
| [toolVSS-input4-references32-follow-733](../references31/runs/toolVSS-input4-references32-follow-733/) | 6 | 5 | 2 | 1 | 0 | 23 | 0 | 0 |
| [toolVSS-input4-references33-follow-random-731](../references31/runs/toolVSS-input4-references33-follow-random-731/) | 10 | 19 | 9 | 3 | 3 | 18 | 0 | 0 |
| [toolVSS-input4-references33-follow-random-732](../references31/runs/toolVSS-input4-references33-follow-random-732/) | 10 | 14 | 8 | 1 | 6 | 17 | 0 | 1 |
| [toolVSS-input4-references33-follow-random-733](../references31/runs/toolVSS-input4-references33-follow-random-733/) | 8 | 14 | 8 | 2 | 4 | 18 | 0 | 1 |
| [toolVSS-input4-references33-follow-contrast-731](../references31/runs/toolVSS-input4-references33-follow-contrast-731/) | 10 | 18 | 9 | 3 | 3 | 18 | 0 | 1 |
| [toolVSS-input4-references33-follow-contrast-732](../references31/runs/toolVSS-input4-references33-follow-contrast-732/) | 10 | 15 | 9 | 2 | 5 | 17 | 0 | 1 |
| [toolVSS-input4-references33-follow-contrast-733](../references31/runs/toolVSS-input4-references33-follow-contrast-733/) | 8 | 14 | 7 | 1 | 5 | 18 | 0 | 0 |
| [toolVSS-input4-references32-full-731](../references31/runs/toolVSS-input4-references32-full-731/) | 6 | 12 | 3 | 1 | 1 | 22 | 2 | 0 |
| [toolVSS-input4-references32-full-732](../references31/runs/toolVSS-input4-references32-full-732/) | 5 | 9 | 2 | 0 | 2 | 22 | 0 | 0 |
| [toolVSS-input4-references32-full-733](../references31/runs/toolVSS-input4-references32-full-733/) | 3 | 12 | 2 | 0 | 2 | 22 | 1 | 0 |
| [toolVSS-input4-references33-full-random-731](../references31/runs/toolVSS-input4-references33-full-random-731/) | 19 | 29 | 18 | 8 | 2 | 14 | 3 | 0 |
| [toolVSS-input4-references33-full-random-732](../references31/runs/toolVSS-input4-references33-full-random-732/) | 22 | 29 | 15 | 5 | 5 | 14 | 2 | 0 |
| [toolVSS-input4-references33-full-random-733](../references31/runs/toolVSS-input4-references33-full-random-733/) | 20 | 28 | 16 | 7 | 2 | 15 | 5 | 0 |
| [toolVSS-input4-references33-full-contrast-731](../references31/runs/toolVSS-input4-references33-full-contrast-731/) | 17 | 29 | 16 | 6 | 4 | 14 | 2 | 0 |
| [toolVSS-input4-references33-full-contrast-732](../references31/runs/toolVSS-input4-references33-full-contrast-732/) | 22 | 31 | 17 | 7 | 3 | 14 | 1 | 0 |
| [toolVSS-input4-references33-full-contrast-733](../references31/runs/toolVSS-input4-references33-full-contrast-733/) | 20 | 27 | 15 | 6 | 3 | 15 | 2 | 0 |
| [wireVSS-input4-references32-follow-731](../references31/runs/wireVSS-input4-references32-follow-731/) | 13 | 12 | 5 | 0 | 5 | 19 | 0 | 0 |
| [wireVSS-input4-references32-follow-732](../references31/runs/wireVSS-input4-references32-follow-732/) | 13 | 12 | 5 | 1 | 3 | 20 | 0 | 0 |
| [wireVSS-input4-references32-follow-733](../references31/runs/wireVSS-input4-references32-follow-733/) | 12 | 10 | 5 | 0 | 5 | 19 | 0 | 0 |
| [wireVSS-input4-references33-follow-random-731](../references31/runs/wireVSS-input4-references33-follow-random-731/) | 14 | 23 | 9 | 1 | 7 | 16 | 0 | 1 |
| [wireVSS-input4-references33-follow-random-732](../references31/runs/wireVSS-input4-references33-follow-random-732/) | 13 | 22 | 8 | 3 | 2 | 19 | 0 | 0 |
| [wireVSS-input4-references33-follow-random-733](../references31/runs/wireVSS-input4-references33-follow-random-733/) | 12 | 21 | 7 | 2 | 3 | 19 | 0 | 1 |
| [wireVSS-input4-references33-follow-contrast-731](../references31/runs/wireVSS-input4-references33-follow-contrast-731/) | 14 | 26 | 10 | 2 | 6 | 16 | 0 | 1 |
| [wireVSS-input4-references33-follow-contrast-732](../references31/runs/wireVSS-input4-references33-follow-contrast-732/) | 13 | 23 | 7 | 3 | 1 | 20 | 0 | 0 |
| [wireVSS-input4-references33-follow-contrast-733](../references31/runs/wireVSS-input4-references33-follow-contrast-733/) | 12 | 24 | 8 | 3 | 2 | 19 | 0 | 1 |
| [wireVSS-input4-references32-full-731](../references31/runs/wireVSS-input4-references32-full-731/) | 23 | 16 | 11 | 1 | 9 | 14 | 2 | 0 |
| [wireVSS-input4-references32-full-732](../references31/runs/wireVSS-input4-references32-full-732/) | 23 | 13 | 10 | 1 | 8 | 15 | 2 | 0 |
| [wireVSS-input4-references32-full-733](../references31/runs/wireVSS-input4-references32-full-733/) | 24 | 17 | 11 | 2 | 7 | 15 | 0 | 0 |
| [wireVSS-input4-references33-full-random-731](../references31/runs/wireVSS-input4-references33-full-random-731/) | 28 | 32 | 24 | 8 | 8 | 8 | 1 | 1 |
| [wireVSS-input4-references33-full-random-732](../references31/runs/wireVSS-input4-references33-full-random-732/) | 28 | 29 | 21 | 8 | 5 | 11 | 3 | 0 |
| [wireVSS-input4-references33-full-random-733](../references31/runs/wireVSS-input4-references33-full-random-733/) | 29 | 29 | 22 | 8 | 6 | 10 | 2 | 0 |
| [wireVSS-input4-references33-full-contrast-731](../references31/runs/wireVSS-input4-references33-full-contrast-731/) | 28 | 33 | 24 | 8 | 8 | 8 | 5 | 1 |
| [wireVSS-input4-references33-full-contrast-732](../references31/runs/wireVSS-input4-references33-full-contrast-732/) | 28 | 30 | 20 | 7 | 6 | 11 | 3 | 0 |
| [wireVSS-input4-references33-full-contrast-733](../references31/runs/wireVSS-input4-references33-full-contrast-733/) | 29 | 30 | 22 | 8 | 6 | 10 | 1 | 0 |
