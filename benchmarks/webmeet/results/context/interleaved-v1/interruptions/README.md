# Training with interruptions during interviews

Same visible 108 first replies and 32 drawing requests as the [original test](../../interruptions). The independent count reader sees only the reply. It has no board or profile. The columns count separate outcomes on all 108 trials. One unreadable reply remains in the denominator.

| Model | Board right | Follow-up | Direction right | Opposite | Missing or neutral | Reply edited board | Words right |
|---|---:|---:|---:|---:|---:|---:|---:|
| [wireVSS-target-copied](../../interruptions/wireVSS-target-copied.jsonl) | 100 | 18 | 9 | 9 | 90 | 44 | 72 |
| [wireVSS-pending-copied](../../interruptions/wireVSS-pending-copied.jsonl) | 107 | 6 | 3 | 1 | 104 | 52 | 72 |
| [wireVSS-separate-copied](wireVSS-separate-copied.jsonl) | 105 | 60 | 33 | 24 | 51 | 19 | 72 |
| [wireVSS-interleaved-copied](wireVSS-interleaved-copied.jsonl) | 108 | 100 | 55 | 45 | 8 | 0 | 72 |
| [toolVSS-target-sum](../../interruptions/toolVSS-target-sum.jsonl) | 103 | 35 | 14 | 19 | 75 | 27 | 72 |
| [toolVSS-pending-sum](../../interruptions/toolVSS-pending-sum.jsonl) | 105 | 33 | 16 | 20 | 72 | 39 | 72 |
| [toolVSS-separate-sum](toolVSS-separate-sum.jsonl) | 105 | 80 | 33 | 37 | 38 | 10 | 72 |
| [toolVSS-interleaved-sum](toolVSS-interleaved-sum.jsonl) | 105 | 101 | 52 | 42 | 14 | 3 | 72 |

Board matching is measured before the answer. Each arm uses its own produced state. A drawing refusal can leave an easier empty board. [Detailed counts and hashes](report.json).
