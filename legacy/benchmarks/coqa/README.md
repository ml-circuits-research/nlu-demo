# CoQA live conversation benchmark

This benchmark sends a supplied story and its complete CoQA question sequence through the release's Node chat adapter. Each of the 16 conversations begins in a fresh session. Each later question arrives after the host's own reply to the prior question. References remain in the scoring process and are never supplied to chat. The primary panel covers five source domains and 246 turns. A separate reserve panel covers four domains and 254 turns. [Frozen protocol](PROTOCOL.md). [CoQA publication](https://aclanthology.org/Q19-1016/).

The headline metric is the official leave-one-reference-out score applied to the entire final reply shown by the chat. Explanations and clarification wording affect the score. A second count verifies that the final observed answer's citation and displayed source point to the exact answered span of the supplied story. A verified span can still answer the wrong question.

## Reproduce

Run these commands in the nlu-demo checkout containing this benchmark.

```sh
git worktree add --detach /tmp/nlu-coqa-host 56b87f1864360bdb6e5adf5cac34cc4b322e556d
node benchmarks/coqa/run.mjs --host /tmp/nlu-coqa-host --jobs 8 --offset 0 --output /tmp/nlu-coqa-primary.json
node benchmarks/coqa/run.mjs --host /tmp/nlu-coqa-host --jobs 8 --offset 16 --output /tmp/nlu-coqa-reserve.json
```

The runner downloads the official dev set from Stanford and checks its SHA-256. Use `--source /path/to/coqa-dev-v1.0.json` for an existing local copy. All inference assets resolve locally inside the detached checkout. The optional output file contains aggregates only. The scoring port agreed with the [official Python scorer](https://downloads.cs.stanford.edu/nlp/data/coqa/evaluate-v1.0.py) on 7,985 reference-based, partial-answer and blank test predictions from the local development file.

The CoQA passages have [source-specific licensing terms](https://stanfordnlp.github.io/coqa/). This benchmark distributes no passages, questions, reference answers or chat transcripts. Published GPT-3 CoQA prompts include previous reference answers, which differs from this benchmark's live history. [Brown et al., Figure G.18](https://arxiv.org/pdf/2005.14165#page=55).

## Primary results

Release `56b87f1` ran in Node `v22.23.2` with eight workers in 28.5 seconds. A repeat using the runtime Stanford download reproduced the aggregate scores and verified-span counts. Exact match and F1 are percentages averaged across individual turns.

| Turns | Count | Exact match | Token F1 | Verified supplied-span replies |
| --- | ---: | ---: | ---: | ---: |
| First | 16 | 37.50% | 49.47% | 9 |
| Subsequent | 230 | 11.30% | 13.42% | 46 |
| All | 246 | 13.01% | 15.77% | 55 |

The final stage stopped a tool on 101 turns, solved 55, and had no tool trace on 90. Every turn returned displayed text, and the host reported no failed turns. Later turns had lower scores on this sample. First and later questions differ in content and difficulty, so the split does not isolate the effect of conversation memory. With 16 conversations these are sample results for the released chat and skip no turns.

Release build manifest SHA-256 `f42fe1f9c14ea3ebd2816d2931b3ec47d9fca390b6ba86ba56debb401f48ff4d`. Dataset and sample fingerprints are in the [protocol](PROTOCOL.md).

## Domain mix

Counts refer to conversations, with 16 per panel.

| CoQA source | Primary | Reserve |
| --- | ---: | ---: |
| CNN | 2 | 5 |
| Gutenberg | 5 | 0 |
| MCTest | 2 | 3 |
| RACE | 4 | 5 |
| Wikipedia | 3 | 3 |

## Reserve results

The same release and eight-worker configuration ran the disjoint reserve panel in 31.2 seconds.

| Turns | Count | Exact match | Token F1 | Verified supplied-span replies |
| --- | ---: | ---: | ---: | ---: |
| First | 16 | 29.69% | 30.63% | 5 |
| Subsequent | 238 | 11.34% | 14.40% | 41 |
| All | 254 | 12.50% | 15.42% | 46 |

The final stage stopped a tool on 100 turns, solved 46, and had no tool trace on 108. Every turn returned displayed text, with no failed turns.
