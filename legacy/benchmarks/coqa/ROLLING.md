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

## First transfer to a disjoint batch

The frozen candidate rereads an eligible supplied passage when the initial extraction finds no supported answer. Agreement between focused windows can produce a span for the same independent verifier. This experiment tested a bounded reader strategy. Its internal model calls are distinct from symbolic tool invocations.

Round 1 gained four exact answers. The frozen candidate then encountered the next 17 conversations, covering 257 turns. Each arm kept its own conversation history. The baseline and candidate used the same questions, stories, initial reader and verification criteria. The judge received two conversations per call, except for the final single conversation.

| Round 2 result | Baseline | Candidate |
| --- | ---: | ---: |
| Official CoQA exact match | 15.27 | 17.22 |
| Official CoQA token F1 | 18.13 | 20.27 |
| Acceptable and matched a normalized reference | 40 | 45 |
| Acceptable alternative outside normalized references | 12 | 12 |
| Plausible but wrong | 12 | 14 |
| Obviously wrong | 1 | 1 |
| No substantive answer | 192 | 185 |
| Indeterminate | 0 | 0 |
| Total turns | 257 | 257 |

The candidate changed seven previously unanswered turns. Five became correct, one omitted a required part of the answer, and one answered who was asked rather than what was asked. Both the second review of these seven and the local judge classified the latter two as plausible but wrong. The other 250 visible replies and their automatic semantic grades stayed unchanged. Net acceptable answers increased from 52/257 to 57/257. The two new wrong replies remain included in the error count. The local judge passed its 27 repeated calibration checks in each arm. This is a single transfer panel and a tested candidate result.

[Baseline official scores](results/round-02-official-baseline.json) · [Candidate official scores](results/round-02-official-candidate.json) · [Baseline semantic grades](results/round-02-baseline-semantic.json.gz) · [Candidate semantic grades](results/round-02-candidate-semantic.json.gz)

The released chat at `8d0ebc3` reproduced all 257 candidate final texts byte for byte. It actually invoked 182 source searches, 182 initial extractions, 117 focused fallback operations and 72 verifications. The model needed 34 focused inference calls; a fallback operation can immediately abstain. The original release ran 429 registered calls and the new release ran 553. A separate smoke test used the public Pages UI in Chromium and observed an initial extraction miss, the focused read, and a successful verified answer. [Deployed replay](results/round-02-native-verified.json)

## Round 3 diagnostic

The following disjoint draw contains 265 more turns in 16 whole conversations. The released focused-reading chat achieved 16.04 official exact match, 19.32 F1 and 64 verified spans. The batched semantic judge counted 43 acceptable normalized matches, 13 acceptable alternatives, eight plausible errors and 201 unanswered. Those labels are automated. This cohort is available for diagnosis; round 4 remains reserved for the next frozen intervention. [Official scores](results/round-03-official.json) · [Semantic grades](results/round-03-semantic.json.gz)

## Constructive partial replies

Release `3791136` changed the wording of the 185 unanswered turns on round 2. It preserved all 72 verified answers and all 553 registered calls. Exact match remained 17.22; displayed-answer token F1 moved from 20.27 to 20.75. The two renderings had the same 57 acceptable answers. The F1 difference measures word overlap in the more informative progress messages, and earns no additional answer credit. The local judge changed one grade between two wrong-answer categories on an identical reply. Review retained the original obvious-error label because the question asked for a duration and the reply described success. The reviewed counts remain 45 reference matches, 12 acceptable alternatives, 14 plausible errors, one obvious error and 185 unanswered. [Official scores](results/round-02-progress-replies.json) · [Semantic grades and review](results/round-02-progress-semantic.json.gz)
