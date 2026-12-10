# What limits the chat

The release goal is useful English conversation with a symbolic planning and execution trace. A new skill or a larger knowledge pack earns priority according to how many real failures it can plausibly recover. Compare the complete chat before and after a change. Keep the same budget, measure wrong answers and unwanted writes, and report the result on disjoint conversations as well as known regressions.

## Where the largest losses are

| Priority | Observation | What the evidence supports | Next experiment |
| --- | --- | --- | --- |
| 1. Answer conversational questions from supplied evidence | Over 500 CoQA turns the live chat scored 15.59 token F1. The same extractor with the gold passage and just the current question scored 20.14. Later live turns scored 13.92. Reference categories included 101 yes/no turns, 360 with a normalized answer in the passage, and 39 others. | The source is already present. Better routing alone leaves a large gap. The local model selects spans, while conversation also needs entity tracking, answer types, and the relation asked about. Giving the extractor previous reference replies in an untrained concatenation format reduced F1 to 12.02. This experiment cannot apportion all failures between reference resolution, model training and confidence thresholds. | Learn a source-grounded question and evidence representation from independent prose and conversations. Evaluate follow-up resolution, span selection, polarity answers and abstention separately, then check complete dialogues without gold feedback. |
| 2. Retrieve a relevant passage for open-domain questions | In the separate 128-question diagnostic, a reference alias occurred somewhere in the Simple Wikipedia leads for 103 questions and in the ten retrieved passages for 53. On all 3,610 NQ development questions, only 77 of the 516 emitted verified spans matched a reference exactly. | Some information is absent. Much of the available text fails to reach the reader, or the selected sentence expresses the wrong relation. A literal citation verifies provenance and offsets. Answer correctness needs its own check. | Compare retrieval on independently authored or generated relation-preserving paraphrases with hard same-entity decoys. Measure correct source, answer and abstention before increasing the corpus size. |
| 3. Preserve intent through formalization and grounding | On two 256-question SQuAD samples the chat scored 59.50 and 64.64 F1, while the same direct reader scored 75.51 and 80.33. Source-bound recovery already reduced unresolved turns from 88 to 57 in the first sample. Both language readers lost the operator in the reported arithmetic follow-up. | A complete utterance can retain the necessary evidence in syntax and original wording even when the semantic goal loses a relation or inherits an irrelevant argument. Input validation can prevent side effects without producing an answer. | Recover only where the complete utterance, syntax, active source and typed tool contract agree. Preserve examples before the repair and measure different wordings and mixed-intent controls. |

These measurements use different cohorts and metrics. Their gaps cannot be added. The historical GPT-3 175B zero-shot references are 81.5 F1 on CoQA, 59.5 F1 on SQuAD 2.0 and 14.6% exact match on Natural Questions. GPT-3’s CoQA prompt included previous reference answers. The live workbench follows its own replies. The SQuAD reader was previously fine-tuned on SQuAD training data, and the local NQ evaluation uses development questions. [GPT-3 paper](https://arxiv.org/pdf/2005.14165) · [CoQA diagnostic](benchmarks/coqa/diagnostic/README.md) · [retrieval diagnostic](benchmarks/evidence/RESULTS.md) · [reading results](benchmarks/reading/README.md)

## Keeping evaluation independent

- Keep evaluation prompts, answer keys and recorded failures in test and diagnostic data. Exclude them from runtime routing rules, inference knowledge, model fitting and synthetic training prompts. A regression fixture can reproduce a reported failure and its expected outcome.
- Develop rules from linguistic and tool contracts. Include unseen names, values, operand order, context switches, contrary evidence, and requests that should produce no call. A repair motivated by a disclosed error needs a separate test panel for any generalization claim.
- Keep benchmark question/answer archives outside the public chat. Previous NQ releases included a training-question lookup and checked for exact overlap. All 77 correct open-domain answers on the two archived releases came from verified encyclopedia passages. Any future embedded knowledge should identify its independent source.
- Freeze the metric and split before opening an experimental evaluation. Use independent training or calibration sources, group related examples by conversation, article or problem family, retain an untouched panel and label replays. Data lineage and possible overlap with pretrained models remain part of the report.

## What has changed so far

The latest complete NQ replay retained 77/3,610 exact matches and removed all 62 registered writes, seven runtime errors and thirteen invalid-input dispositions. That improved behavior without raising answer accuracy. The larger premise ranker improved independent bounded-proof solves from 226 to 244 of 288 at a 12-premise budget. That capability is available in the proof workspace; the dialogue gap above remains a separate engineering target. [NQ release comparison](benchmarks/classic/shipped-results.md) · [routing audit](fails/nq-runtime-audit.md) · [graph experiment](https://github.com/ml-circuits-research/goal-to-tool/tree/main/skills/intuition-graph)

## Knowledge available to the chat

The packaged build contains **72,738 SOP Lang wires** after counting identical SOP files once. A wire is one named SOP declaration. The language reader contributes 35,791 wires of schemas, lexical knowledge and grammar. Another 36,947 describe the agent, tools, skills, factual data, proof example and model metadata. Expanded packaging repeats some whole files for independently loadable components. Run `node scripts/count-knowledge.mjs` to reproduce the inventory from the shipped archives.

| Source | Available in the chat | Representation |
| --- | ---: | --- |
| Geography and chemistry | 3,486 country records, 826 element records and 55 aliases | 4,367 factual declarations plus field wires |
| Animal, shape and colour worlds | 398 entities, 23 typed attributes, 3,021 values | 2,483 fact wires, each of which can carry multiple values |
| Princeton WordNet 3.1 | 11,619 headwords and 29,520 senses | Compressed lexical data |
| Simple English Wikipedia | 241,787 article leads | Source-attributed text retrieved from compressed shards |

This gives **6,850 factual declarations** across the two structured fact packs. Capability, schema, alias metadata and field wires serve different purposes. Counting all wires as independent pieces of world knowledge would overstate coverage. Source knowledge enters by dataset or schema projection. Search and planning bind a user's question to that knowledge at runtime.

The pinned upstream catalog contains 43 knowledge worlds with 426,745 shard wires, including **417,018 wires across 37 `k.*` worlds**. The chat currently loads selected properties from three worlds plus a separate WordNet import. The inventory above counts only data packaged for inference. [Upstream catalog](https://github.com/ml-circuits-research/sop-knowledge-worlds/blob/3b2deebd85aa6ca070b7dc2ce94ff775fc891658/docs/worlds/index.json)

## Recent checks

- The reported arithmetic exchange exposed loss of an operator during grounding. The complete expression now supplies the operands and operator under a typed arithmetic grammar, even if the reader omits a goal. Both readers went from 1/8 to 8/8 on the frozen replay and controls. This measures a specific repair. [Original failure](fails/conversational-arithmetic.json) · [Replay](tests/fixtures/arithmetic-variants.json)
- An independent 32-case encyclopedia retrieval experiment kept the correct source and relation first in 20 cases and in the top ten in 29. A change that helped on development exchanged one held-out gain for one loss. The deployed retriever was retained. [Independent evaluation](https://github.com/ml-circuits-research/goal-to-tool/tree/91db28a/skills/passage-retrieval-eval)
- The chat now displays per-turn elapsed time and provides **Copy conversation**. Three fresh browser sessions recorded zero network requests for subsequent arithmetic turns. The first arithmetic turn transferred about 94 MB. [Latency measurements](benchmarks/latency/README.md)
