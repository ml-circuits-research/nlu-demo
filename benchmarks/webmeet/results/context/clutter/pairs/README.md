# First-call audit of the two-edit requests

All 50 two-edit requests from the [existing visible panel](../joint-v1). Each record links its original transcript by SHA. For diagnosis only, the [offline script](../../../../scripts/context/clutter-pairs.mjs) submits the first call actually made by the chosen policy to a clean copy of the original transaction. It compares the resulting scene to each of the two requested effects in isolation. For accepted programs the full replay must also reproduce the original scene digest. This runs without model weights. It cannot replace a prediction or add credit. The original task still requires the complete scene.

* **One call then STOP** counts accepted transactions with exactly one operation. An executor refusal does not count as a choice to stop.
* **One exact then STOP** requires the scene to have exactly one requested effect with no collateral changes.
* **One exact then failed continuation** means the prefix achieved one of the requested effects and the program made further calls but failed the full request.
* **Neither after first** includes absent and invalid calls, and intermediate work such as creating an object. Some valid programs may need several operations even for one effect.

| Candidate | Accepted | One call then STOP | One exact then STOP | One exact then failed continuation | Neither after first | Complete |
|---|---:|---:|---:|---:|---:|---:|
| [toolVSS-binding16-sum](toolVSS-binding16-sum.json) | 33 | 16 | 2 | 2 | 46 | 0 |
| [toolVSS-interleaved-sum](toolVSS-interleaved-sum.json) | 32 | 16 | 1 | 1 | 48 | 0 |
| [toolVSS-solo16-sum](toolVSS-solo16-sum.json) | 34 | 17 | 4 | 4 | 42 | 0 |
| [wireVSS-binding16-copied](wireVSS-binding16-copied.json) | 36 | 16 | 3 | 1 | 46 | 0 |
| [wireVSS-interleaved-copied](wireVSS-interleaved-copied.json) | 36 | 16 | 3 | 1 | 46 | 0 |
| [wireVSS-interleaved-split](wireVSS-interleaved-split.json) | 34 | 16 | 4 | 3 | 43 | 0 |
| [wireVSS-solo16-copied](wireVSS-solo16-copied.json) | 38 | 16 | 4 | 3 | 43 | 0 |
| [toolVSS-wide16-sum](toolVSS-wide16-sum.json) | 35 | 17 | 5 | 4 | 41 | 0 |
| [wireVSS-wide16-copied](wireVSS-wide16-copied.json) | 39 | 17 | 5 | 3 | 42 | 0 |
| [toolVSS-gain100-sum](toolVSS-gain100-sum.json) | 33 | 17 | 2 | 1 | 47 | 0 |
| [wireVSS-gain100-copied](wireVSS-gain100-copied.json) | 36 | 16 | 3 | 1 | 46 | 0 |
| [wireVSS-control16-copied](wireVSS-control16-copied.json) | 33 | 17 | 2 | 1 | 47 | 0 |
| [wireVSS-control16-split](wireVSS-control16-split.json) | 38 | 18 | 3 | 2 | 45 | 0 |
| [toolVSS-joint100-sum](toolVSS-joint100-sum.json) | 35 | 17 | 5 | 4 | 41 | 0 |
| [wireVSS-joint100-copied](wireVSS-joint100-copied.json) | 39 | 17 | 5 | 3 | 42 | 0 |
