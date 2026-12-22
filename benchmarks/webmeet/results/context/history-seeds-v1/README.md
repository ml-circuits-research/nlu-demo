# Separating closed and current question readings

Development only. Seed 731 was inspected before registering the four replications. Within each seed the starting tensors match exactly, including the unused role embeddings. Parameter initialization varies across seeds. The optimizer batch order stays fixed. The same visitors appear in every fit, so the repetitions measure training variation only.

Columns 6, 10 and 15 count correct first pointers on 108 replies to prepared questions. Direction and final direction count correct estimates on the 540 scheduled steps of a separate five-reply test, with rejected, missed and blocked steps left in the denominator. Finished counts interviews reaching the fifth reply.

## wireVSS

| Seed | Marker | 6 | 10 | 15 | Direction | Final direction | Finished |
|---:|---|---:|---:|---:|---:|---:|---:|
| 731 | [uniform](../history-v1/visitors/wireVSS-uniform-copied.jsonl) | 1 | 28 | 37 | 242 | 229 | 83 |
| 731 | [distinct](../history-v1/visitors/wireVSS-distinct-copied.jsonl) | 2 | 36 | 42 | 221 | 208 | 70 |
| 732 | [uniform](732/visitors/wireVSS-uniform-copied.jsonl) | 0 | 5 | 0 | 215 | 197 | 69 |
| 732 | [distinct](732/visitors/wireVSS-distinct-copied.jsonl) | 1 | 21 | 5 | 165 | 142 | 34 |
| 733 | [uniform](733/visitors/wireVSS-uniform-copied.jsonl) | 1 | 13 | 5 | 252 | 240 | 91 |
| 733 | [distinct](733/visitors/wireVSS-distinct-copied.jsonl) | 3 | 43 | 27 | 236 | 218 | 76 |
| 734 | [uniform](734/visitors/wireVSS-uniform-copied.jsonl) | 0 | 2 | 4 | 219 | 180 | 66 |
| 734 | [distinct](734/visitors/wireVSS-distinct-copied.jsonl) | 3 | 6 | 18 | 184 | 164 | 52 |
| 735 | [uniform](735/visitors/wireVSS-uniform-copied.jsonl) | 2 | 1 | 2 | 151 | 134 | 44 |
| 735 | [distinct](735/visitors/wireVSS-distinct-copied.jsonl) | 15 | 6 | 15 | 141 | 124 | 34 |

Paired change in correct counts, distinct minus uniform.

| Measure | Minimum | Median | Maximum | Improved seeds |
|---|---:|---:|---:|---:|
| answer6 | 1 | 2 | 13 | 5 / 5 |
| answer10 | 4 | 8 | 30 | 5 / 5 |
| answer15 | 5 | 13 | 22 | 5 / 5 |
| direction | -50 | -21 | -10 | 0 / 5 |
| profile | -55 | -21 | -10 | 0 / 5 |

## toolVSS

| Seed | Marker | 6 | 10 | 15 | Direction | Final direction | Finished |
|---:|---|---:|---:|---:|---:|---:|---:|
| 731 | [uniform](../history-v1/visitors/toolVSS-uniform-sum.jsonl) | 88 | 11 | 15 | 241 | 203 | 79 |
| 731 | [distinct](../history-v1/visitors/toolVSS-distinct-sum.jsonl) | 99 | 62 | 88 | 241 | 198 | 79 |
| 732 | [uniform](732/visitors/toolVSS-uniform-sum.jsonl) | 26 | 1 | 0 | 239 | 227 | 90 |
| 732 | [distinct](732/visitors/toolVSS-distinct-sum.jsonl) | 107 | 106 | 107 | 226 | 214 | 87 |
| 733 | [uniform](733/visitors/toolVSS-uniform-sum.jsonl) | 19 | 1 | 0 | 215 | 169 | 75 |
| 733 | [distinct](733/visitors/toolVSS-distinct-sum.jsonl) | 93 | 16 | 30 | 233 | 199 | 85 |
| 734 | [uniform](734/visitors/toolVSS-uniform-sum.jsonl) | 86 | 21 | 28 | 243 | 216 | 90 |
| 734 | [distinct](734/visitors/toolVSS-distinct-sum.jsonl) | 107 | 106 | 107 | 233 | 205 | 88 |
| 735 | [uniform](735/visitors/toolVSS-uniform-sum.jsonl) | 2 | 0 | 0 | 245 | 214 | 90 |
| 735 | [distinct](735/visitors/toolVSS-distinct-sum.jsonl) | 86 | 82 | 85 | 242 | 210 | 88 |

Paired change in correct counts, distinct minus uniform.

| Measure | Minimum | Median | Maximum | Improved seeds |
|---|---:|---:|---:|---:|
| answer6 | 11 | 74 | 84 | 5 / 5 |
| answer10 | 15 | 82 | 105 | 5 / 5 |
| answer15 | 30 | 79 | 107 | 5 / 5 |
| direction | -13 | -3 | 18 | 1 / 5 |
| profile | -13 | -5 | 30 | 1 / 5 |

[Raw differences and hashes](report.json). Pending decisions are in each seed's pending directory, with [the original controls here](../pending/). A correct pointer says nothing about whether the following estimate is supported by the reply.
