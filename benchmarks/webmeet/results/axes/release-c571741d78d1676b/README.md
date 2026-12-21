# Browser build c571741d78d1676b

The public chat uses [toolVSS v2](../interview-v2/) and [wireVSS v1](../interview-v1/). The selection used visible development checks. This is not an independent evaluation. The same strategies produced the results for the original [control messages](../../../cases/model-only/controls.json) in [toolVSS](controls-toolVSS.json) and [wireVSS](controls-wireVSS.json). Inspect the actual objects. The status “changed” alone does not mean the diagram matched the request. Both models drew arrows between the existing nodes in response to a request for a different three-stage flow.

Mobile worker replay is in gpu-fae40aa2528f, tab navigation in gpu-b3cfd5d1b93f and unit tests in gpu-c3da4ad8428e. Each job was scheduled via pworker. The old policy-only controls do not include interview scoring metrics.

## Do the scores identify the speaker?

This post hoc diagnostic reuses the 7 visible development interviews. For every chart, keep the chosen dimensions and scores fixed. Compare each score to the same visitor's reference and to the references of all 6 other visitors. The second comparison uses exactly six times the denominator. A separate control predicts the most common direction in the training profiles on the same axes. These comparisons do not rerun the model or change the benchmark.

| Model | Correct visitor | Other visitors | Most common training direction |
|---|---:|---:|---:|
| [wireVSS v1](../interview-v1/personalisation.json) | 157 / 296 | 906 / 1,776 | 142 / 296 |
| [toolVSS v2](../interview-v2/browser/personalisation.json) | 145 / 293 | 879 / 1,758 | 139 / 293 |

The [diagnostic](../../../scripts/axes/personalisation.py) also reports the full pairwise matrix and all 5,040 permutations of visitor identity. Of these permutations, 875 for wireVSS and 3,163 for toolVSS match or exceed the observed number of correct dimensions at reply 5. These development results give little evidence of individualisation. Repeated dimensions from one visitor are not independent trials.
