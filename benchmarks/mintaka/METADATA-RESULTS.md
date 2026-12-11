# Metadata-guided investigation: public transfer

The sixth panel contains 225 original English Mintaka questions, 25 per complexity type, excluding all 1,125 question IDs used previously. All candidate code was frozen before inspecting these questions or outputs. The investigation runs within the original native property goal; it does not submit a host-selected replacement task. [Protocol](METADATA-PROTOCOL.md) · [Selection](metadata-selection.json) · [Exact revisions, assets and per-complexity counts](metadata.json)

| Final meaning, all 225 turns | Earlier baseline | New runtime, metadata off | Lexical metadata | Semantic metadata | GPT-2 XL Q8_0 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Acceptable | 16 | 16 | 16 | 16 | 45 |
| Useful partial | 1 | 2 | 2 | 3 | 2 |
| Plausibly wrong | 7 | 7 | 7 | 7 | 151 |
| Obviously wrong | 0 | 0 | 0 | 0 | 20 |
| Unanswered | 201 | 200 | 200 | 199 | 5 |
| Uncertain | 0 | 0 | 0 | 0 | 2 |

There is no additional complete answer. Dense retrieval supplied two new useful source-member partials against the earlier baseline. A separate one-operand comparison partial appeared in the continuation and lexical runs, but not the dense run. Budget-sensitive differences remain possible; do not attribute every final difference to the retriever. No previously acceptable answer was lost, and no Node arm raised a runtime exception. This is modest partial progress, not GPT-2 parity.

## What changed and what actually executed

The new runtime corrects ordinary native passage-read misses that previously stopped an execution. The metadata-disabled control separates that correction from the added full property vocabulary and native investigation. Lexical and dense arms share the same new runtime, knowledge, source capability inventory and budgets. The dense arm additionally uses the pinned quantized MiniLM encoder and vector index. Strict mode rejects speculative discovery; checked providers can satisfy the original goal before any metadata tool runs.

| Checked trace indicator | Lexical | Semantic |
| --- | ---: | ---: |
| Turns reaching metadata | 30 | 30 |
| Metadata calls | 32 | 32 |
| Offered hypotheses | 58 | 62 |
| Distinct attempted predicates | 13 | 20 |
| Turns with an actual source probe | 27 | 29 |
| Checked source-probe operations | 52 | 54 |
| Scoped row-miss operations | 45 | 44 |
| Related-value operations | 3 | 6 |
| Cutoff operations with recorded values | 1 | 1 |
| Identity-not-found operations | 2 | 2 |
| Ambiguous-identity operations | 1 | 1 |
| Final replies citing actual probe edges | 1 | 4 |

All metadata/probe receipts matched the same native `(input, entity, field)` scope as their wanted fact. The audit checked actual accepted SOP receipts rather than merely seeing a handler name. Row-miss operations do not prove missing knowledge: the proposed predicate or its direction may be wrong. Both arms had row misses on 21 distinct turns. Counters overlap and do not form an exclusive causal decomposition. [Full trace counters](metadata-causal-audit.json) · [Reusable audit script](../diagnostics/metadata-coverage-audit.mjs)

Two hundred turns had exactly one schema-valid archived original semantic circuit. This establishes schema validity, not semantic correctness. Only 30 fitted this new investigation's supported shapes: 14 counts, five nominal property/value requests and 11 participant-role queries, including seven relative descriptions. Many other turns used existing tools. The metadata route's absence is not by itself a formalization or planner failure.

On those 30 goals, outstanding roles included tense on 23, requested class on 22, count on 14, property on 12 and time on three, with overlap. Source values did not establish those remaining criteria. An award-category list does not determine award-event multiplicity, and performer edges do not identify drummers. More factual rows and more citations are insufficient to claim the requested result.

## Remaining composition gap

Every complexity group contains 25 questions. Complete acceptable answers were:

| Complexity | Our semantic arm | GPT-2 XL |
| --- | ---: | ---: |
| Generic | 10 | 6 |
| Ordinal | 4 | 3 |
| Count | 1 | 3 |
| Superlative | 1 | 3 |
| Comparative | 0 | 11 |
| Difference | 0 | 2 |
| Intersection | 0 | 6 |
| Multihop | 0 | 2 |
| Yes/no | 0 | 9 |

This small balanced panel shows a much wider gap outside straightforward factual questions. It does not isolate how much comes from missing data, incorrect readings, missing intermediate operators or weak source-to-goal mappings. The next work needs typed literal/set evidence and composable scope conditions, not a larger claim based on metadata retrieval accuracy.

## Official metrics and review

| Unmodified upstream text metric | Baseline | Continuation | Lexical | Semantic | GPT-2 XL |
| --- | ---: | ---: | ---: | ---: | ---: |
| Text EM / Hits@1 | 8.44% | 8.44% | 7.56% | 7.56% | 11.56% |
| Token F1 | 6.47% | 6.47% | 6.44% | 6.44% | 8.06% |

Upstream text EM searches for the reference token sequence inside the output. The two lost EM points were previously earned by unanswered source-title notices containing a reference numeral or title. Removing those notices loses metric credit without losing an acceptable answer. Preserve the official numbers and their implementation meaning rather than interpreting them as independently adjudicated success.

The local common-rubric judge graded 450 baseline/GPT-2 replies in 15 batches, then 40 distinct changed question/text/citation versions in two batches. These represent 43 changed arm replies. All three controls passed in every batch. Root reviewed all 73 baseline/GPT-2 replies initially labeled acceptable or partial, all eight baseline replies labeled wrong, and every changed reply. GPT-2 machine-wrong replies were not exhaustively independently adjudicated.

A source-dated population was accepted against an older undated reference. The useful one-operand comparison and one additional correct set-member reply received explicit partial-credit overrides. Eight GPT-2 replies contained materially false added dates, durations, areas, totals or set members and were downgraded. Two questions remain uncertain because the event year or succession ordinal is underspecified. An abbreviated shared family name was accepted in its role context; incoherent filler was distinguished from a materially false factual addition. These are limited review decisions, not an independently verified complete answer key.

All arms received only original questions, with fixed runtime readers and existing graph/passages/title index. The full RDF source and later positive-source adapter were absent. GPT-2 retained the earlier greedy 48-token setup. Timings are descriptive because source conversion and other runs overlapped. [Raw baseline judge](metadata-base-judge.json) · [Changed-reply judge](metadata-changed-judge.json) · [Review decisions and sources](metadata-review-overrides.json) · [Every final reply](metadata-final-replies.jsonl)
