# WebMeet benchmarks

Start with [model-only](model-only/README.md) for the current results, raw messages, predicted calls, actual graphs and failures. [Public report](https://ml-circuits-research.github.io/nlu-demo/benchmark/model-only/) · [Română](https://ml-circuits-research.github.io/nlu-demo/benchmark/model-only/?lang=ro) · [Training plan](https://github.com/ml-circuits-research/wireVM-webmeet/blob/main/PLAN.md)

| Folder | Contents |
|---|---|
| [model-only](model-only/) | Frozen VSS checkpoints after removing the separate response paths. Start here. |
| [stories](stories/) | Original presentation scripts, complex prompts, expected worlds, grader and historical application results |
| [credibility](credibility/) | Original composite, dialogue ratings and the 32 drawing conversations with separate versioned results |
| [axes](axes/) | Separate experiments on profile axes |
| [cases](cases/) and [results](results/) | 459 earlier scripted conversations in 12 sets and their archived responses |
| [syntax](syntax/) | Saved inputs for the rVSS and brainVSS readers |

For the current run use [model-only/replay.mjs](model-only/replay.mjs) and [model-only/check.mjs](model-only/check.mjs). The top-level [run.mjs](run.mjs), [grade.mjs](grade.mjs) and [judge.mjs](judge.mjs) belong to the earlier conversation comparison. The old prompts, contrast tests and reader captures document that experiment.

Historical application results include additional rules and separate detectors. The selected model name alone does not establish which component produced the result.
