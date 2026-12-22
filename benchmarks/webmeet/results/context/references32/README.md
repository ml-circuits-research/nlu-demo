# Teaching both turns of an inspection

[Protocol](../../../../../../wireVM-webmeet/tools/simulation/references32/) · [Training records](../../../../../../wireVM-webmeet/tests/lineage/simulation/references32/) · [Visible cases](../../../cases/context/references31/) · [Parents](../references31/parents.md) · [Counts and paired effects](report.json) · [First-turn diagnostic](first-turn.md) · [Pworker jobs](jobs.json)

The 227 verified training pairs contain 454 branches. There are 452 distinct initial requests, 209 distinct final messages across parents and 454 distinct trajectories. Exact overlap checks cover these cases and the 300 clutter requests. Repeated final messages on different histories or scenes remain in training. All new branches come from one writer family.

Both arms use world, user and assistant syntax in order, and the current request (input4). Both teach the follow-up on a verified prefix. Full uses the remaining teaching slot for the inspection. Follow spends it on the same follow-up again. Each step includes STOP. The parents, rehearsal rows, total decisions, update counts and seeds are matched.

## Full minus follow

Both branches must pass. Each triplet follows seeds 731, 732 and 733. The unchanged parent has a single result. Differences and descriptive 95% intervals in percentage points use 4,000 resamples of whole pairs and paired seeds. The interval describes this panel only.

| Policy | Panel | Parent | Follow | Full | Won / lost / tied by seed | Change, pp | Interval, pp |
|---|---|---:|---:|---:|---|---:|---:|
| toolVSS | Prepared /32 | 0 | 0, 0, 1 | 1, 0, 0 | 1/0/31 · 0/0/32 · 0/1/31 | +0.00 | -4.17 to 4.17 |
| toolVSS | Own /24 | 0 | 0, 0, 1 | 1, 0, 0 | 1/0/23 · 0/0/24 · 0/1/23 | +0.00 | -5.56 to 5.56 |
| wireVSS | Prepared /32 | 0 | 4, 3, 1 | 4, 3, 4 | 2/2/28 · 1/1/30 · 4/1/27 | +3.12 | -7.29 to 14.58 |
| wireVSS | Own /24 | 0 | 0, 1, 0 | 1, 1, 2 | 1/0/23 · 1/1/22 · 2/0/22 | +4.17 | -4.17 to 15.28 |

## First turn and final effect

Counts below use 48 own-history branches. Setup requires all earlier responses and state to match. Final ignores earlier mistakes. Complete requires both in the same branch.

| Policy | Arm | Setup | Final | Complete |
|---|---|---:|---:|---:|
| toolVSS | parent | 7 | 6 | 1 |
| toolVSS | follow | 7, 7, 6 | 7, 6, 5 | 1, 1, 2 |
| toolVSS | full | 6, 5, 3 | 12, 9, 12 | 3, 2, 2 |
| wireVSS | parent | 15 | 7 | 3 |
| wireVSS | follow | 13, 13, 12 | 12, 12, 10 | 5, 5, 5 |
| wireVSS | full | 23, 23, 24 | 16, 13, 17 | 11, 10, 11 |

## Limits

This visible panel informed the intervention. Its 32 prepared and 24 own-history pairs are diagnostics, with eight pairs per family from one author. The prepared setup is supplied and never earns credit. Earlier user and assistant both change in every new training pair, so the intervention does not isolate assistant comprehension. Only two-turn histories are added. There is no training on mistakes. Three seeds from a single parent repeat the adaptation. They do not triple the number of independent conversations.

## Prepared history

History requires a different object for the two branches. Both, one and neither count pairs. Same end scene includes refusals. Invariant and selection count pairs with both effects correct in the two control groups.

| Archive | Both / 32 | One / 32 | Neither / 32 | Branches / 64 | Same end scene / 32 | Invariant / 8 | Selection / 8 |
|---|---:|---:|---:|---:|---:|---:|---:|
| [toolVSS-input4-references32-follow-731](../references31/runs/toolVSS-input4-references32-follow-731/) | 0 | 8 | 24 | 8 | 24 | 3 | 5 |
| [toolVSS-input4-references32-follow-732](../references31/runs/toolVSS-input4-references32-follow-732/) | 0 | 7 | 25 | 7 | 20 | 3 | 5 |
| [toolVSS-input4-references32-follow-733](../references31/runs/toolVSS-input4-references32-follow-733/) | 1 | 8 | 23 | 10 | 20 | 3 | 5 |
| [toolVSS-input4-references32-full-731](../references31/runs/toolVSS-input4-references32-full-731/) | 1 | 10 | 21 | 12 | 19 | 4 | 5 |
| [toolVSS-input4-references32-full-732](../references31/runs/toolVSS-input4-references32-full-732/) | 0 | 10 | 22 | 10 | 18 | 3 | 6 |
| [toolVSS-input4-references32-full-733](../references31/runs/toolVSS-input4-references32-full-733/) | 0 | 10 | 22 | 10 | 21 | 4 | 6 |
| [wireVSS-input4-references32-follow-731](../references31/runs/wireVSS-input4-references32-follow-731/) | 4 | 13 | 15 | 21 | 16 | 3 | 5 |
| [wireVSS-input4-references32-follow-732](../references31/runs/wireVSS-input4-references32-follow-732/) | 3 | 15 | 14 | 21 | 15 | 4 | 5 |
| [wireVSS-input4-references32-follow-733](../references31/runs/wireVSS-input4-references32-follow-733/) | 1 | 16 | 15 | 18 | 19 | 5 | 5 |
| [wireVSS-input4-references32-full-731](../references31/runs/wireVSS-input4-references32-full-731/) | 4 | 13 | 15 | 21 | 18 | 3 | 6 |
| [wireVSS-input4-references32-full-732](../references31/runs/wireVSS-input4-references32-full-732/) | 3 | 11 | 18 | 17 | 22 | 3 | 5 |
| [wireVSS-input4-references32-full-733](../references31/runs/wireVSS-input4-references32-full-733/) | 4 | 16 | 12 | 24 | 18 | 3 | 5 |

