# Classic probes at 256 prompts per suite

The run completed 1,024 prompts in 149 seconds on Node v22.23.2 with six workers, the browser brainVSS reader and spell checking enabled. Each prompt started a fresh session. The runtime was commit `cbb656e98ee805da3a85ef4271b3be9eb3067c72`.

| Suite | Source rows | Strict correct | NQ receipt exact match | Published GPT-3 175B zero-shot |
| --- | ---: | ---: | ---: | ---: |
| Two-digit addition | 2,000 | 256/256 (100%) | — | 76.9% |
| Two-digit subtraction | 2,000 | 256/256 (100%) | — | 58.0% |
| Two-digit multiplication | 2,000 | 256/256 (100%) | — | 19.8% |
| NQ-Open development | 3,610 | 0/256 (0%) | 0/256 (0%) | 14.6% |

All arithmetic cases reached the exact arithmetic tool and displayed its correct result. NQ had 242 unmatched turns, seven stopped tool turns, five solved turns whose visible answers missed the gold aliases, one clarification, and one invalid input. Five NQ turns invoked factual lookup and all five stopped. There were no eligible source-tagged factual receipts in the sample, so the secondary metric gave no additional credit.

The arithmetic prompts come from the original GPT-3 task release. The published evaluation calls its NQ split test. The underlying task maps the public NQ Open validation file used here into that split. The prompts, available tools, knowledge sources and scoring boundaries differ across systems. These results describe the four sampled suites. [GPT-3 arithmetic release](https://github.com/openai/gpt-3/tree/d7a9bb505df6f630f9bab3b30c889e52f22eb9ea/data), [NQ-Open development split](https://raw.githubusercontent.com/google-research-datasets/natural-questions/fb26a3073b1fe636c97302890a27b491d6530130/nq_open/NQ-open.dev.jsonl), [Brown et al., Tables 3.3 and 3.9 and Appendix H](https://arxiv.org/pdf/2005.14165).

```sh
node benchmarks/classic/run.mjs --reader=brainvss --limit=256 --jobs=6 --output=/tmp/classic.json
node --test benchmarks/classic/scoring.test.mjs
```

| SHA-256 input | Digest |
| --- | --- |
| Asset manifest | `2094a3d40a971dc11677246b93672f037c88380682b5cddff85512050f41c743` |
| Pipeline source | `0e55832fb47fe509814ea608851f2cf0c585296aa135b23d677d86b436dbf5b6` |
| Addition JSONL | `75a54b7a3db3b23369df74fe440c23025f3d3c51f664300bd3d56632b2617b3d` |
| Subtraction JSONL | `da956066ff108c00b341d360567472784f5fd872d6465071b44a14291205bc03` |
| Multiplication JSONL | `5613d1d1cc3b2c03edc1990252247d34c10ec82944b2cdeb19e71b00f237f431` |
| NQ-Open JSONL | `f15567f38099f3615f5b8a685c0aef449c11ad90d3da3735e8d1b98115b40616` |
