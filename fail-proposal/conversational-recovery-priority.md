# Priority: stop conversational non-answer regressions

This is the implementation instruction supplied by the user on 2026-12-11,
recorded in English. It supersedes catalog, ontology and learning expansion.
It requests a minimal repair of the real chat path, not a new architecture.

## Fixed baseline and evidence

Use the actual released inference stack: host `808f245`, toolkit `9ea294d`,
portable NLU `ba24630`, and their immutable built assets. Subsequent paragraph,
Settings and trace-only UI releases do not change this inference baseline.
Preserve the upstream semantic-goal schema. Work in isolated exact snapshots;
do not silently enable the local member-list checkpoint or its new data pack.
That unfinished work is retained locally, not installed in the evaluation.

P12 already freezes 225 Mintaka questions, 25 per complexity group, disjoint
from 2,475 prior IDs. The completed baseline preserves raw predictions and
references separately from inference. Its machine grades are provisional:
203 non-answers, nine acceptable and 13 wrong replies in either native arm.
The 22 inner-solved responses are not necessarily correct original-question
answers. The full protocol and compact evidence are linked from
[schema-learning-handoff.md](schema-learning-handoff.md).

The old runner did not retain every live activity record. Do not reconstruct
missing debug data or call it observed. Repeat the exact baseline for richer
SOP tracing; compare final replies and receipt statuses with the frozen run,
and report instrumentation overhead separately.

Each case trace must retain original text, relevant context, actual SG,
consumed roles/concepts, information loss, alternatives, obligations,
candidate tools and rejection reasons, real calls, observations, budgets,
final reply and reply status. Original text and optional analyzer spans belong
to the execution/diagnostic envelope, not new SG schema fields.

## A/B/C diagnosis before implementation

Freeze a stratified 30-failure audit sample deterministically before inspecting
its candidate reference readings. Include the reported multiplication problem
as a separate probe if it is not part of the original 225; never replace a
panel item silently. For each reviewed case prepare a faithful reference SG,
validate it with the existing upstream schema, and include no provider/tool
names. Keep oracle readings and expected answers out of training and inference.

- **A: actual.** Original formalizer SG through the ordinary chat path.
- **B: oracle.** Correct reviewed SG through the same path, catalog, planner,
  context, original text and budgets. Change only the reading boundary. Do not
  rewrite syntax/text or invoke arithmetic directly to force B to succeed.
- **C: recovered.** Actual SG plus the generic recovery/answer policy below,
  after inspecting the dominant A/B failure category.

Audit all 225 if claiming a full-panel oracle ceiling. A manually verified
30-case B audit establishes results for those 30, not an upper bound for 225.
Offline generated oracle proposals require review; schema validity alone is
not semantic correctness.

When B succeeds and A fails, inspect the input/formalization boundary. When B
fails, identify its first unsatisfied obligation: missing SG projection,
missing operator/contract, missing data, exhausted search, or unused accepted
observation. A correct intermediate result lost at presentation identifies an
output-policy problem. Counts must come from traces, with overlapping causes
and unobserved details disclosed. Fix the dominant cause, then replay the same
panel. Do not build other modules in parallel.

## Recover intent before irrelevant external search

Reuse existing analyzer alternatives, vocabulary and reinterpretation. Do not
introduce a second general parser or a full-question regular expression.

1. Compare original content/operator/value occurrences, negation and conditions
   against SG using available analyzer evidence. Repeated identical numbers
   must not be mistaken for one preserved occurrence.
2. Propose lexical repairs and concept aliases from existing vocabulary. Check
   role/value compatibility and retain the alternative's provenance. Prefer
   analyzer-supplied alternatives. If an operator was lost, use original
   text/analyzer evidence for a local candidate repair.
3. Check content preservation, restrictions, context, typed obligations and
   feasibility for every candidate. An applicable tool does not prove that an
   interpretation is faithful.
4. Attempt supported candidates through the existing planner under one shared
   budget. Use available calculation, deduction and context before unrelated
   external lookup. Bare interrogatives and numbers are not entity anchors;
   an explicit named-entity question containing a number remains legitimate.

The reported `How much is 10 multipled 10 times?` has been reproduced on the
frozen released stack. Actual rVSS syntax retains `multipled` and `10 times`,
but SG loses the operator/repetition and becomes a query about `much` and 10.
The old route then looks up a source about Mariner 10. This is evidence for
input/projection loss and a bad fallback, not proof that arithmetic is absent.
The exact evaluator already supports power; its existing text/syntax lowering
may still reject the oracle repetition circuit. B must preserve that failure.

For a repaired cheap read-only interpretation, ten factors of 10 can mean
10^10, while starting with 10 and multiplying ten additional times means
10^11. Produce schema-valid candidate circuits, compute through the existing
tools, and state the assumptions. Do not add a dedicated question tool or
hardcode these answers. A minimal generic operator/relationship may be added
only if the audit demonstrates that it is indispensable and absent.

## Answer first without inventing truth

Separate proposition proof, interpretation confidence and answer usefulness.
For cheap reversible informational requests, try the best-supported plausible
reading. When two inexpensive meanings are reasonable, calculate both and
state their assumptions. Present a demonstrated part and the exact remaining
gap. Never invent facts, sources, evidence or certificates, and never authorize
external effects from a guessed intent.

Ask the user only when required information cannot be obtained from context,
memory or authorized tools within budget and the answer would materially
change the result. Do not ask for values the system can calculate itself.
Budget exhaustion must preserve actual obtained results and remaining work;
it does not prove impossibility. Fluent boilerplate is not a partial answer.
Reuse existing statuses, adding only a missing distinction if necessary.

## Regression and holdout acceptance

Freeze probes before C: imperfect-spelling arithmetic, repetition, related
operations and changed numbers; a legitimate Mariner 10 factual reference;
a recoverable factual question; a supported proof; a composite problem; a
necessary clarification; and multi-turn contexts. Also freeze independent
unseen formulations/compositions, without tuning rules on that holdout.

Report baseline and remedy: substantive correct replies/total, wrong replies,
concrete partials, necessary/unnecessary questions, essential concept/role
retention, irrelevant calls, latency p50/p95 and search limits. Separate
conditionally correct from unconditional answers and report total correctness,
including non-answers. Parser/contract tests cannot replace chat outcomes.

The intermediate engineering target is at least 45 of the fixed panel's 203
non-answers converted into substantive correct replies, with no regression in
previous correct answers, then confirmation on holdout. It is a target, not a
promised result. If the oracle audit reveals a lower attainable ceiling,
report its scope and dominant missing category instead of changing the metric.

Keep the prior fixed-budget 40-request schema-learning experiments and their
source pins unchanged. They establish bounded SG mechanisms, not NL-to-chat
progress or 40 distinct structural families. Do not extend learning now.
Later compare the same requests with/without learned methods, including correct
and recovered SGs; diagnose mismatch/unused fragments/absent roles if no gain.
An LLM may help offline with labels and repair proposals, never as a hidden
runtime fallback.

Deliver a minimal real-path patch, reproducible replay, before/after table,
ten complete conversations, and the dominant-cause report. Publish only the
tested commit, expose its identity, and verify the examples in the real UI.
Stop extensions without measured progress. Do not deliver another survey.
