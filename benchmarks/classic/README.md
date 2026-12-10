# Classic zero-shot probes

The [shipped results](shipped-results.md) include the entire NQ development split and three 256-question arithmetic samples.

Run `node benchmarks/classic/run.mjs --reader=brainvss --limit=256 --jobs=6 --output=/tmp/classic.json` from this repository. Increase the per-suite limit to cover the full source splits. The parent downloads the pinned original JSONL, orders rows by a fixed SHA-256 hash of their source indices and selects the first N from each suite. Each prompt starts a fresh chat session with spell checking enabled. Each worker reuses its read-only model resources across fresh sessions and receives only the question. They execute the same local inference, skill matching, SQLite knowledge and tool loop as the published site.

Arithmetic scoring requires a solved turn, the arithmetic handler call, the exact signed value in its receipt and the matching visible answer. [Original GPT-3 arithmetic tasks](https://github.com/openai/gpt-3/tree/d7a9bb505df6f630f9bab3b30c889e52f22eb9ea/data).

The Natural Questions probe uses the pinned development split and compares the whole visible answer with the published aliases. The normalizer lowercases text, replaces punctuation and articles with whitespace, and collapses whitespace. Abstentions, errors and unresolved clarifications count as misses. [NQ-Open development data](https://raw.githubusercontent.com/google-research-datasets/natural-questions/fb26a3073b1fe636c97302890a27b491d6530130/nq_open/NQ-open.dev.jsonl).

NQ receipt exact match is a secondary diagnostic. A single solved factual lookup can qualify when it returns a complete observed receipt with evidence for every value. The visible answer must reproduce the receipt's values, units and source tags. A single solved retrieval can qualify when the visible answer shows the attributed annotation, the tool call and receipt agree, and the cited training row confirms the question and answer. The same exact-match normalizer compares the receipt's answer payload with the published aliases. The two overall NQ metrics each use the full sample denominator. Receipt eligibility is reported separately from correctness.

Before launching workers, the benchmark audits question overlap against the original NQ-Open training JSONL. Unicode NFC, case, repeated whitespace and the final question mark are normalized for this audit. The report gives strict and receipt scores for the full sample and for each overlap subset. Zero exact overlap establishes question-text novelty under this normalization. Paraphrases and answers can still come from training annotations. The pinned reference contains 87,925 training rows. The audit found zero exact overlaps in all 3,610 development rows and in the fixed 256-row sample.

```sh
node benchmarks/classic/run.mjs --audit-only --limit=256
node benchmarks/classic/run.mjs --suite=nq --reader=brainvss --limit=256 --jobs=6 --output=/tmp/classic-nq.json
node --test benchmarks/classic/*.test.mjs
```

Use `--nq-training` to point at the original training JSONL or its gzip archive. The default reads `../goal-to-tool/skills/qa-retrieval/source/NQ-open.train.jsonl.gz`. With no default reference, a regular run still reports strict and factual receipt scores. Overlap breakdowns, the audit-only mode and retrieved receipt credit require the training reference. The benchmark uses the shipped pipeline configuration.

The comparison column gives published zero-shot GPT-3 175B scores from the original evaluations. The paper reports test for NQ, while this benchmark uses the public development split. Our sample size, chat input formatting, local tool access, static knowledge and answer rendering differ from the language model evaluation. Record per-suite results independently. Neither an arithmetic result nor a pooled average measures general dialogue quality. Multi-turn evaluation lives in the tests directory. [Brown et al., Tables 3.3 and 3.9 and Appendix H](https://arxiv.org/pdf/2005.14165).

[See the 256-prompt-per-suite results](results-256.md).

For longer runs, `--offset` and `--limit` select a contiguous range from the fixed hash ordering of a single source split. Keep one JSON output per range. A failed range can be restarted independently. Merge a complete set with `node benchmarks/classic/merge.mjs --output /tmp/full-nq.json /tmp/nq-ranges/*.json`. The merger checks the reader and asset fingerprints, corpus hashes, training overlap, source indices and exact coverage before calculating the totals.
