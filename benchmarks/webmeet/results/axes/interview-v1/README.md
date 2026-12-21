# Interview v1 in Chromium

These are visible development results on seven fictional visitors. Each had five replies written for a fixed sequence of bank questions. We replayed those replies unchanged, keeping each model's actual state and questions. Only two follow-ups for toolVSS and none for wireVSS matched the next scripted topic. This is a test of the chart estimates, not a test of natural conversation.

| Replies | toolVSS correct / scored | wireVSS correct / scored | Possible |
|---|---:|---:|---:|
| 1 | 85 / 185 | 89 / 197 | 378 |
| 2 | 118 / 226 | 135 / 271 | 378 |
| 3 | 131 / 247 | 143 / 283 | 378 |
| 5 | 142 / 277 | 157 / 296 | 378 |

The comparison checks the sign of the current mean relative to 3 against the fictional reference. A neutral mismatch counts as incorrect. Missing dimensions have no direction. Both models assigned too many scores to the first reply. Neither result validates an individual's profile.

- [Browser totals](browser.json) and the raw [toolVSS](toolVSS.jsonl) and [wireVSS](wireVSS.jsonl) transcripts include the selected models, calls and actual observations. The browser ran with rVSS via pworker gpu-d730b7d9e5ee. The decision medians exclude reading time. The experiment used the ordinary browser entry point and local assets, without a server.
- [Training](training.json) ran in pworker gpu-06906c640040. Epoch 5 had the lowest development loss for both strategies. Development visitors were used for that decision. Their references are visible in [interview-v1](https://github.com/ml-circuits-research/sop-llm-dataset/tree/60ab831c/datasets/profiling/interview-v1).
- [Runner](../../../scripts/axes/browser-interview.mjs) and [grading](../../../scripts/axes/interview.mjs) are separate from cases and results. Run the browser script through pworker with a new output directory and the corresponding published model files.
- [Cross-module check](gpu-ea8616ba3856-0-job.log) includes an incorrect profile action for a connection request by toolVSS. [Test evidence](gpu-8a443be928dd-0-job.log) records that regression.
