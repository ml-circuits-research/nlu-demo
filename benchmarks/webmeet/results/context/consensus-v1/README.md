# Training on reannotated conversations

Each strategy uses one joint policy with frozen lexical features. The controls use original labels with the previous loss (frozen) and the masked boundary loss (masked). The three new fits use the same [replayed training trajectories](https://github.com/ml-circuits-research/sop-llm-dataset/tree/main/datasets/common/simulation/batches/consensus-v1). Agreed trains on all confirmed observations, masking only uncertain boundaries. Target trains on the summed probability of continuing observations or taking the recorded next step at uncertain boundaries. Complete learns from fully confirmed turns alone and keeps the earlier executed history. Each fit also rehearses the same 4,035 historical turns.

Development only, same 108 visible visitors, same released readings and scheduled bank. An initial question is supplied free. The model must choose to ask again. The first four result columns show correct directions / attempted estimates on the requested dimension out of 108, 216, 324 and 540 possible. Majority uses the same final attempted subset. Extra observations outside that dimension have no independent label here. They count neither as successes nor as known errors. Follow-ups counts actual questions. Finished counts complete interviews. Stored facts are distinct from general knowledge.

| Policy | After 1 | After 2 | After 3 | After 5 | Majority | Missing | Blocked | Extra | Follow-ups | Finished | Short / 32 | Draw / 32 | Stored / 141 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| [wireVSS-frozen](../lexical-v1/visitors/wireVSS-frozen.jsonl) | 39/74 | 89/155 | 131/228 | 221/378 | 197 | 153 | 9 | 29 | 527 | 104 | 6 | 31 | 48 |
| [wireVSS-masked-copied](../mixed-v1/visitors/wireVSS-masked-copied.jsonl) | 40/67 | 40/67 | 40/67 | 40/67 | 34 | 41 | 432 | 519 | 0 | 0 | 11 | 31 | 62 |
| [wireVSS-agreed-copied](../consensus-v1/visitors/wireVSS-agreed-copied.jsonl) | 45/82 | 82/158 | 118/230 | 186/356 | 179 | 62 | 122 | 303 | 372 | 62 | 10 | 31 | 51 |
| [wireVSS-target-copied](../consensus-v1/visitors/wireVSS-target-copied.jsonl) | 46/82 | 89/161 | 123/229 | 193/348 | 172 | 59 | 133 | 399 | 357 | 58 | 8 | 31 | 49 |
| [wireVSS-complete-copied](../consensus-v1/visitors/wireVSS-complete-copied.jsonl) | 51/87 | 94/163 | 128/219 | 179/310 | 149 | 72 | 158 | 423 | 316 | 42 | 9 | 31 | 48 |
| [toolVSS-frozen](../lexical-v1/visitors/toolVSS-frozen.jsonl) | 0/3 | 3/9 | 5/11 | 14/21 | 11 | 491 | 28 | 11 | 500 | 96 | 0 | 32 | 47 |
| [toolVSS-masked-sum](../mixed-v1/visitors/toolVSS-masked-sum.jsonl) | 50/95 | 50/95 | 50/95 | 50/95 | 50 | 13 | 432 | 16 | 0 | 0 | 0 | 32 | 41 |
| [toolVSS-agreed-sum](../consensus-v1/visitors/toolVSS-agreed-sum.jsonl) | 55/98 | 102/189 | 143/272 | 198/388 | 186 | 72 | 80 | 502 | 413 | 61 | 2 | 32 | 47 |
| [toolVSS-target-sum](../consensus-v1/visitors/toolVSS-target-sum.jsonl) | 55/98 | 104/189 | 144/271 | 198/385 | 183 | 75 | 80 | 503 | 412 | 60 | 2 | 32 | 47 |
| [toolVSS-complete-sum](../consensus-v1/visitors/toolVSS-complete-sum.jsonl) | 56/100 | 103/191 | 142/273 | 200/391 | 191 | 74 | 75 | 440 | 421 | 64 | 2 | 32 | 47 |

[Full recount](report.json) includes all prefixes, pointer and transaction failures, hashes and matched differences in percentage points. For each policy, the baseline is frozen from the same model family. Differences on jointly scored replies omit missing estimates. Differences on scheduled replies measure change in the count of correct estimates per 100 opportunities. Each interval uses the 2.5th and 97.5th percentiles of 10,000 paired resamples by visitor with seed 731. Empty comparisons are reported separately. Selection of easier replies can increase apparent accuracy with worse coverage. All fits use a single seed and none of these observations is independent of development.
