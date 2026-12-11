# SG fragment learning: result and failure review

**The first frozen experiment is negative: 0/40 requests solved robustly in
both arms.** Each request has five source contrasts, giving 200 episodes per
arm. These are synthetic SG-to-obligation/search cases, not newly identified
natural-language reader failures.

| Outcome | Baseline | Learned library |
| --- | ---: | ---: |
| Verified on all five source contrasts | 0/40 | 0/40 |
| Verified / false verified episodes | 0 / 0 | 0 / 0 |
| Projection left open | 200 | 0 |
| Native search budget exhausted | 0 | 200 |
| Actual tool calls | 0 | 0 |
| Total regression expansions | 400 | 409,600 |

The learner found 12 set programs and 46 count programs after 2,438 native
training executions. The complete 58-template library was retained for the
frozen comparison. Each test request expanded 116 fragment applications into
794 native rules, then used all 2,048 permitted expansions without invoking a
tool. No source miss was observed. Redundant methods and eager alternative
expansion are the leading search explanation, not independently isolated causes.

## Committed review material

- [Frozen protocol and all 200 original SG/source cases](schema-learning-v3/frozen.sop).
- [Fitted SOP library](schema-learning-v3/library.sop).
- [Case outcomes and failure records](schema-learning-v3/outcomes.sop).
- [Artifact schema](schema-learning-v3/schema.sop).
- [Short report and reproduction command](https://github.com/ml-circuits-research/goal-to-tool/blob/main/docs/learning/baseline.md).
- [Implementation and controls](https://github.com/ml-circuits-research/goal-to-tool/tree/main/skills/learned-obligations).

Join `outcome.caseId` to the corresponding frozen `case` wire. The original SG,
source variant and catalog checksum are retained. Fragment verification records
refer to pattern IDs in the fitted library. Proposed/applied fragment expansions
are distinct from executed tool calls. No complete native proof exists for a
budget exit; empty proof records must not be interpreted as successful plans.
Full local traces remain reproducible outside repositories rather than adding
the 66 MB raw JSON export to Git. These artifacts are evaluation-only and are
never loaded as inference knowledge or fit examples.

The source/catalog freeze was committed as toolkit `0c6d63c` before training.
Its canonical SOP checksum is
`bb4415bb98393770353a92601ac0e79d32c1166d070a44f24fe71c7f3e3f23f7`.
Library checksum:
`8a472944627b260b765b293329bc1a1ed51fb9e33071db94adfb874dde8ce664`.
Implementation and evidence were committed as toolkit `700386a` and `ae27315`.
Case-evidence checksum:
`0d374fb8f89caf92bed7dc8465e309fece5c06e751ebb8f6d0258ae598a9663f`.
The algorithm, cap and library were not tuned against these held-out outcomes.
The full suite has 1,047 passing tests, 11 optional skips and no failures;
the export-only update passes five focused controls and upstream schema checks.
Root independently checked all 200 joins and the mirrored artifact checksums.

## What reviewers should examine

1. **Library redundancy and native branching.** The grammar retains syntactically
   different intersection orders and repeated set normalization. Check how these
   become native alternatives and repeated subexpressions. There is no measured
   benefit from keeping all methods eagerly available.
2. **Projection versus search.** Without fragments, the shared experimental
   interface cannot lower the count/group subgraphs. The existing compositor
   returns IRs for all 40 requests but leaves every node unresolved; the temporal
   projector emits no request. The learned arm lowers the SG, then fails in search.
   Neither result establishes an end-to-end chat improvement.
3. **Learned boundaries.** The count fragment canonicalizes a typed child set
   and counts it. The child SG remains a separate obligation with its conditions.
   Check slot conservation, source/revision bindings and whether the abstraction
   is valid beyond the declared finite set vocabulary.
4. **Evidence limits.** There is one held-out composition family with 40
   parameterized requests, not 40 structural families. Mining covers expression
   trees, not arbitrary shared DAGs. Atomic semantics and the outer comparator
   are declared. Authored one-template controls demonstrate feasibility but are
   excluded from the learned comparison.

## Review corrections retained

The first pre-fit draft counted ten requests across five source revisions as
50 distinct requests. Review rejected it and froze 40 distinct requests, each
with five contrasts, before fit. The first fit also compared boxed SOP lists
with raw evaluator arrays, falsely rejecting all set candidates; a real native
five-operation control exposed that decoding error before held-out execution.
Neither is reported as a learning failure.

The earlier [extended proposal](goal-to-tool-schema-learning-proposals.md)
remains reference material. No neural model, corpus import, NLU/storage/ReAct
change or GPT-2 campaign was added. A follow-up should freeze a fit-selected
compression strategy and new structural holdout before measuring it; selected
replays must not replace this negative result.
