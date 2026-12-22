# Do the endpoints follow the names?

[Predeclared design](../../../scripts/context/arrows22/plan.md) · [Requests](../../../cases/context/arrows22/design.json) · [Jobs](jobs.txt) · [Readings](reader.json) · [All counts](counts.json)

Visible development. One joint policy chooses every operation, argument and stop. Out of 84 requests per archive, Arrow counts the first completed arrow proposal even if later rejected. Same node is an attempted loop. Pair ignores direction. Ordered requires the exact source and destination. Scene requires the complete directed effect without unrelated scene changes. No credit for a missing call.

| Archive | Arrow | Same node | Pair | Ordered | Scene |
|---|---:|---:|---:|---:|---:|
| [toolVSS-gain100-sum](toolVSS-gain100-sum.jsonl) | 71 | 5 | 18 | 11 | 11 |
| [toolVSS-interleaved-sum](toolVSS-interleaved-sum.jsonl) | 71 | 5 | 18 | 11 | 11 |
| [toolVSS-joint100-sum](toolVSS-joint100-sum.jsonl) | 71 | 12 | 21 | 14 | 14 |
| [toolVSS-wide16-sum](toolVSS-wide16-sum.jsonl) | 71 | 12 | 21 | 14 | 14 |
| [wireVSS-gain100-copied](wireVSS-gain100-copied.jsonl) | 64 | 6 | 20 | 17 | 17 |
| [wireVSS-interleaved-copied](wireVSS-interleaved-copied.jsonl) | 64 | 6 | 20 | 17 | 17 |
| [wireVSS-joint100-copied](wireVSS-joint100-copied.jsonl) | 64 | 7 | 29 | 27 | 27 |
| [wireVSS-wide16-copied](wireVSS-wide16-copied.jsonl) | 64 | 7 | 29 | 27 | 27 |

## Matched outcomes

Each cell counts forms out of twelve. Base is the original scene. The other cells require **both** the base and its named variant to be correct. The last row group counts each condition separately. Predictions sharing a form are correlated.

| Archive | Base | Reverse | New destination | Swap board labels | Storage order | Only two | Substitute names |
|---|---:|---:|---:|---:|---:|---:|---:|
| toolVSS-gain100-sum | 2 | 0 | 2 | 1 | 2 | 2 | 1 |
| toolVSS-interleaved-sum | 2 | 0 | 2 | 1 | 2 | 2 | 1 |
| toolVSS-joint100-sum | 2 | 0 | 2 | 1 | 2 | 2 | 1 |
| toolVSS-wide16-sum | 2 | 0 | 2 | 1 | 2 | 2 | 1 |
| wireVSS-gain100-copied | 2 | 0 | 1 | 1 | 1 | 2 | 1 |
| wireVSS-interleaved-copied | 2 | 0 | 1 | 1 | 1 | 2 | 1 |
| wireVSS-joint100-copied | 4 | 1 | 2 | 3 | 2 | 4 | 2 |
| wireVSS-wide16-copied | 4 | 1 | 2 | 3 | 2 | 4 | 2 |

## Each condition separately

| Archive | Base | Reverse | New destination | Swap board labels | Storage order | Only two | Substitute names |
|---|---:|---:|---:|---:|---:|---:|---:|
| toolVSS-gain100-sum | 2 | 0 | 2 | 1 | 2 | 3 | 1 |
| toolVSS-interleaved-sum | 2 | 0 | 2 | 1 | 2 | 3 | 1 |
| toolVSS-joint100-sum | 2 | 2 | 2 | 1 | 2 | 4 | 1 |
| toolVSS-wide16-sum | 2 | 2 | 2 | 1 | 2 | 4 | 1 |
| wireVSS-gain100-copied | 2 | 1 | 2 | 1 | 2 | 8 | 1 |
| wireVSS-interleaved-copied | 2 | 1 | 2 | 1 | 2 | 8 | 1 |
| wireVSS-joint100-copied | 4 | 3 | 3 | 3 | 4 | 8 | 2 |
| wireVSS-wide16-copied | 4 | 3 | 3 | 3 | 4 | 8 | 2 |

## Unchanged IDs despite a change in the request or board

Identical ordered endpoint IDs among forms where both runs proposed an arrow. Each change below requires a different answer. This is a diagnostic, not an accuracy score.

| Archive | Reverse | New destination | Swap board labels |
|---|---:|---:|---:|
| toolVSS-gain100-sum | 6/9 | 5/10 | 6/10 |
| toolVSS-interleaved-sum | 6/9 | 5/10 | 6/10 |
| toolVSS-joint100-sum | 4/9 | 5/10 | 6/10 |
| toolVSS-wide16-sum | 4/9 | 5/10 | 6/10 |
| wireVSS-gain100-copied | 2/9 | 3/9 | 4/9 |
| wireVSS-interleaved-copied | 2/9 | 3/9 | 4/9 |
| wireVSS-joint100-copied | 1/9 | 0/9 | 0/9 |
| wireVSS-wide16-copied | 1/9 | 0/9 | 0/9 |
