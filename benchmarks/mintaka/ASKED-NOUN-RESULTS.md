# Queried-noun reader transfer: no gain and two consumer regressions

The tenth disjoint 225-question Mintaka panel produced **22 acceptable replies with the earlier runtime, 22 with the new runtime and old reader, and 20 with the new runtime and opt-in reader**. The matched GPT-2 XL control produced 44. The new reader remains optional. This result does not establish GPT-2 parity. [Protocol](ASKED-NOUN-PROTOCOL.md) · [Selection](asked-noun-selection.json) · [Revisions, assets and metrics](asked-noun.json)

| Reviewed final meaning, 225 turns each | Earlier runtime | New runtime, old reader | New runtime, pinned reader | GPT-2 XL Q8_0 |
| --- | ---: | ---: | ---: | ---: |
| Acceptable | 22 | 22 | 20 | 44 |
| Useful partial | 4 | 4 | 4 | 1 |
| Plausibly wrong | 5 | 5 | 5 | 149 |
| Obviously wrong | 0 | 0 | 0 | 12 |
| Unanswered | 194 | 194 | 196 | 19 |
| Uncertain | 0 | 0 | 0 | 0 |

The new runtime with its existing reader has 9.78% acceptable replies versus 19.56% for this GPT-2 configuration. The pinned reader arm falls to 8.89%. Low error counts do not compensate for the large unanswered fraction. The system is still far from the requested capability.

## What changed

Earlier code is toolkit `33ef75b` / host `f6ac80c`. New code is toolkit `9b1493b` / host `0bb456d`. All three source arms use the same graph, passages, title index, four-component positive RDF source, hypothesis pack, semantic metadata model, composition setting and budgets. The complete five-component import and later nested-investigation work are absent and receive no credit.

The consumer/runtime update changed six final replies, all still unanswered. It corrects attribution of broader RDF source predicates separately from narrower retrieval cues and adds diagnostic detail. Those are useful correctness changes, but **no answer-quality gain** on this panel.

The optional reader is built from upstream `ac5d9a2`, code tree `31966df7e4b1fb8926297bc210c5d059a4b6322d`, with its recorded defaults and unchanged converted neural weights. Its module and four ZIP hashes were checked before replay. It changes selected circuit sets on 23 turns; six turns contain explicit queried nouns. Eight final replies change: six remain unanswered, while two previously acceptable year answers become unanswered. This is the effect of the pinned reader package, not an isolated causal estimate for its `askedwire` flag.

The two losses expose a consumer boundary. A formerly outer year query becomes an event with a referenced `year identity=asked` target. The new reading retains the requested event, subject and modifiers, but existing verified passage consumers admit only independently supported typed-property shapes. Unknown event mappings or additional subject constraints can therefore prevent the old passage path from running. This is not evidence that the new semantic reading is worse. Preserve the strict verifier and add a separately declared, tolerant evidence investigation for unresolved typed requests. Do not restore a per-verb dispatcher or discard scope to regain a score. [Consumer-boundary proposal](../../fail-proposal/queried-noun-consumer-boundary.md)

All 675 neurosymbolic turns completed without runtime exceptions. Each arm has 243 individually schema-valid selected circuits across 225 turns; 18 turns contain multiple separately scoped circuits. The stage-two display joins these with blank lines, so parsing that display as one document would incorrectly report duplicate identifiers. Schema validity does not establish semantic correctness or downstream solvability. [Reading audit](asked-noun-reading-audit.json)

## Official metrics and review limits

| Unmodified upstream text metric | Earlier runtime | New runtime, old reader | New runtime, pinned reader | GPT-2 XL |
| --- | ---: | ---: | ---: | ---: |
| Text EM / Hits@1 | 7.56% | 7.56% | 7.11% | 13.78% |
| Token F1 | 5.84% | 5.84% | 5.39% | 4.28% |

Text EM uses the upstream reference-token sequence containment definition. The higher token F1 does not overturn the lower complete-answer rate. Keep the metrics distinct.

The common local judge graded 450 earlier-runtime/GPT-2 replies in 15 batches and 14 distinct changed replies in one batch. All three calibration controls passed in every batch. Root inspected all 78 initial machine-positive/partial replies, all eight machine-wrong earlier-runtime replies and all 14 changed replies. Machine-wrong GPT-2 replies were not exhaustively independently adjudicated. This is limited review, not a complete independent factual audit. Grades are reused only for same-question identical final text and citation arrays.

Review accepted independently correct alternatives to faulty references, including the tied Super Bowl leaders and the original Stanley Cup award year. It credited a correct intermediate country and a useful count lower bound as partials. False added dates, event details, rankings, depths and award claims were rejected even when a leading name or yes/no matched the reference. An excerpt containing the requested fact can earn credit despite an internally unresolved goal. Snapshot-sensitive entertainment answers are evaluated in the dataset period without a current-world freshness claim. [Review decisions and checked sources](asked-noun-review-overrides.json) · [Raw baseline judge](asked-noun-base-judge.json) · [Raw changed-reply judge](asked-noun-changed-judge.json) · [All 900 final replies](asked-noun-final-replies.jsonl)

The panel excludes all 2,025 preceding question IDs. It is question-disjoint, not entity-disjoint. Inputs, references and case diagnoses remain outside inference knowledge and training; the implementation worker did not receive panel content. Runs use offline Node with three workers per source arm. Timings are descriptive under concurrent judging and other work. Neither fallback-path counts, schema validity nor bounded row misses identify exclusive missing-tool, missing-data or planning-failure percentages.
