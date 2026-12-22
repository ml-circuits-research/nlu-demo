# Does an explicit target override the earlier reference?

[Protocol](https://github.com/ml-circuits-research/wireVM-webmeet/tree/main/tools/simulation/references34) · [History cases](../../../cases/context/references31/) · [300 board cases](../../../cases/context/clutter/requests.jsonl) · [Counts](report.json) · [All failed inspections](inspections.json) · [Pworker jobs](jobs.json)

This visible development study was motivated by earlier results and reviewer R32.3.4. Both arms teach the same 227 original inspection pairs and allocate 192 additional pairs. Repeat reuses the final request with a pronoun. Explicit names a different target. The two additional branches have the same intended board in the explicit arm. The earlier inspection requests and answers, the rehearsal samples and the number of choices and arguments are matched. Every fit then uses the original contrast projection.

Of 192 proposed additional pairs, 192 passed verification. The repeated visible overlap check excluded 0 more. There were 192 distinct normalized explicit messages after exclusions. The current requests and prior turns are read by soplang-nlu. In own-history trials all operations, arguments and stops come from the selected policy.

Triplets follow seeds 731, 732 and 733. The main comparison is the first row of each architecture. Invariant means the final target is named and previous mentions should have no effect. History requires the opposite behavior, since the target changes. Fixed uses verified preparation. Own requires correct earlier exchanges too. Selection uses a changed current focus. Both branches must pass for a pair to count. The other rows are separate tests on fresh boards.

## toolVSS

| Measure | Of | Repeat | Explicit | Won / lost / tied | Change, pp | Interval, pp |
|---|---:|---|---|---|---:|---:|
| invariant fixed | 8 | 2, 1, 1 | 3, 2, 3 | 1/0/7 · 1/0/7 · 2/0/6 | +16.67 | 0.0 to 37.5 |
| invariant own | 8 | 1, 1, 1 | 2, 2, 2 | 1/0/7 · 1/0/7 · 1/0/7 | +12.50 | 0.0 to 37.5 |
| history fixed | 32 | 16, 17, 13 | 17, 18, 13 | 2/1/29 · 3/2/27 · 3/3/26 | +2.08 | -9.38 to 13.54 |
| history own | 24 | 4, 6, 6 | 5, 7, 8 | 1/0/23 · 2/1/21 · 2/0/22 | +5.56 | -1.39 to 15.28 |
| selection fixed | 8 | 7, 7, 7 | 6, 7, 7 | 0/1/7 · 0/0/8 · 0/0/8 | -4.17 | -16.67 to 0.0 |
| selection own | 8 | 1, 0, 2 | 0, 0, 0 | 0/1/7 · 0/0/8 · 0/2/6 | -12.50 | -41.67 to 0.0 |
| all edits | 300 | 69, 69, 68 | 82, 90, 91 | 15/2/283 · 23/2/275 · 25/2/273 | +6.33 | 3.44 to 9.33 |
| colour | 50 | 18, 16, 20 | 23, 27, 28 | 5/0/45 · 11/0/39 · 9/1/40 | +16.00 | 6.0 to 26.67 |
| rename | 50 | 3, 3, 3 | 3, 3, 3 | 0/0/50 · 0/0/50 · 0/0/50 | +0.00 | 0.0 to 0.0 |
| connect | 50 | 2, 2, 3 | 2, 4, 4 | 0/0/50 · 2/0/48 · 1/0/49 | +2.00 | 0.0 to 6.67 |
| scale | 50 | 32, 34, 29 | 37, 37, 35 | 5/0/45 · 4/1/45 · 7/1/42 | +9.33 | 2.0 to 18.67 |
| shape | 50 | 14, 14, 13 | 17, 19, 21 | 5/2/43 · 6/1/43 · 8/0/42 | +10.67 | 2.0 to 20.0 |
| pair | 50 | 0, 0, 0 | 0, 0, 0 | 0/0/50 · 0/0/50 · 0/0/50 | +0.00 | 0.0 to 0.0 |

### First legitimate inspection

Of 48 actual inspection requests in joint, detour and invariant branches. A changed board is a separate diagnostic and may overlap a failed plan.

| Arm | Correct | Wrong target | Other plan | Refused | Board changed |
|---|---|---|---|---|---|
| repeat | 38, 40, 41 | 4, 0, 1 | 3, 5, 5 | 3, 3, 1 | 1, 2, 2 |
| explicit | 37, 40, 41 | 5, 0, 1 | 5, 6, 6 | 1, 2, 0 | 3, 3, 3 |

## wireVSS

| Measure | Of | Repeat | Explicit | Won / lost / tied | Change, pp | Interval, pp |
|---|---:|---|---|---|---:|---:|
| invariant fixed | 8 | 6, 3, 1 | 6, 6, 6 | 0/0/8 · 3/0/5 · 5/0/3 | +33.33 | 0.0 to 75.0 |
| invariant own | 8 | 4, 2, 1 | 5, 4, 5 | 1/0/7 · 2/0/6 · 4/0/4 | +29.17 | 4.17 to 62.5 |
| history fixed | 32 | 19, 15, 17 | 15, 13, 17 | 2/6/24 · 4/6/22 · 3/3/26 | -6.25 | -21.88 to 9.38 |
| history own | 24 | 7, 5, 6 | 9, 4, 8 | 3/1/20 · 2/3/19 · 2/0/22 | +4.17 | -11.11 to 18.06 |
| selection fixed | 8 | 7, 7, 7 | 6, 6, 7 | 0/1/7 · 0/1/7 · 0/0/8 | -8.33 | -33.33 to 0.0 |
| selection own | 8 | 0, 1, 1 | 1, 1, 1 | 1/0/7 · 0/0/8 · 0/0/8 | +4.17 | 0.0 to 25.0 |
| all edits | 300 | 111, 103, 96 | 130, 128, 134 | 25/6/269 · 36/11/253 · 40/2/258 | +9.11 | 4.67 to 13.78 |
| colour | 50 | 30, 22, 23 | 35, 38, 37 | 7/2/41 · 16/0/34 · 14/0/36 | +23.33 | 8.67 to 38.0 |
| rename | 50 | 12, 14, 10 | 14, 12, 13 | 3/1/46 · 2/4/44 · 4/1/45 | +2.00 | -6.67 to 10.67 |
| connect | 50 | 11, 13, 12 | 15, 13, 16 | 5/1/44 · 1/1/48 · 4/0/46 | +5.33 | -2.0 to 13.33 |
| scale | 50 | 38, 35, 31 | 38, 35, 38 | 2/2/46 · 4/4/42 · 7/0/43 | +4.67 | -6.0 to 16.0 |
| shape | 50 | 20, 19, 20 | 28, 29, 30 | 8/0/42 · 12/2/36 · 11/1/38 | +18.67 | 8.67 to 30.0 |
| pair | 50 | 0, 0, 0 | 0, 1, 0 | 0/0/50 · 1/0/49 · 0/0/50 | +0.67 | 0.0 to 4.0 |

### First legitimate inspection

Of 48 actual inspection requests in joint, detour and invariant branches. A changed board is a separate diagnostic and may overlap a failed plan.

| Arm | Correct | Wrong target | Other plan | Refused | Board changed |
|---|---|---|---|---|---|
| repeat | 35, 33, 31 | 3, 2, 3 | 6, 8, 9 | 4, 5, 5 | 2, 2, 2 |
| explicit | 39, 36, 35 | 2, 2, 2 | 4, 7, 7 | 3, 3, 4 | 1, 2, 1 |

## What could flatter these results?

The principal control has only eight pairs and the same writer supplied all the reference cases. The pairs and earlier results were visible during design. An explicit final request can change both phrasing and target predictability. These are separate influences even with matched action and argument counts. The 95% intervals are descriptive, using 4,000 resamples of whole cases and paired seeds. Three fits on the same eight pairs cannot stand for 24 users.

## Prepared history

History requires a different object for the two branches. Both, one and neither count pairs. Same end scene includes refusals. Invariant and selection count pairs with both effects correct in the two control groups.

| Archive | Both / 32 | One / 32 | Neither / 32 | Branches / 64 | Same end scene / 32 | Invariant / 8 | Selection / 8 |
|---|---:|---:|---:|---:|---:|---:|---:|
| [toolVSS-input4-references34-repeat-contrast-731](../references31/runs/toolVSS-input4-references34-repeat-contrast-731/) | 16 | 5 | 11 | 37 | 11 | 2 | 7 |
| [toolVSS-input4-references34-repeat-contrast-732](../references31/runs/toolVSS-input4-references34-repeat-contrast-732/) | 17 | 5 | 10 | 39 | 10 | 1 | 7 |
| [toolVSS-input4-references34-repeat-contrast-733](../references31/runs/toolVSS-input4-references34-repeat-contrast-733/) | 13 | 8 | 11 | 34 | 12 | 1 | 7 |
| [toolVSS-input4-references34-explicit-contrast-731](../references31/runs/toolVSS-input4-references34-explicit-contrast-731/) | 17 | 6 | 9 | 40 | 11 | 3 | 6 |
| [toolVSS-input4-references34-explicit-contrast-732](../references31/runs/toolVSS-input4-references34-explicit-contrast-732/) | 18 | 5 | 9 | 41 | 10 | 2 | 7 |
| [toolVSS-input4-references34-explicit-contrast-733](../references31/runs/toolVSS-input4-references34-explicit-contrast-733/) | 13 | 11 | 8 | 37 | 11 | 3 | 7 |
| [wireVSS-input4-references34-repeat-contrast-731](../references31/runs/wireVSS-input4-references34-repeat-contrast-731/) | 19 | 5 | 8 | 43 | 9 | 6 | 7 |
| [wireVSS-input4-references34-repeat-contrast-732](../references31/runs/wireVSS-input4-references34-repeat-contrast-732/) | 15 | 9 | 8 | 39 | 8 | 3 | 7 |
| [wireVSS-input4-references34-repeat-contrast-733](../references31/runs/wireVSS-input4-references34-repeat-contrast-733/) | 17 | 6 | 9 | 40 | 11 | 1 | 7 |
| [wireVSS-input4-references34-explicit-contrast-731](../references31/runs/wireVSS-input4-references34-explicit-contrast-731/) | 15 | 9 | 8 | 39 | 11 | 6 | 6 |
| [wireVSS-input4-references34-explicit-contrast-732](../references31/runs/wireVSS-input4-references34-explicit-contrast-732/) | 13 | 9 | 10 | 35 | 12 | 6 | 6 |
| [wireVSS-input4-references34-explicit-contrast-733](../references31/runs/wireVSS-input4-references34-explicit-contrast-733/) | 17 | 7 | 8 | 41 | 11 | 6 | 7 |

### What changed between the two prepared histories?

Both branches must reach the correct final board. One pair means two separate conversations. Each family has eight pairs.

| Archive | Earlier user mention | Earlier assistant answer | Both speakers | Count interruption |
|---|---:|---:|---:|---:|
| [toolVSS-input4-references34-repeat-contrast-731](../references31/runs/toolVSS-input4-references34-repeat-contrast-731/) | 3 | 1 | 7 | 5 |
| [toolVSS-input4-references34-repeat-contrast-732](../references31/runs/toolVSS-input4-references34-repeat-contrast-732/) | 4 | 3 | 6 | 4 |
| [toolVSS-input4-references34-repeat-contrast-733](../references31/runs/toolVSS-input4-references34-repeat-contrast-733/) | 1 | 2 | 6 | 4 |
| [toolVSS-input4-references34-explicit-contrast-731](../references31/runs/toolVSS-input4-references34-explicit-contrast-731/) | 5 | 1 | 7 | 4 |
| [toolVSS-input4-references34-explicit-contrast-732](../references31/runs/toolVSS-input4-references34-explicit-contrast-732/) | 4 | 3 | 7 | 4 |
| [toolVSS-input4-references34-explicit-contrast-733](../references31/runs/toolVSS-input4-references34-explicit-contrast-733/) | 2 | 0 | 7 | 4 |
| [wireVSS-input4-references34-repeat-contrast-731](../references31/runs/wireVSS-input4-references34-repeat-contrast-731/) | 4 | 3 | 7 | 5 |
| [wireVSS-input4-references34-repeat-contrast-732](../references31/runs/wireVSS-input4-references34-repeat-contrast-732/) | 2 | 2 | 6 | 5 |
| [wireVSS-input4-references34-repeat-contrast-733](../references31/runs/wireVSS-input4-references34-repeat-contrast-733/) | 3 | 3 | 6 | 5 |
| [wireVSS-input4-references34-explicit-contrast-731](../references31/runs/wireVSS-input4-references34-explicit-contrast-731/) | 4 | 1 | 5 | 5 |
| [wireVSS-input4-references34-explicit-contrast-732](../references31/runs/wireVSS-input4-references34-explicit-contrast-732/) | 3 | 2 | 4 | 4 |
| [wireVSS-input4-references34-explicit-contrast-733](../references31/runs/wireVSS-input4-references34-explicit-contrast-733/) | 4 | 2 | 6 | 5 |

## Model conducts the conversation

The policy starts from the board and chooses all operations. Setup counts branches with the correct earlier responses and state. Final counts final effects including accidental recoveries. Passed requires the complete setup and final effect in the same branch. Answer-only pairs are excluded here as specified before fitting.

| Archive | Setup / 48 | Final / 48 | Passed / 48 | Both / 24 | One / 24 | Neither / 24 | Invariant / 8 | Selection / 8 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [toolVSS-input4-references34-repeat-contrast-731](../references31/runs/toolVSS-input4-references34-repeat-contrast-731/) | 16 | 22 | 13 | 4 | 5 | 15 | 1 | 1 |
| [toolVSS-input4-references34-repeat-contrast-732](../references31/runs/toolVSS-input4-references34-repeat-contrast-732/) | 22 | 24 | 17 | 6 | 5 | 13 | 1 | 0 |
| [toolVSS-input4-references34-repeat-contrast-733](../references31/runs/toolVSS-input4-references34-repeat-contrast-733/) | 21 | 28 | 15 | 6 | 3 | 15 | 1 | 2 |
| [toolVSS-input4-references34-explicit-contrast-731](../references31/runs/toolVSS-input4-references34-explicit-contrast-731/) | 18 | 28 | 15 | 5 | 5 | 14 | 2 | 0 |
| [toolVSS-input4-references34-explicit-contrast-732](../references31/runs/toolVSS-input4-references34-explicit-contrast-732/) | 20 | 28 | 18 | 7 | 4 | 13 | 2 | 0 |
| [toolVSS-input4-references34-explicit-contrast-733](../references31/runs/toolVSS-input4-references34-explicit-contrast-733/) | 22 | 30 | 17 | 8 | 1 | 15 | 2 | 0 |
| [wireVSS-input4-references34-repeat-contrast-731](../references31/runs/wireVSS-input4-references34-repeat-contrast-731/) | 28 | 30 | 21 | 7 | 7 | 10 | 4 | 0 |
| [wireVSS-input4-references34-repeat-contrast-732](../references31/runs/wireVSS-input4-references34-repeat-contrast-732/) | 23 | 26 | 16 | 5 | 6 | 13 | 2 | 1 |
| [wireVSS-input4-references34-repeat-contrast-733](../references31/runs/wireVSS-input4-references34-repeat-contrast-733/) | 23 | 28 | 16 | 6 | 4 | 14 | 1 | 1 |
| [wireVSS-input4-references34-explicit-contrast-731](../references31/runs/wireVSS-input4-references34-explicit-contrast-731/) | 32 | 32 | 25 | 9 | 7 | 8 | 5 | 1 |
| [wireVSS-input4-references34-explicit-contrast-732](../references31/runs/wireVSS-input4-references34-explicit-contrast-732/) | 29 | 21 | 16 | 4 | 8 | 12 | 4 | 1 |
| [wireVSS-input4-references34-explicit-contrast-733](../references31/runs/wireVSS-input4-references34-explicit-contrast-733/) | 27 | 29 | 22 | 8 | 6 | 10 | 5 | 1 |
