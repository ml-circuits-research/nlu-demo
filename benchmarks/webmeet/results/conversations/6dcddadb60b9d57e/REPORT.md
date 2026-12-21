# WebMeet · 6dcddadb60b9d57e

The table separates correct turns, passing last turns and complete discussions. A single failed turn fails the discussion. The last two columns count discussions passed by just one model.

| Suite | toolVSS turns | Last | Complete | wireVSS turns | Last | Complete | Tool only | Wire only |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [discovery](../../../cases/conversations/discovery.jsonl) | 4/65 (6.2%) | 1/12 (8.3%) | 0/12 (0.0%) | 5/65 (7.7%) | 1/12 (8.3%) | 0/12 (0.0%) | 0 | 0 |
| [challenge](../../../cases/conversations/challenge.jsonl) | 0/40 (0.0%) | 0/8 (0.0%) | 0/8 (0.0%) | 0/40 (0.0%) | 0/8 (0.0%) | 0/8 (0.0%) | 0 | 0 |
| [mixed](../../../cases/conversations/mixed.jsonl) | 6/22 (27.3%) | 1/4 (25.0%) | 0/4 (0.0%) | 8/22 (36.4%) | 1/4 (25.0%) | 0/4 (0.0%) | 0 | 0 |
| [diagram](../../../cases/conversations/diagram.jsonl) | 0/40 (0.0%) | 0/8 (0.0%) | 0/8 (0.0%) | 0/40 (0.0%) | 0/8 (0.0%) | 0/8 (0.0%) | 0 | 0 |
| [knowledge](../../../cases/conversations/knowledge.jsonl) | 264/339 (77.9%) | 177/246 (72.0%) | 171/246 (69.5%) | 269/339 (79.4%) | 190/246 (77.2%) | 181/246 (73.6%) | 56 | 66 |
| [paired](../../../cases/conversations/paired.jsonl) | 90/93 (96.8%) | 31/31 (100.0%) | 28/31 (90.3%) | 82/93 (88.2%) | 26/31 (83.9%) | 21/31 (67.7%) | 8 | 1 |
| [implicit](../../../cases/conversations/implicit.jsonl) | 108/180 (60.0%) | 36/60 (60.0%) | 4/60 (6.7%) | 114/180 (63.3%) | 12/60 (20.0%) | 10/60 (16.7%) | 2 | 8 |
| [identity](../../../cases/conversations/identity.jsonl) | 703/780 (90.1%) | 56/60 (93.3%) | 42/60 (70.0%) | 676/780 (86.7%) | 54/60 (90.0%) | 35/60 (58.3%) | 15 | 8 |

## Whole sessions

| Mode | Sessions | Turns | Single-turn sessions | Complete multi-turn sessions |
|---|---:|---:|---:|---:|
| toolVSS | 429 | 1559 | 215 | 99/214 (46.3%) |
| wireVSS | 429 | 1559 | 215 | 83/214 (38.8%) |

## Profile evidence

Each labelled axis must appear on the correct turn with the expected direction. Additional observations do not count as hits. They can include false positives. Review counts only include reached milestones.

| Suite | Mode | Recovered | Extra | Reviews | Branch matches |
|---|---|---:|---:|---:|---:|
| discovery | toolVSS | 0/59 (0.0%) | 0 | 0/0 | 0 |
| challenge | toolVSS | 0/40 (0.0%) | 0 | 0/0 | 0 |
| mixed | toolVSS | 0/10 (0.0%) | 0 | 0/0 | 0 |
| discovery | wireVSS | 0/59 (0.0%) | 0 | 0/0 | 0 |
| challenge | wireVSS | 0/40 (0.0%) | 0 | 0/0 | 0 |
| mixed | wireVSS | 0/10 (0.0%) | 0 | 0/0 | 0 |

Read complete profile and diagram discussions and every failed session in the [toolVSS review](toolVSS/review.md) or [wireVSS review](wireVSS/review.md). The two folders also contain raw JSONL replies and tool calls.
