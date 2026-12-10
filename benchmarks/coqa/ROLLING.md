# Rolling conversational evaluation

Use the public Stanford CoQA v1.0 development file (SHA-256 in run.mjs). It contains 500 conversations and 7,983 questions. Keep the 32 conversations of the earlier two panels out of the draw. Order the remaining conversation IDs by SHA-256 of the random seed in rounds.json, a slash and the ID. Take complete successive conversations until each batch contains at least 256 turns. The manifest fixes the order before examining new predictions. Each conversation belongs to at most one batch. The unused tail remains recorded. Shared development data may have been used in other research.

Use the odd batch in a pair for diagnosis. Choose one mechanism from aggregate errors, preserve its baseline and freeze its candidate version. Then run both versions on the next batch without changing either. Report the distribution of gains, losses, unchanged answers, and unresolved turns across complete conversations. Opening a confirmation batch spends it for future development. Continue with the next pair; never recycle a difficult question as an inference rule.

The main automatic measures are CoQA's leave-one-human-reference-out exact match and token F1 on the final visible answer. A separate semantic assessment receives the passage, the conversation, the candidate answers and human reference variants in batches. It receives no tool trace or model identity. Accept supported paraphrases, equivalent numbers and justified alternative expressions. Mark partial, contradicted, unsupported and genuinely ambiguous cases separately. Report the judge and check it against independent controls. Keep uncertain verdicts visible. Inspect the symbolic trace afterwards to locate a cause. The test harness stores evaluation artifacts outside the Pages distribution.

Run a fixed release using `node benchmarks/coqa/run.mjs --host <clean-host> --revision <full-commit> --round 1 --jobs 8 --output /tmp/coqa-score.json --predictions /tmp/coqa-predictions.json`. Use `--source` with the pinned public file to reuse a local download. The predictions file is local input to the semantic review and includes the visible answers.

## Round 1

Release `9d05fc4` answered 265 turns from 16 complete conversations. Official exact match was 16.04 and token F1 was 18.27. First turns scored 18.53 F1 and subsequent turns 18.26. The chat showed a verified extracted span 59 times. In 206 turns it stopped or asked for clarification without an answer.

| Final visible answer | Count |
| --- | ---: |
| Acceptable and matched at least one normalized human reference | 44 |
| Acceptable alternative outside all normalized references | 5 |
| Plausible but wrong | 10 |
| Obviously wrong | 0 |
| No substantive answer | 206 |
| Indeterminate | 0 |
| Total | 265 |

The local Qwen4-35B-A3B Q4_K_M judge received two conversations per request, the source passage, visible answers and human reference variants. Eight inference requests covered all 265 turns. The same three simple controls in each batch checked equivalent units, a plausible wrong entity and an impossible answer type. It passed all 24 control checks. Easy repeated controls cannot establish general judge accuracy. A second assistant review checked all 16 non-exact replies the judge marked acceptable or plausibly wrong. It relabeled an ambiguous fragment giving two time references and a refusal on an answerable turn. Five non-exact alternatives remained acceptable. This gives 49/265 semantically acceptable responses (18.49%). Matching any annotator differs from official CoQA leave-one-out exact match.

Of the 206 unanswered turns, 112 stopped at the answer extractor, 93 produced a general request to clarify the passage, and one requested a named subject. In 109 of the 112 extractor stops a normalized nonpolar answer alias appears somewhere in the passage. This is an upper bound for extractive recovery. An alias can appear in an unrelated sentence. The counts prioritize improving source reading and contextual resolution.

[Official scores](results/round-01-official.json) · [Per-turn automatic grades and second-review changes](results/round-01-semantic.json.gz)
