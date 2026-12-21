# Public drawing replay, c571741d78d1676b

Pworker job gpu-3d676a55d26d ran both strategies in Chromium on the live GitHub Pages site with rVSS. The inherited runner reports the frozen parent under policy. The selected interview archives are wireVSS 924381aeb996 and toolVSS c609239291b2. The browser worker used its own changing state throughout each conversation. These are visible development examples, including short imperative commands, conversational requests, follow-ups, help and undo. They do not represent an independent sample of actual users.

| Set | wireVSS turns | toolVSS turns | wireVSS complete | toolVSS complete |
|---|---:|---:|---:|---:|
| [Drawing](interview/) | 20 / 106 | 13 / 106 | 1 / 32 | 0 / 32 |
| [Transfer](../../transfer/c571741d78d1676b/interview/) | 15 / 64 | 13 / 64 | 2 / 16 | 0 / 16 |

The original draw-grade.mjs gave 35 and 28 passing turns on Drawing. Some refusals left the board in an expected state, including undo on an empty board. We also applied the existing stricter diagnostic from model-only/check.mjs, with the same decision, refusal and visible-change checks. The table uses those results. Both sets of grades and the compressed traces are retained. A pass on a help request checks that the model answered without changing the board. It does not score naturalness.
