# WebMeet · 56532ffc285a545f

The table separates correct turns, passing last turns and complete discussions. A single failed turn fails the discussion. The last two columns count discussions passed by just one model.

| Suite | toolVSS turns | Last | Complete | wireVSS turns | Last | Complete | Tool only | Wire only |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [discovery](../../../cases/conversations/discovery.jsonl) | 65/65 (100.0%) | 12/12 (100.0%) | 12/12 (100.0%) | 65/65 (100.0%) | 12/12 (100.0%) | 12/12 (100.0%) | 0 | 0 |
| [challenge](../../../cases/conversations/challenge.jsonl) | 14/40 (35.0%) | 4/8 (50.0%) | 0/8 (0.0%) | 14/40 (35.0%) | 4/8 (50.0%) | 0/8 (0.0%) | 0 | 0 |
| [adaptive](../../../cases/conversations/adaptive.jsonl) | 31/36 (86.1%) | 6/6 (100.0%) | 3/6 (50.0%) | 31/36 (86.1%) | 6/6 (100.0%) | 3/6 (50.0%) | 0 | 0 |
| [mixed](../../../cases/conversations/mixed.jsonl) | 22/22 (100.0%) | 4/4 (100.0%) | 4/4 (100.0%) | 22/22 (100.0%) | 4/4 (100.0%) | 4/4 (100.0%) | 0 | 0 |
| [diagram](../../../cases/conversations/diagram.jsonl) | 40/40 (100.0%) | 8/8 (100.0%) | 8/8 (100.0%) | 40/40 (100.0%) | 8/8 (100.0%) | 8/8 (100.0%) | 0 | 0 |
| [knowledge](../../../cases/conversations/knowledge.jsonl) | 258/339 (76.1%) | 174/246 (70.7%) | 165/246 (67.1%) | 263/339 (77.6%) | 187/246 (76.0%) | 177/246 (72.0%) | 54 | 66 |
| [paired](../../../cases/conversations/paired.jsonl) | 90/93 (96.8%) | 31/31 (100.0%) | 28/31 (90.3%) | 82/93 (88.2%) | 26/31 (83.9%) | 21/31 (67.7%) | 8 | 1 |
| [implicit](../../../cases/conversations/implicit.jsonl) | 108/180 (60.0%) | 36/60 (60.0%) | 4/60 (6.7%) | 114/180 (63.3%) | 12/60 (20.0%) | 10/60 (16.7%) | 2 | 8 |
| [identity](../../../cases/conversations/identity.jsonl) | 703/780 (90.1%) | 56/60 (93.3%) | 42/60 (70.0%) | 675/780 (86.5%) | 54/60 (90.0%) | 35/60 (58.3%) | 15 | 8 |

## Whole sessions

| Mode | Sessions | Turns | Single-turn sessions | Complete multi-turn sessions |
|---|---:|---:|---:|---:|
| toolVSS | 435 | 1595 | 215 | 123/220 (55.9%) |
| wireVSS | 435 | 1595 | 215 | 109/220 (49.5%) |

## Profile evidence

Each labelled axis must appear on the correct turn with the expected direction. Additional observations do not count as hits. They can include false positives. Review counts only include reached milestones.

| Suite | Mode | Recovered | Extra | Reviews | Branch matches |
|---|---|---:|---:|---:|---:|
| discovery | toolVSS | 59/59 (100.0%) | 14 | 11/11 (100.0%) | 0 |
| challenge | toolVSS | 14/40 (35.0%) | 42 | 3/3 (100.0%) | 0 |
| adaptive | toolVSS | 31/36 (86.1%) | 14 | 5/5 (100.0%) | 7 |
| mixed | toolVSS | 10/10 (100.0%) | 9 | 0/0 | 0 |
| discovery | wireVSS | 59/59 (100.0%) | 14 | 11/11 (100.0%) | 0 |
| challenge | wireVSS | 14/40 (35.0%) | 42 | 3/3 (100.0%) | 0 |
| adaptive | wireVSS | 31/36 (86.1%) | 14 | 5/5 (100.0%) | 7 |
| mixed | wireVSS | 10/10 (100.0%) | 9 | 0/0 | 0 |

Read complete profile and diagram discussions and every failed session in the [toolVSS review](toolVSS/review.md) or [wireVSS review](wireVSS/review.md). The two folders also contain raw JSONL replies and tool calls.
