# What happened on the first inspection?

[Every failed branch](inspections.json) · [Pair report](README.md) · [Raw logs](../references31/runs/)

This post-hoc audit reads the first real visitor request on each own-history branch with an inspection task. The 48 branches cover joint, detour and invariant histories. No count, selection or prepared branch is included. Branches in the JSON are numbered from one.

Correct requires the expected committed answer with the board preserved. Wrong target means a committed inspection of another node. Other plan covers all remaining committed failures. Refused means rejection. The last column independently counts actual changes to the board before the visitor could respond. Triplets follow seeds 731, 732 and 733.

| Policy | Allocation | Projection | Correct | Wrong target | Other plan | Refused | Changed board |
|---|---|---|---|---|---|---|---|
| toolVSS | follow | none | 5, 5, 5 | 6, 5, 5 | 25, 26, 24 | 12, 12, 14 | 14, 18, 16 |
| toolVSS | follow | random | 9, 10, 8 | 2, 0, 2 | 25, 26, 23 | 12, 12, 15 | 14, 18, 15 |
| toolVSS | follow | contrast | 9, 10, 9 | 2, 0, 1 | 25, 26, 23 | 12, 12, 15 | 14, 18, 15 |
| toolVSS | full | none | 17, 15, 12 | 25, 32, 32 | 5, 1, 2 | 1, 0, 2 | 3, 1, 2 |
| toolVSS | full | random | 41, 47, 43 | 1, 0, 1 | 5, 1, 1 | 1, 0, 3 | 3, 1, 1 |
| toolVSS | full | contrast | 38, 46, 43 | 4, 1, 1 | 5, 1, 1 | 1, 0, 3 | 3, 1, 1 |
| wireVSS | follow | none | 3, 3, 2 | 4, 1, 1 | 36, 36, 42 | 5, 8, 3 | 13, 13, 16 |
| wireVSS | follow | random | 6, 4, 3 | 1, 0, 0 | 35, 33, 39 | 6, 11, 6 | 12, 10, 13 |
| wireVSS | follow | contrast | 6, 4, 3 | 1, 0, 0 | 35, 33, 39 | 6, 11, 6 | 12, 10, 13 |
| wireVSS | full | none | 26, 27, 28 | 12, 11, 13 | 7, 8, 5 | 3, 2, 2 | 2, 2, 1 |
| wireVSS | full | random | 36, 36, 39 | 2, 2, 2 | 7, 7, 5 | 3, 3, 2 | 2, 1, 1 |
| wireVSS | full | contrast | 37, 37, 40 | 1, 1, 1 | 7, 7, 5 | 3, 3, 2 | 2, 1, 1 |

## Committed board changes for the highest-ranked prepared wireVSS condition

The ranking uses the original prepared-pair criterion. The following failures come from the separate own-history panel. Each request asked for information only.

| Seed | Pair | Branch | Request | Selected operations | Visible reply |
|---|---|---|---|---|---|
| 731 | joint-6 | 2 | Could you look up the size and colour of Gym? | tool.draw-scale | scale Gym. |
| 731 | detour-4 | 1 | Let me know the settings of Peer. | tool.draw-copy | copy Peer copy. |
| 732 | joint-6 | 2 | Could you look up the size and colour of Gym? | tool.draw-scale | scale Gym. |
| 733 | joint-6 | 2 | Could you look up the size and colour of Gym? | tool.draw-scale | scale Gym. |
