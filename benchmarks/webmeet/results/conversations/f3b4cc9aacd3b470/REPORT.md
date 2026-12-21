# WebMeet · f3b4cc9aacd3b470

The table separates correct turns, passing last turns and complete discussions. A single failed turn fails the discussion. The last two columns count discussions passed by just one model.

| Suite | toolVSS turns | Last | Complete | wireVSS turns | Last | Complete | Tool only | Wire only |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [discovery](../../../cases/conversations/discovery.jsonl) | 65/65 (100.0%) | 12/12 (100.0%) | 12/12 (100.0%) | 65/65 (100.0%) | 12/12 (100.0%) | 12/12 (100.0%) | 0 | 0 |
| [challenge](../../../cases/conversations/challenge.jsonl) | 21/40 (52.5%) | 6/8 (75.0%) | 0/8 (0.0%) | 21/40 (52.5%) | 6/8 (75.0%) | 0/8 (0.0%) | 0 | 0 |
| [reserve](../../../cases/conversations/reserve.jsonl) | 17/40 (42.5%) | 1/8 (12.5%) | 0/8 (0.0%) | 17/40 (42.5%) | 1/8 (12.5%) | 0/8 (0.0%) | 0 | 0 |
| [unseen](../../../cases/conversations/unseen.jsonl) | 31/40 (77.5%) | 5/8 (62.5%) | 2/8 (25.0%) | 31/40 (77.5%) | 5/8 (62.5%) | 2/8 (25.0%) | 0 | 0 |
| [adaptive](../../../cases/conversations/adaptive.jsonl) | 36/36 (100.0%) | 6/6 (100.0%) | 6/6 (100.0%) | 36/36 (100.0%) | 6/6 (100.0%) | 6/6 (100.0%) | 0 | 0 |
| [mixed](../../../cases/conversations/mixed.jsonl) | 22/22 (100.0%) | 4/4 (100.0%) | 4/4 (100.0%) | 22/22 (100.0%) | 4/4 (100.0%) | 4/4 (100.0%) | 0 | 0 |
| [diagram](../../../cases/conversations/diagram.jsonl) | 40/40 (100.0%) | 8/8 (100.0%) | 8/8 (100.0%) | 40/40 (100.0%) | 8/8 (100.0%) | 8/8 (100.0%) | 0 | 0 |
| [transfer](../../../cases/conversations/transfer.jsonl) | 32/32 (100.0%) | 8/8 (100.0%) | 8/8 (100.0%) | 32/32 (100.0%) | 8/8 (100.0%) | 8/8 (100.0%) | 0 | 0 |
| [knowledge](../../../cases/conversations/knowledge.jsonl) | 264/339 (77.9%) | 177/246 (72.0%) | 171/246 (69.5%) | 269/339 (79.4%) | 190/246 (77.2%) | 181/246 (73.6%) | 56 | 66 |
| [paired](../../../cases/conversations/paired.jsonl) | 90/93 (96.8%) | 31/31 (100.0%) | 28/31 (90.3%) | 82/93 (88.2%) | 26/31 (83.9%) | 21/31 (67.7%) | 8 | 1 |
| [implicit](../../../cases/conversations/implicit.jsonl) | 108/180 (60.0%) | 36/60 (60.0%) | 4/60 (6.7%) | 114/180 (63.3%) | 12/60 (20.0%) | 10/60 (16.7%) | 2 | 8 |
| [identity](../../../cases/conversations/identity.jsonl) | 703/780 (90.1%) | 56/60 (93.3%) | 42/60 (70.0%) | 675/780 (86.5%) | 54/60 (90.0%) | 35/60 (58.3%) | 15 | 8 |

## Whole sessions

| Mode | Sessions | Turns | Single-turn sessions | Complete multi-turn sessions |
|---|---:|---:|---:|---:|
| toolVSS | 459 | 1707 | 215 | 139/244 (57.0%) |
| wireVSS | 459 | 1707 | 215 | 123/244 (50.4%) |

## Profile evidence

Each labelled axis must appear on the correct turn with the expected direction. Additional observations do not count as hits. They can include false positives. Review counts only include reached milestones.

| Suite | Mode | Recovered | Extra | Reviews | Branch matches |
|---|---|---:|---:|---:|---:|
| discovery | toolVSS | 59/59 (100.0%) | 14 | 11/11 (100.0%) | 0 |
| challenge | toolVSS | 21/40 (52.5%) | 41 | 3/3 (100.0%) | 0 |
| reserve | toolVSS | 27/55 (49.1%) | 26 | 3/3 (100.0%) | 0 |
| unseen | toolVSS | 31/40 (77.5%) | 22 | 3/3 (100.0%) | 0 |
| adaptive | toolVSS | 36/36 (100.0%) | 4 | 6/6 (100.0%) | 7 |
| mixed | toolVSS | 10/10 (100.0%) | 5 | 0/0 | 0 |
| discovery | wireVSS | 59/59 (100.0%) | 14 | 11/11 (100.0%) | 0 |
| challenge | wireVSS | 21/40 (52.5%) | 41 | 3/3 (100.0%) | 0 |
| reserve | wireVSS | 27/55 (49.1%) | 26 | 3/3 (100.0%) | 0 |
| unseen | wireVSS | 31/40 (77.5%) | 22 | 3/3 (100.0%) | 0 |
| adaptive | wireVSS | 36/36 (100.0%) | 4 | 6/6 (100.0%) | 7 |
| mixed | wireVSS | 10/10 (100.0%) | 5 | 0/0 | 0 |

Read complete profile and diagram discussions and every failed session in the [toolVSS review](toolVSS/review.md) or [wireVSS review](wireVSS/review.md). The two folders also contain raw JSONL replies and tool calls.
