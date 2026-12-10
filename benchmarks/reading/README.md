# SQuAD 2.0 with a supplied passage

This experiment measures the static workbench when a user supplies the paragraph containing the evidence. Each Node session receives the original paragraph and question, with spelling enabled. The answer key stays outside the pipeline. The run uses brainVSS, the symbolic planner, local extraction and the source-span verifier.

## Sampling protocol

Freeze this protocol before running the workbench on the sample. Use the official development file with SHA-256 `80a5225e94905956a6446d296ca1093975c4d3b3260f1d6c8f68bc2ab77182d8`. Retain only articles where the first hex digit of SHA-256 of `miniqa/article/` plus title has odd numerical value. The complementary partition was used to choose the reader's confidence margin. Exclude all paragraphs containing any of the previous reader diagnostic's 48 answerable and 48 impossible question IDs from this article partition, selected by ascending SHA-256 of `miniqa/q/` plus ID within each class. Rank the remaining IDs by SHA-256 of `pages-supplied-passage-v1/` plus ID and take the first 256. Neither class nor paragraph length is used to select these rows.

A visible span earns token F1 and exact match against the best gold alias only when it matches the exact supplied source and all three symbolic calls executed. An impossible question earns credit only for an explicit evidence-based abstention; a parser error, unrelated reply or generic request to rephrase receives zero. Report answerable and impossible groups, the empty-answer baseline, and end-to-end time. Also report direct reader results on the identical sample to locate losses in the language and planning layers.

Brown et al., Table 3.7 reports 59.5 F1 for GPT-3 175B zero-shot on SQuAD 2.0. This workbench uses a reader trained on the SQuAD 2.0 training set and evaluates a subset of the development set. The comparison is a task-level reference. [GPT-3 paper](https://proceedings.neurips.cc/paper/2020/file/1457c0d6bfcb4967418bfb8ac142f64a-Paper.pdf), [official SQuAD 2.0 dataset](https://rajpurkar.github.io/SQuAD-explorer/).

```sh
node benchmarks/reading/run.mjs --limit=256 --jobs=4 --output=/tmp/passage-reading.json
```

Use `--source=/path/to/dev-v2.0.json` to reuse a local copy. The runner checks the entire dataset digest before sampling.
