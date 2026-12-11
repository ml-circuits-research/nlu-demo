# SG fragments: generic query-root transfer and review evidence

**The generic projector with the existing learned methods verifies 40/40 new
requests across all five source contrasts.** The legacy selected projector and
the generic atoms-only control each verify 0/40. There are 200 episodes per arm
and zero false-verified replies or exceptions. The study isolates SG projection;
production chat, natural-language reading and public QA scores are unchanged.

| Measurement | Legacy selected projector | Generic atoms only | Generic atoms + learned methods |
| --- | ---: | ---: | ---: |
| Robust requests | 0/40 | 0/40 | 40/40 |
| Verified episodes | 0/200 | 0/200 | 200/200 |
| Open projection episodes | 200 | 200 | 0 |
| Actual tool calls | 0 | 0 | 2,600 |
| Cumulative native expansions | 0 | 0 | 1,815,600 |
| Median projection time | 0.196 ms | 3.327 ms | 3.654 ms |
| Median native time | not submitted | not submitted | 156.46 ms |

## What this fixes

The previous implementation accepted only a comparison root and rejected even
valid set/count roots with applicable learned methods. The portable projector
now matches typed interfaces at any supported query node. Atomic semantics
come from checked SOP, and typed effect/operand links from installed tool
contracts. No JavaScript branch chooses a method by the query concept.

The new composition is count(intersection(constrained group A, constrained
group B)). It applies the unchanged learned set method twice, a declared atomic
intersection, then the unchanged learned canonicalize-and-count method at the
root. All 18 original slots are accounted for. Thirteen real calls produce
validated source observations and intermediate values, with replanning between
observations. The solver receives source/revision context; source rows remain
with the tool adapters and independent evaluator.

The two groups deliberately use a compatible class and different thresholds.
The finite worlds include shared members, class-only and separate threshold-only
distractors, and an empty contrast. Every unchanged request has at least three
different expected counts across its five variants. The independent oracle
interprets the actual original SG graph, rather than matching a reference plan.

All arms retain 20-call/cost-20 limits, 2,048 expansions per planning invocation,
64 solutions and depth 32. Every successful episode costs 13 and consumes
9,078 cumulative expansions, with maximum 2,048 in one invocation. The controls
are projection failures, not native search or missing-data failures. This is
not a speed comparison at equal consumed aggregate compute.

## Current review artifacts

- [Frozen originals with source and catalog digests](schema-learning-v5/frozen.sop).
- [Declared atomic semantics](schema-learning-v5/atomic.sop) and [atomic schema](schema-learning-v5/atomic-schema.sop).
- [All 600 arm outcomes, diagnostics, timings, proofs and receipts](schema-learning-v5/outcomes.sop).
- [Case/outcome schema](schema-learning-v5/fragment-root-schema.sop).
- [Unchanged learned methods](schema-learning-v4/selected.sop).
- [Short report and reproduction commands](https://github.com/ml-circuits-research/goal-to-tool/blob/main/docs/learning/baseline.md).
- [Portable runtime and frozen protocol](https://github.com/ml-circuits-research/goal-to-tool/tree/main/skills/learned-obligations/root-projection).

Join `case_id` in outcome records to the corresponding frozen case wire. The
chosen native proof subtrees, scoped receipt facts, original receipt hashes,
terminal values, source revisions and exact pending clauses are retained.
Full plan text and original receipt circuits remain reproducible locally.
These evaluation artifacts are never inference knowledge or fit data.

The protocol was committed as `7b8d8bf`; the primary replay used `12bca1f`.
Shared decoding reproduced the original full fit archive byte for byte. After
measurement, `6911dc9` restricts the harness to explicit source/revision context;
all 600 projections remain byte-identical, including native requests and catalog
extensions. Neither outcomes nor primary timings were replaced.

Root independently evaluated all 200 original cases, joined all 600 arm records
and validated 2,600 typed receipt/proof links, source scope, invocation caps and
terminal counts. The full suite recorded 1,060 passes, 11 optional skips and
zero failures. Seven focused final controls and upstream artifact checks pass.

## Remaining review boundaries

This is one new composition family over a complete finite source, not a broad
chat benchmark. The native interface requires source/revision/job/value facts
and explicit derived input links. Scalar-reference read chains, arbitrary
guards, incomplete-attribute semantics and ambiguous applicable methods remain
unsupported. Unknown clauses and type conflicts stay pending. Portable import
is checked with Node builtins denied; no browser build was run.

The ordinary chat session pins its catalog before per-turn projection. Safely
integrating generated per-request rules still requires a session/catalog
bridge. The production conversational catalog and ReAct protocol are unchanged.
The active selected library also does not automatically restore omitted methods;
the full archive is preserved. An audit found no alternative source dependency
among its current equivalent set/count methods, so restoring them would not
repair a missing observation.

The previous decimal-checker dependency has been resolved by published upstream
support. Cross-repository validation and the root/compression artifact checks
pass against checker source extracted from published commit
`017c3e10c6ebb3b1f301b9d5e5162bd216357362`; reader/model pins are unchanged.

## Previous studies remain intact

- V3: [frozen inputs](schema-learning-v3/frozen.sop), [archive](schema-learning-v3/library.sop),
  [negative outcomes](schema-learning-v3/outcomes.sop). Both arms remain 0/40.
- V4: [fresh inputs](schema-learning-v4/frozen.sop), [selected methods](schema-learning-v4/selected.sop),
  [600 outcomes](schema-learning-v4/outcomes.sop), [budget audit](schema-learning-v4/budget-audit.sop).
  Its selected arm remains 40/40; its controls remain 0/40.
- [Original v3 failure review](https://github.com/ml-circuits-research/nlu-demo/blob/3627681/fail-proposal/schema-learning-experiment-review.md)
  and [v4 selection review](https://github.com/ml-circuits-research/nlu-demo/blob/6793cb2/fail-proposal/schema-learning-experiment-review.md)
  preserve the earlier diagnoses and limitations. The panels differ; their raw
  scores and timings must not be treated as one longitudinal benchmark.
