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

## First end-to-end run

Release `d1d4335` processed all 256 frozen questions in Node v22.23.2. Five workers took 237 seconds on the shared DGX Spark. Every question started a new session. There were 133 answerable and 123 impossible questions.

| Path | Exact matches | Token F1 (0–100) | Returned a span | Explicit abstentions | Unresolved |
| --- | ---: | ---: | ---: | ---: | ---: |
| Static chat with a supplied passage | 124/256 | 49.86 | 56 | 112 | 88 |
| Same reader with the supplied passage passed directly | 189/256 | 75.51 | 85 | 171 | 0 |
| Always predict an empty answer | 123/256 | 48.05 | 0 | 256 | 0 |

The chat returned an exact span on 46 of 133 answerable questions and explicitly abstained on 78 of 123 impossible questions. It emitted four spans on impossible questions. The direct reader returned 72 exact spans on answerable questions and abstained on 117 impossible questions. The 88 unresolved chat turns received zero credit, including 41 impossible questions where the workbench never established an evidence-based abstention. The published zero-shot GPT-3 task reference is 59.5 F1.

Asset manifest SHA-256 `5c950a5f3149b90834c6fd42e4a05552d98fdfa27de76db4e052b4a85cfb88a7`. Host pipeline SHA-256 `6ad9bf9192c782c42d3cde984e8366ed2f3d849f867130989a851275bb68f2ee`.

Before evaluating reading repairs, reserve the next 256 question IDs in the identical frozen hash order as a second sample. Run with `--offset=256 --limit=256`. The two groups use disjoint IDs and the same calibration paragraph exclusions. They can include different questions from the same article or paragraph.

## Source-bound question recovery

The next run preserved the original question and recovered a passage lookup when a complete interrogative syntax circuit supported it. Both reserved samples ran with the same settings, including spelling and a fresh session per question. A source-bound repair still had to retrieve the paragraph, extract an answer and verify its literal span. Each group used seven Node workers.

| Sample | Exact matches | Chat token F1 | Direct reader F1 | Spans | Evidence-based abstentions | Unresolved |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| First 256, replay (94 seconds) | 148/256 | 59.50 | 75.51 | 68 | 131 | 57 |
| Next 256, reserved (84 seconds) | 164/256 | 64.64 | 80.33 | 73 | 126 | 57 |

On the first sample the chat recovered 24 additional exact outcomes and reduced unresolved turns by 31. It returned four spans on impossible questions in both runs. On the second sample it returned 62 exact spans on 120 answerable questions, abstained with evidence on 102 of 136 impossible questions, and returned seven spans on impossible questions. Always returning an empty answer scores 53.13 F1 on this second group. The 59.5 historical GPT-3 reference covers a different evaluation and training setup. The reading result measures a supplied-context task; open-domain retrieval and dialogue have their own evaluations.

Both runs recorded staging manifest SHA-256 `2bce27441c1c5d6bd67675023bc400c8dc5ede832926d5117ee4bd0d61fe5df8` and host pipeline hash `efddb768cabd25a3c63578629e6e507d52bf32b7063ad64a448de1178cd4f6b5`. All component file hashes match the release manifest `f42fe1f9c14ea3ebd2816d2931b3ec47d9fca390b6ba86ba56debb401f48ff4d` with the committed agent source revision `09ce1e2`. Inspect the checked outcomes for the [first sample](repair-0.json.gz) and the [second sample](repair-256.json.gz).

## Native focused fallback

On the 256-question development slice at hash-order offset 768, the chat at `8d0ebc3` scored 161/256 exact (62.89%) and 63.84 token F1. The previous pass on the same questions scored 159/256 and 63.06 F1. Among the 131 answerable questions, exact answers increased from 57 to 60. Among the 125 unanswerable questions, correct explicit abstentions decreased from 102 to 101 and wrong spans increased from three to four. The direct reader remained at 191/256 exact and 76.13 F1. Both chat versions left 51 turns unresolved. These are readings of supplied text with a SQuAD-trained extractor and a separate unresolved state. They do not establish general superiority to a zero-shot model. [Per-item results with release fingerprints](native-focus-768.json.gz)
