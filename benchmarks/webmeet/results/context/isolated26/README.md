# What happens to the same reply after other questions?

[Protocol](../../../scripts/context/isolated26.md) · [Paired counts and hashes](report.json) · [Jobs](jobs.json). Visible development. Both inputs include the actual current bank question, identical rVSS syntax and the same options for the next question. Fresh starts over for each answer. Carried uses the recorded state, including past mistakes and blocked turns. Each policy must choose and execute the entire program. The first 108 calls and statuses per policy are checked for identity. Right counts use all 497 confirmed answers, with more than 20 decisions treated as a miss. Both signed restricts the comparison to the cases where both runs actually produced a direction. A change could arise from any earlier state or a different turn address.

| Policy | Turn | Confirmed | Fresh right | Carried right | Both right | Fresh only | Carried only | Blocked | Both signed | Fresh right there | Carried right there |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| [toolVSS-gain100-sum](toolVSS-gain100-sum.jsonl) [carried](../../context/gain-100/visitors/toolVSS-gain100-sum.jsonl) | all | 497 | 323 | 312 | 287 | 36 | 25 | 6 | 462 | 314 | 307 |
| [toolVSS-gain100-sum](toolVSS-gain100-sum.jsonl) [carried](../../context/gain-100/visitors/toolVSS-gain100-sum.jsonl) | 1 | 97 | 65 | 65 | 65 | 0 | 0 | 0 | 94 | 65 | 65 |
| [toolVSS-gain100-sum](toolVSS-gain100-sum.jsonl) [carried](../../context/gain-100/visitors/toolVSS-gain100-sum.jsonl) | 2 | 99 | 57 | 54 | 50 | 7 | 4 | 1 | 93 | 55 | 53 |
| [toolVSS-gain100-sum](toolVSS-gain100-sum.jsonl) [carried](../../context/gain-100/visitors/toolVSS-gain100-sum.jsonl) | 3 | 102 | 73 | 73 | 64 | 9 | 9 | 1 | 95 | 72 | 70 |
| [toolVSS-gain100-sum](toolVSS-gain100-sum.jsonl) [carried](../../context/gain-100/visitors/toolVSS-gain100-sum.jsonl) | 4 | 98 | 70 | 65 | 61 | 9 | 4 | 2 | 90 | 67 | 65 |
| [toolVSS-gain100-sum](toolVSS-gain100-sum.jsonl) [carried](../../context/gain-100/visitors/toolVSS-gain100-sum.jsonl) | 5 | 101 | 58 | 55 | 47 | 11 | 8 | 2 | 90 | 55 | 54 |
| [toolVSS-refit100-sum](toolVSS-refit100-sum.jsonl) [carried](../../context/refit-100/visitors/toolVSS-refit100-sum.jsonl) | all | 497 | 306 | 278 | 263 | 43 | 15 | 15 | 412 | 275 | 270 |
| [toolVSS-refit100-sum](toolVSS-refit100-sum.jsonl) [carried](../../context/refit-100/visitors/toolVSS-refit100-sum.jsonl) | 1 | 97 | 55 | 55 | 55 | 0 | 0 | 0 | 89 | 55 | 55 |
| [toolVSS-refit100-sum](toolVSS-refit100-sum.jsonl) [carried](../../context/refit-100/visitors/toolVSS-refit100-sum.jsonl) | 2 | 99 | 55 | 52 | 49 | 6 | 3 | 1 | 88 | 52 | 51 |
| [toolVSS-refit100-sum](toolVSS-refit100-sum.jsonl) [carried](../../context/refit-100/visitors/toolVSS-refit100-sum.jsonl) | 3 | 102 | 73 | 71 | 65 | 8 | 6 | 1 | 85 | 68 | 67 |
| [toolVSS-refit100-sum](toolVSS-refit100-sum.jsonl) [carried](../../context/refit-100/visitors/toolVSS-refit100-sum.jsonl) | 4 | 98 | 68 | 56 | 55 | 13 | 1 | 4 | 76 | 57 | 55 |
| [toolVSS-refit100-sum](toolVSS-refit100-sum.jsonl) [carried](../../context/refit-100/visitors/toolVSS-refit100-sum.jsonl) | 5 | 101 | 55 | 44 | 39 | 16 | 5 | 9 | 74 | 43 | 42 |
| [wireVSS-gain100-copied](wireVSS-gain100-copied.jsonl) [carried](../../context/gain-100/visitors/wireVSS-gain100-copied.jsonl) | all | 497 | 265 | 237 | 178 | 87 | 59 | 73 | 327 | 209 | 213 |
| [wireVSS-gain100-copied](wireVSS-gain100-copied.jsonl) [carried](../../context/gain-100/visitors/wireVSS-gain100-copied.jsonl) | 1 | 97 | 48 | 48 | 48 | 0 | 0 | 0 | 77 | 48 | 48 |
| [wireVSS-gain100-copied](wireVSS-gain100-copied.jsonl) [carried](../../context/gain-100/visitors/wireVSS-gain100-copied.jsonl) | 2 | 99 | 52 | 56 | 38 | 14 | 18 | 8 | 76 | 48 | 51 |
| [wireVSS-gain100-copied](wireVSS-gain100-copied.jsonl) [carried](../../context/gain-100/visitors/wireVSS-gain100-copied.jsonl) | 3 | 102 | 58 | 53 | 38 | 20 | 15 | 15 | 65 | 43 | 45 |
| [wireVSS-gain100-copied](wireVSS-gain100-copied.jsonl) [carried](../../context/gain-100/visitors/wireVSS-gain100-copied.jsonl) | 4 | 98 | 56 | 43 | 30 | 26 | 13 | 22 | 57 | 37 | 39 |
| [wireVSS-gain100-copied](wireVSS-gain100-copied.jsonl) [carried](../../context/gain-100/visitors/wireVSS-gain100-copied.jsonl) | 5 | 101 | 51 | 37 | 24 | 27 | 13 | 28 | 52 | 33 | 30 |
| [wireVSS-refit100-copied](wireVSS-refit100-copied.jsonl) [carried](../../context/refit-100/visitors/wireVSS-refit100-copied.jsonl) | all | 497 | 266 | 249 | 204 | 62 | 45 | 63 | 321 | 221 | 219 |
| [wireVSS-refit100-copied](wireVSS-refit100-copied.jsonl) [carried](../../context/refit-100/visitors/wireVSS-refit100-copied.jsonl) | 1 | 97 | 47 | 47 | 47 | 0 | 0 | 0 | 75 | 47 | 47 |
| [wireVSS-refit100-copied](wireVSS-refit100-copied.jsonl) [carried](../../context/refit-100/visitors/wireVSS-refit100-copied.jsonl) | 2 | 99 | 50 | 57 | 41 | 9 | 16 | 8 | 69 | 45 | 48 |
| [wireVSS-refit100-copied](wireVSS-refit100-copied.jsonl) [carried](../../context/refit-100/visitors/wireVSS-refit100-copied.jsonl) | 3 | 102 | 65 | 59 | 49 | 16 | 10 | 14 | 67 | 55 | 52 |
| [wireVSS-refit100-copied](wireVSS-refit100-copied.jsonl) [carried](../../context/refit-100/visitors/wireVSS-refit100-copied.jsonl) | 4 | 98 | 59 | 45 | 36 | 23 | 9 | 19 | 55 | 43 | 39 |
| [wireVSS-refit100-copied](wireVSS-refit100-copied.jsonl) [carried](../../context/refit-100/visitors/wireVSS-refit100-copied.jsonl) | 5 | 101 | 45 | 41 | 31 | 14 | 10 | 22 | 55 | 31 | 33 |
