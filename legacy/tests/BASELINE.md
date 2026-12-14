# Initial dialogue benchmark results

Node v22.23.2 ran the same workbench pipeline as the static worker. Both
syntax readers gave the same scores on this sample.

| Metric | rVSS | brainVSS |
| --- | ---: | ---: |
| All checks passed on supported execution turns | 2/11 | 2/11 |
| Correct tool grounding on supported execution turns | 4/11 | 4/11 |
| Correct ordered calls and checked arguments | 3/11 | 3/11 |
| Correct structured observation on supported execution turns | 2/11 | 2/11 |
| Correct visible answer on supported execution turns | 2/11 | 2/11 |
| Correct explicit abstention on unsupported turns | 13/13 | 13/13 |
| Inputs correctly clarified | 0/1 | 0/1 |
| Runtime failures | 0 | 0 |
| Entire dialogues passed | 8/12 | 8/12 |

Both readers listed tasks and answered a misspelled request for open
questions. Natural paraphrases frequently produced semantic roles the
read-only catalog could not bind. For example, an open-question query
represented openness as manner, and the average request attached the
numbers as possessors of the average rather than as the input values. A
history summary ran both expected tools but saw zero archived turns because
the earlier requests stopped before tool submission. The calculation
follow-up could not recover the earlier intent, and the missing-argument
request was declined without a clarification question.

All ten held-out SGD user turns stopped at grounding. None triggered a
tool call or claimed to perform the requested service operation. The
additional Chromium 154.0.8037.92 smoke passed both positive execution
turns, including the spell check and actual observation.

## Build fingerprints

Pipeline SHA-256 `9c8f8290e56951a305ac87d0eb5b3806f6f971c10aeca4b5205f4334debb3020`.

| Component | Build revision |
| --- | --- |
| symbolic-spell | `253b3dcb70da700c711a6c48080d6c67355d09b0` |
| soplang-nlu | `c66b90bbb932b64ebd3d0f08c33bf881fc4851d2` |
| goal-to-tool | `db8eff7f665b77613af453dd82a0e16009323035` |
