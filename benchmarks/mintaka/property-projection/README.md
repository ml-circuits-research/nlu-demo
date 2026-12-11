# Semantic property admission diagnostic

This diagnostic reuses the two frozen 225-question Mintaka panels described in the parent directory. Both original rVSS and brainVSS readers were independently previewed for all 450 questions. No annotated entity, reference answer, source lookup, dialogue history or recovery reading entered the preview. A single complete reading was passed to the provider-independent property and comparison projectors. The same cached circuits were then passed to the frozen shared-matcher implementation. Source readers remain the packaged `ed585ec` assets.

[Admission counts and exact implementation revisions](admission.json) and [original circuit shape aggregates](shapes.json) are diagnostics, not final-answer scores. The raw circuit archive remains outside inference knowledge. The reprojector supplies placeholder text because this projector uses it only as an input envelope, never to interpret its words.

| Either original reader admits the request | First 225 | Second 225 |
| --- | ---: | ---: |
| Named property, before and after | 5 | 3 |
| Pairwise comparison, before and after | 3 | 0 |
| Binary extreme selection, before and after | 0 | 0 |

The shared semantic matcher and scoped property contracts improve accounting of constraints in supported families. They did **not** increase admission on these panels. Generated component tests cannot be substituted for this result. A larger source cannot answer a circuit that never reaches a source provider, and a stronger plan ranker cannot rank a missing candidate.

The most frequent complete primary-reader root shapes are nominal queries containing nested `property` references and event queries containing `agent` and `theme` references. Many have additional temporal, class, quantity or comparison constraints. A general relational interpretation must preserve those constraints, establish intermediate identities from actual observations, and expose set/filter/projection obligations to the planner. Adding isolated event-to-field interpretations alone is insufficient. Circuit validity does not establish faithfulness to the English request; that is a separate assessment.

The complete 225-question ordinary Node replay checked the reader cascade, existing recovery, source calls and final rendering with the existing graph and passage sources. **All 225 final replies and citation arrays were unchanged** from the previous comparison arm. Reusing its exact same-question final-meaning labels yields 13 acceptable, one useful partial, five plausibly wrong and 206 unanswered. Nineteen turns had citations; a citation alone does not establish correctness. The full RDF release was still building and was not installed in this run. [Exact replay provenance and result](node-replay.json)

Reproduce with frozen local checkouts of the candidate host/toolkit from the result file:

```sh
SOP_WIKIDATA5M_SQLITE=/path/to/graph.sqlite \
SOP_PASSAGE_TITLE_INDEX_DIR=/path/to/title-index \
SOP_TYPED_COMPARISONS=1 \
taskset -c 12,13,14 node HOST/benchmarks/receipt-continuation/run.mjs \
  PANEL/input.json HOST TOOLKIT OUTPUT.json 3 tolerant graph-evidence
```

The original English requests enter inference, with no annotated entities or reference answers. Grade reuse occurs only afterwards. This replay establishes retained behavior and no public quality gain; it does not establish the new contracts' coverage on fresh English requests. The same-affinity baseline replay also retained all 225 replies and citations. With three workers pinned to the same CPUs under the active RDF build, mean per-turn times were 4,435 ms for the old implementation and 4,533 ms for the candidate (median 4,200 and 4,280 ms). One sequential pair is descriptive; it does not establish a speedup or a stable regression. The earlier unmatched mean of 2,278 ms cannot be attributed to a code change. Identical replies required no repeated LLM judging.
