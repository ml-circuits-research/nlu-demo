# Where do joint100 edits fail?

[Requests](../../../../cases/context/clutter/requests.jsonl) · [Recount script](../../../../scripts/context/joint-calls.mjs) · [Original results](../joint-v1/). Offline audit after seeing all results on visible development material. Each request starts with six named nodes. The models choose their own operations, arguments and stopping. Each pair of requested effects is matched to the predicted calls without reuse. Order does not matter. All drawings still use the original whole-scene grade.

| Model | Requests | Effects requested | Tool type | Also right object(s) | Also right property | Exact arguments | Effects visible | Exact scenes |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [toolVSS](toolVSS-joint100-sum.json) | 250 single | 250 | 141 | 52 | 51 | 48 | 47 | 45 |
| [wireVSS](wireVSS-joint100-copied.json) | 250 single | 250 | 184 | 66 | 65 | 61 | 60 | 60 |
| [toolVSS](toolVSS-joint100-sum.json) | 50 double | 100 | 46 | 17 | 16 | 14 | 13 | 0 |
| [wireVSS](wireVSS-joint100-copied.json) | 50 double | 100 | 50 | 14 | 12 | 10 | 8 | 0 |

The double requests yield both tool types in 10 of 50 cases for toolVSS and 13 of 50 for wireVSS. For example, on a request to recolour Rail Gate and enlarge Cargo, each model chose both operations but addressed both to one node. Neither model supplied two complete canonical calls in any pair. The [toolVSS calls](../joint-v1/toolVSS-joint100-sum.jsonl) and [wireVSS calls](../joint-v1/wireVSS-joint100-copied.jsonl) include refused transactions. A type match can be accidental, especially when both shape and colour use draw-set. Canonical argument matching can miss an equivalent program. Visible counts check final effects independently using actual committed changes and allow collateral edits. Only Exact scenes requires the full existing grade.

Use Node to run the script with `--check` to reproduce the counts from stored traces without model inference.