### What changed between the two prepared histories?

Both branches must reach the correct final board. One pair means two separate conversations. Each family has eight pairs.

| Archive | Earlier user mention | Earlier assistant answer | Both speakers | Count interruption |
|---|---:|---:|---:|---:|
| [toolVSS-input4-references32-follow-731](../references31/runs/toolVSS-input4-references32-follow-731/) | 0 | 0 | 0 | 0 |
| [toolVSS-input4-references32-follow-732](../references31/runs/toolVSS-input4-references32-follow-732/) | 0 | 0 | 0 | 0 |
| [toolVSS-input4-references32-follow-733](../references31/runs/toolVSS-input4-references32-follow-733/) | 1 | 0 | 0 | 0 |
| [toolVSS-input4-references32-full-731](../references31/runs/toolVSS-input4-references32-full-731/) | 1 | 0 | 0 | 0 |
| [toolVSS-input4-references32-full-732](../references31/runs/toolVSS-input4-references32-full-732/) | 0 | 0 | 0 | 0 |
| [toolVSS-input4-references32-full-733](../references31/runs/toolVSS-input4-references32-full-733/) | 0 | 0 | 0 | 0 |
| [wireVSS-input4-references32-follow-731](../references31/runs/wireVSS-input4-references32-follow-731/) | 1 | 0 | 0 | 3 |
| [wireVSS-input4-references32-follow-732](../references31/runs/wireVSS-input4-references32-follow-732/) | 1 | 0 | 0 | 2 |
| [wireVSS-input4-references32-follow-733](../references31/runs/wireVSS-input4-references32-follow-733/) | 0 | 0 | 0 | 1 |
| [wireVSS-input4-references32-full-731](../references31/runs/wireVSS-input4-references32-full-731/) | 2 | 1 | 0 | 1 |
| [wireVSS-input4-references32-full-732](../references31/runs/wireVSS-input4-references32-full-732/) | 2 | 0 | 0 | 1 |
| [wireVSS-input4-references32-full-733](../references31/runs/wireVSS-input4-references32-full-733/) | 1 | 1 | 1 | 1 |

## Model conducts the conversation

The policy starts from the board and chooses all operations. Setup counts branches with the correct earlier responses and state. Final counts final effects including accidental recoveries. Passed requires the complete setup and final effect in the same branch. Answer-only pairs are excluded here as specified before fitting.

| Archive | Setup / 48 | Final / 48 | Passed / 48 | Both / 24 | One / 24 | Neither / 24 | Invariant / 8 | Selection / 8 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [toolVSS-input4-references32-follow-731](../references31/runs/toolVSS-input4-references32-follow-731/) | 7 | 7 | 1 | 0 | 1 | 23 | 0 | 0 |
| [toolVSS-input4-references32-follow-732](../references31/runs/toolVSS-input4-references32-follow-732/) | 7 | 6 | 1 | 0 | 1 | 23 | 0 | 0 |
| [toolVSS-input4-references32-follow-733](../references31/runs/toolVSS-input4-references32-follow-733/) | 6 | 5 | 2 | 1 | 0 | 23 | 0 | 0 |
| [toolVSS-input4-references32-full-731](../references31/runs/toolVSS-input4-references32-full-731/) | 6 | 12 | 3 | 1 | 1 | 22 | 2 | 0 |
| [toolVSS-input4-references32-full-732](../references31/runs/toolVSS-input4-references32-full-732/) | 5 | 9 | 2 | 0 | 2 | 22 | 0 | 0 |
| [toolVSS-input4-references32-full-733](../references31/runs/toolVSS-input4-references32-full-733/) | 3 | 12 | 2 | 0 | 2 | 22 | 1 | 0 |
| [wireVSS-input4-references32-follow-731](../references31/runs/wireVSS-input4-references32-follow-731/) | 13 | 12 | 5 | 0 | 5 | 19 | 0 | 0 |
| [wireVSS-input4-references32-follow-732](../references31/runs/wireVSS-input4-references32-follow-732/) | 13 | 12 | 5 | 1 | 3 | 20 | 0 | 0 |
| [wireVSS-input4-references32-follow-733](../references31/runs/wireVSS-input4-references32-follow-733/) | 12 | 10 | 5 | 0 | 5 | 19 | 0 | 0 |
| [wireVSS-input4-references32-full-731](../references31/runs/wireVSS-input4-references32-full-731/) | 23 | 16 | 11 | 1 | 9 | 14 | 2 | 0 |
| [wireVSS-input4-references32-full-732](../references31/runs/wireVSS-input4-references32-full-732/) | 23 | 13 | 10 | 1 | 8 | 15 | 2 | 0 |
| [wireVSS-input4-references32-full-733](../references31/runs/wireVSS-input4-references32-full-733/) | 24 | 17 | 11 | 2 | 7 | 15 | 0 | 0 |
