# Same weights across the three capabilities

Each row uses one VSS archive, verified by SHA-256 across the logs. The model decides the operations, arguments and stopping. All tests here are visible development. They use separate panels. The rows do not measure a person’s overall experience.

| Archive | Right / 497 | Opposite / 497 | Right at end / 497 | All five right / 67 | Diagram / 300 | Knowledge / 215 | Knowledge while asking / 215 |
|---|---:|---:|---:|---:|---:|---:|---:|
| [toolVSS-interleaved-sum](../interleaved-v1/visitors/toolVSS-interleaved-sum.jsonl) | 251 | 216 | 230 | 3 | [17](../clutter/joint-v1/toolVSS-interleaved-sum.jsonl) | [162](../interleaved-v1/knowledge/toolVSS-interleaved-sum-blank.jsonl) | [161](../interleaved-v1/knowledge/toolVSS-interleaved-sum-optimism.jsonl) |
| [toolVSS-gain100-sum](../gain-100/visitors/toolVSS-gain100-sum.jsonl) | 312 | 155 | 294 | 6 | [17](../clutter/joint-v1/toolVSS-gain100-sum.jsonl) | [162](../gain-100/knowledge/toolVSS-gain100-sum-blank.jsonl) | [161](../gain-100/knowledge/toolVSS-gain100-sum-optimism.jsonl) |
| [toolVSS-wide16-sum](../role-fit-v1/visitors/toolVSS-wide16-sum.jsonl) | 251 | 213 | 236 | 4 | [45](../clutter/joint-v1/toolVSS-wide16-sum.jsonl) | [184](../role-fit-v1/knowledge/toolVSS-wide16-sum-blank.jsonl) | [185](../role-fit-v1/knowledge/toolVSS-wide16-sum-optimism.jsonl) |
| [toolVSS-joint100-sum](../joint-100/visitors/toolVSS-joint100-sum.jsonl) | 295 | 170 | 285 | 3 | [45](../clutter/joint-v1/toolVSS-joint100-sum.jsonl) | [184](../joint-100/knowledge/toolVSS-joint100-sum-blank.jsonl) | [185](../joint-100/knowledge/toolVSS-joint100-sum-optimism.jsonl) |
| [wireVSS-interleaved-copied](../interleaved-v1/visitors/wireVSS-interleaved-copied.jsonl) | 210 | 155 | 200 | 4 | [39](../clutter/joint-v1/wireVSS-interleaved-copied.jsonl) | [200](../interleaved-v1/knowledge/wireVSS-interleaved-copied-blank.jsonl) | [205](../interleaved-v1/knowledge/wireVSS-interleaved-copied-optimism.jsonl) |
| [wireVSS-gain100-copied](../gain-100/visitors/wireVSS-gain100-copied.jsonl) | 237 | 126 | 218 | 3 | [39](../clutter/joint-v1/wireVSS-gain100-copied.jsonl) | [200](../gain-100/knowledge/wireVSS-gain100-copied-blank.jsonl) | [205](../gain-100/knowledge/wireVSS-gain100-copied-optimism.jsonl) |
| [wireVSS-wide16-copied](../role-fit-v1/visitors/wireVSS-wide16-copied.jsonl) | 207 | 159 | 200 | 2 | [60](../clutter/joint-v1/wireVSS-wide16-copied.jsonl) | [212](../role-fit-v1/knowledge/wireVSS-wide16-copied-blank.jsonl) | [211](../role-fit-v1/knowledge/wireVSS-wide16-copied-optimism.jsonl) |
| [wireVSS-joint100-copied](../joint-100/visitors/wireVSS-joint100-copied.jsonl) | 221 | 146 | 211 | 2 | [60](../clutter/joint-v1/wireVSS-joint100-copied.jsonl) | [212](../joint-100/knowledge/wireVSS-joint100-copied-blank.jsonl) | [211](../joint-100/knowledge/wireVSS-joint100-copied-optimism.jsonl) |

The 108 fictional interviews have five scheduled questions. Of 540 answers, 497 have a direction confirmed by the author and two readers. Only 67 visitors have all five confirmed. A failed answer or more than 20 decisions earns no credit. Final reads the actual profile after five slots. These counts cover the requested axis only. Each diagram starts with six nodes. Knowledge scores exact answers with evidence, on an empty world or with the same open profile question. [Mixed dialogues](knowledge/README.md) and [returning after a drawing](interruptions/matched.md) are separate.

## Time per wireVSS reply

Median seconds on 20 fictional training visitors with actual bank questions. Attempts in parentheses. Concurrent work and different survivors affect these times. All runs use exact prefix reuse.

| Archive | First | Fifth | Tenth |
|---|---:|---:|---:|
| [wireVSS-interleaved-copied](../latency/wireVSS-interleaved-copied-reuse.json) | 1.28 (20) | 2.77 (10) | 4.32 (8) |
| [wireVSS-gain100-copied](../latency/wireVSS-gain100-copied-default.json) | 1.68 (20) | 2.53 (11) | 5.87 (9) |
| [wireVSS-wide16-copied](../latency/wireVSS-wide16-copied-default.json) | 1.75 (20) | 2.22 (11) | 7.17 (7) |
| [wireVSS-joint100-copied](../latency/wireVSS-joint100-copied-default.json) | 1.53 (20) | 2.01 (11) | 4.12 (8) |

[Run identifiers, source hashes and counts](same-weights.json). The development cases helped motivate both projections. These are conditional comparisons on visible cases. Independent tests are required before recommending weights for the public demo.
