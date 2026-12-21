# CoQA reader diagnostic

## Frozen protocol

Use both disjoint published CoQA panels and the pinned release `56b87f1864360bdb6e5adf5cac34cc4b322e556d`. Verify the same dataset and ordered sample digests as in the [conversation protocol](../PROTOCOL.md). Include all 500 turns. Keep questions, references, stories and predictions local. Publish counts, scores and provenance only. [Stanford CoQA source and licensing](https://stanfordnlp.github.io/coqa/).

- **Live chat.** Replay the existing supplied-story conversation path in a new session for each story. Deliver each original question to the host with BrainVSS and spelling enabled and score its final displayed reply. Send no reference answers to the chat worker.
- **Direct reader.** Call the shipped passage extractor once for each unmodified original question with the original story as its sole passage. Use its release default margin. Score a literal span as the answer and an abstention as an empty prediction.
- **Teacher-forced reader-only diagnostic.** Use the same shipped extractor and sole original story. Put the current question first, unmodified. Append up to two immediately preceding turns in chronological order, each as `\nEarlier question: <question>\nEarlier answer: <primary reference>`. Collapse whitespace and trim only the history strings. Add only complete turns, using the longest recent consecutive suffix that fits a 256 UTF-16 code unit limit on the combined query. Keep the current question unchanged if no previous turn fits. The shipped model's token and eligibility limits still apply. Supply no current or future reference answers. A previous reference appears only in query context and is never eligible as a span source.
- **Scoring.** Reuse the official normalized leave-one-reference-out exact match and token F1. Report turn-micro-averages by panel and first versus later turns. For a live-chat answer-type breakdown, classify a turn as yes/no when its normalized primary reference is exactly “yes” or “no”. For remaining turns, classify a turn as extractable when any nonempty normalized reference occurs as a contiguous token sequence in the normalized story. The rest are “other”. Apply these labels only while scoring, and treat extractability as a string-match proxy rather than a support judgment.

The teacher-forced condition probes an extractor's response to reference history. It does not measure how the chat handles history in use. The benchmark reuses the shipped models and settings without tuning.

## Reproduce

Run from the nlu-demo repository with the detached release checkout and the original Stanford development file. The runner can also obtain that same file at runtime if you omit `--source`.

```sh
git worktree add --detach /tmp/nlu-coqa-host 56b87f1864360bdb6e5adf5cac34cc4b322e556d
node benchmarks/coqa/diagnostic/run.mjs --host /tmp/nlu-coqa-host \
  --source /path/to/coqa-dev-v1.0.json --jobs 4 --output /tmp/coqa-reader-diagnostic.json
```

The reader workers and live-chat workers run in separate batches. Only the teacher-forced query receives reference history. The first-turn teacher result reuses the direct-reader prediction because its input is identical.

Pass `--reader-only` to measure both reader conditions without replaying live chat. If `--output` is set, the runner writes reader aggregates before starting live replay, then replaces them with the full report after all live turns complete.

## Results

Both reader conditions completed all 500 turns with four workers on Node v22.23.2. Live scores come from the [complete live-chat baselines](../README.md) on the same release and panels. The diagnostic live replay reached its 230-second cap before the per-type answer scores could be finalized.

| Panel | Condition | First EM / F1 | Later EM / F1 | All EM / F1 |
| --- | --- | ---: | ---: | ---: |
| Primary, 246 turns | Live chat | 37.50 / 49.47 | 11.30 / 13.42 | 13.01 / 15.77 |
| Primary | Direct reader | 37.50 / 49.47 | 14.57 / 16.74 | 16.06 / 18.87 |
| Primary | Teacher-forced reader | 37.50 / 49.47 | 5.98 / 7.25 | 8.03 / 10.00 |
| Reserve, 254 turns | Live chat | 29.69 / 30.63 | 11.34 / 14.40 | 12.50 / 15.42 |
| Reserve | Direct reader | 42.19 / 43.13 | 16.60 / 19.91 | 18.21 / 21.38 |
| Reserve | Teacher-forced reader | 42.19 / 43.13 | 9.45 / 12.03 | 11.52 / 13.99 |
| Combined, 500 turns | Live chat | 33.59 / 40.05 | 11.32 / 13.92 | 12.75 / 15.59 |
| Combined | Direct reader | 39.84 / 46.30 | 15.60 / 18.35 | 17.15 / 20.14 |
| Combined | Teacher-forced reader | 39.84 / 46.30 | 7.75 / 9.68 | 9.80 / 12.02 |

The direct reader gained 4.55 F1 points over live chat on these turns. The teacher-forced prompt fit on all 468 later turns and lost 8.12 F1 points against direct reading with the same model and cutoff. Direct reading returned 172 spans and teacher-forced reading returned 97. This prompt changes the extractor's question input, so the result measures this particular use of history. It is not a ceiling for a reader trained to process conversations.

| Reference type | Primary | Reserve | Combined |
| --- | ---: | ---: | ---: |
| Yes or no | 50 | 51 | 101 |
| Normalized alias present in the story | 178 | 182 | 360 |
| Other | 18 | 21 | 39 |

These are reference-label counts. The alias-present test does not establish that the matching span answers the question, and the other group can include valid paraphrases.

Brown et al. report **81.5 F1 zero-shot and 85.0 F1 few-shot** for GPT-3 on CoQA development. Relative to those published numbers, combined live chat scored **65.91 and 69.41 F1 points lower** respectively. The direct reader scored **61.36 points below** the published zero-shot number, and the teacher-forced reader scored **69.48 points below** it. These are arithmetic gaps across different evaluation conditions. GPT-3 used a 175-billion-parameter generative model and the reported development evaluation, while this run used 32 sampled conversations with the released extractive reader and chat host. GPT-3's CoQA prompt includes earlier reference answers even though the current answer is held out. Live chat here gets its own prior replies. The teacher-forced variant supplies limited earlier references to an extractor and restricts answer evidence to the original story. [Brown et al., Table 3.7, Figure 3.7 and Figure G.18](https://arxiv.org/pdf/2005.14165).

Released passage model ZIP SHA-256 `b90c69ef2a9253dfa546636232077f05acc0e3d82989e60fa4a1336b0abd0413`.
