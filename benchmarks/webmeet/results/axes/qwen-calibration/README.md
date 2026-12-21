# Local rater diagnostics on visible calibration material

These pworker Qwen4-35B-A3B calls diagnose a data preparation problem. They do not measure either VSS model. [Original request and answer](example/README.md) · [runner](../../../scripts/axes/qwen-ablation.mjs) · [completed batches](summary.jsonl).

The positive items are the 216 public anchor sentences. Giving the target dimension to the rater removes the problem of finding it. Each positive item has a direction. The negative control pairs unrelated drawing instructions with the same dimension sequence and has no supported direction.

| Input and output format | Expected direction | Omitted | Reversed | Raw responses |
| --- | ---: | ---: | ---: | --- |
| Given dimension, array | 112 | 104 | 0 | [job-bab070c4d875](job-bab070c4d875.jsonl) |
| Given dimension, object around array | 199 | 16 | 1 | [job-d58c133080f9](job-d58c133080f9.jsonl) |
| Given dimension, A/B/unknown | 216 | 0 | 0 | [job-b313528216f9](job-b313528216f9.jsonl) |

The same A/B/unknown format assigned an unsupported direction to 211 of 216 [negative controls](job-e40ef2a48ef9.jsonl), abstaining only five times. High recall here is unsafe for automatic annotation. These are visible training materials, and the control cannot establish specificity on natural personal stories.

The last [54-dimension run](job-50752e7d3d17.jsonl) was stopped at review 11 with 56 saved rows. The pworker job was closed as failed. No extrapolation, no choice of checkpoint and no further runs. SOL remains the separate training annotator.
