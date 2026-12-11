# SG fragment learning: selection result and review evidence

**The fit-selected library solves 40/40 new requests across all five source
contrasts.** The no-library and full-library arms each solve 0/40. There are
200 episodes per arm and zero false-verified outcomes or exceptions. This is
one controlled SG composition family, with no language reader or chat-score
claim. The previous negative result remains unchanged.

| Measurement | No library | All 58 methods | Two selected methods |
| --- | ---: | ---: | ---: |
| Robust requests | 0/40 | 0/40 | 40/40 |
| Verified episodes | 0/200 | 0/200 | 200/200 |
| Open projection episodes | 200 | 0 | 0 |
| Terminal planning-budget stops | 0 | 200 | 0 |
| Compiler applications per case | 0 | 116 | 4 |
| Native rules per case | 2 | 794 | 14 |
| Actual tool calls, total | 0 | 0 | 3,000 |
| Cumulative regression expansions | 400 | 409,600 | 1,977,200 |
| Median native runtime | 3.99 ms | 39.39 ms | 195.16 ms |

## What changed and what the budget means

The learner and all 58 verified programs are unchanged. The selector groups by
exact typed SG interface, literal conditions, output type and typed frontier.
It picks minimum declared cost, then operation count, then canonical structural
order. Neither answers, provider IDs, concrete parameters nor proof counts rank
the methods. The active library contains one five-operation set expression and
one two-operation count expression. The archived alternatives remain available
for review; the active arm does not automatically restore them after a miss.

The selected methods compose before native search. Each count operand obtains
actual relation, class and threshold observations, intersects them, canonicalizes
the set and counts. A final tool compares the two observed counts. Replanning
occurs between accepted observations. Compiler applications are not executions;
per-case evidence retains both separately.

All arms use 20-call/cost-20 caps and 2,048 expansions **per planning invocation**,
with 64 solutions and depth 32. Each selected episode costs 15, uses 15 calls
and consumes 9,886 cumulative expansions. Its largest invocation reaches 2,048.
The successful arm uses more total work and time than the failed full-library
arm. This is a completion gain under identical configured limits, not a
speedup or a comparison at identical consumed aggregate compute. The budget
instrumentation is a separate replay and does not replace primary timings.

## Current committed evidence

- [Frozen 40 requests and 200 source cases](schema-learning-v4/frozen.sop).
- [Selected library](schema-learning-v4/selected.sop); the [complete fit archive](schema-learning-v3/library.sop) is unchanged.
- [All 600 arm outcomes, answers, timings, chosen proofs and receipt facts](schema-learning-v4/outcomes.sop).
- [Independent per-case budget audit](schema-learning-v4/budget-audit.sop).
- [Outcome and budget schema](schema-learning-v4/schema.sop).
- [Short report and reproduction commands](https://github.com/ml-circuits-research/goal-to-tool/blob/main/docs/learning/baseline.md).
- [Preregistered protocol and code](https://github.com/ml-circuits-research/goal-to-tool/tree/main/skills/learned-obligations/compression).

Join `case_id` in outcomes and audits to frozen case IDs. Successful records
include the native terminal fact, selected-call proof subtrees, scoped receipt
facts, operation IDs and hashes of the full receipt bytes. Full original
observation circuits and remaining plan text are recreated by the runner.
Raw local traces are not added to Git. These are evaluation artifacts and are
never installed in inference knowledge or fit inputs.

Inputs and selection were committed as toolkit `3858b12`, and the runner as
`6bc2aff`, before outcome inspection. Evidence and controls are in `c95a872`.
The frozen input checksum is
`00217d882089b25835ab03a4768910a7356cee14797dcd221711c6b23a09da79`;
the selected library checksum is
`7765f17e8c7ec90e03a1c50118495cf04011aad9fba431d1d4c9f286d09b1c8b`.
No budgets, methods or selectors were tuned against this panel's outcomes.

## Review conclusions and limits

The three-arm comparison isolates active library selection as the change
that makes the finite composition executable. It does not prove universal
semantic equivalence among methods with the same interface. Selection could
lose a useful alternative in another domain. Ordinary compatible provider
choices remain in the native planner.

There is one held-out composition family over 40 parameterizations, absent
from fit, rather than 40 structural families. All 40 requests have at least two
distinct expected outcomes across their unchanged-circuit source contrasts.
The learner mines bounded expression trees with typed SG child frontiers;
shared-DAG abstraction, arbitrary guards, unknown ontologies and production
reader/dialogue integration remain open. Atomic semantics and the outer
comparison are declared. Provider renaming/order, denied providers,
changed/missing reads, altered SG thresholds, operand reversal and an
unconsumed temporal slot have controls. Arbitrary semantic port renaming is
not established.

The full suite records 1,054 passes, 11 optional skips and no failures. Six
focused controls, package checks and upstream artifact checks pass. Root
independently checked all 600 outcomes, 3,000 typed receipt/proof links, 200
budget records and a fresh-source end-to-end control.

## Previous failure remains available

The first frozen experiment remains 0/40 for both arms. Its [inputs](schema-learning-v3/frozen.sop),
[full library](schema-learning-v3/library.sop), [case failures](schema-learning-v3/outcomes.sop)
and [schema](schema-learning-v3/schema.sop) are unchanged. The
[original failure review](https://github.com/ml-circuits-research/nlu-demo/blob/3627681/fail-proposal/schema-learning-experiment-review.md)
preserves its diagnosis and pre-fit corrections. This follow-up uses fresh
requests; selected replays have not replaced the old negative score.
