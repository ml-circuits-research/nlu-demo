# WebMeet · 9eb906e405b8fe77

The table separates correct turns, passing last turns and complete discussions. A single failed turn fails the discussion. The last two columns count discussions passed by just one model.

| Suite | toolVSS turns | Last | Complete | wireVSS turns | Last | Complete | Tool only | Wire only |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [diagram](../../../cases/conversations/diagram.jsonl) | 40/40 (100.0%) | 8/8 (100.0%) | 8/8 (100.0%) | 40/40 (100.0%) | 8/8 (100.0%) | 8/8 (100.0%) | 0 | 0 |
| [transfer](../../../cases/conversations/transfer.jsonl) | 32/32 (100.0%) | 8/8 (100.0%) | 8/8 (100.0%) | 32/32 (100.0%) | 8/8 (100.0%) | 8/8 (100.0%) | 0 | 0 |
| [mixed](../../../cases/conversations/mixed.jsonl) | 22/22 (100.0%) | 4/4 (100.0%) | 4/4 (100.0%) | 22/22 (100.0%) | 4/4 (100.0%) | 4/4 (100.0%) | 0 | 0 |

## Whole sessions

| Mode | Sessions | Turns | Single-turn sessions | Complete multi-turn sessions |
|---|---:|---:|---:|---:|
| toolVSS | 20 | 94 | 0 | 20/20 (100.0%) |
| wireVSS | 20 | 94 | 0 | 20/20 (100.0%) |

## Profile evidence

Each labelled axis must appear on the correct turn with the expected direction. Additional observations do not count as hits. They can include false positives. Review counts only include reached milestones.

| Suite | Mode | Recovered | Extra | Reviews | Branch matches |
|---|---|---:|---:|---:|---:|
| mixed | toolVSS | 10/10 (100.0%) | 5 | 0/0 | 0 |
| mixed | wireVSS | 10/10 (100.0%) | 5 | 0/0 | 0 |

Read complete profile and diagram discussions and every failed session in the [toolVSS review](toolVSS/review.md) or [wireVSS review](wireVSS/review.md). The two folders also contain raw JSONL replies and tool calls.
