# Schema learning, intuition and deterministic feedback: review handoff

**Latest measured A/B result:** [actual versus reviewed semantic goals](../docs/conversational-recovery-ab.md).
The complete A replay matches all 450 original native runs. In the stratified
30-failure audit, B adds zero correct substantive answers in either source
configuration; most reviewed circuits still fail projection into executable
obligations. No C implementation or further experiment has started. This is a
downstream projection failure as well as an upstream interpretation problem,
not evidence that changing the reader alone will fix the chat.

**Current priority:** [stop conversational non-answer regressions](conversational-recovery-priority.md).
Catalog, ontology and learning expansion is stopped. The next implementation
requires frozen real/oracle/recovered diagnosis at the released inference pins,
followed by a minimal fix of the dominant cause. The older roadmap below is
reference material, not permission to continue parallel feature expansion.

## Current implementation review snapshot — 2026-12-11

The frozen P12 chat release is `9741490bb3533f74b364314c`, built from toolkit
`9ea294dd70181363d7d95c7817745bc500dcd644` and demo runtime `808f245`.
It includes the current published NLU `ba24630`, its current supported c24,
rVSS d22seg and goal-head checkpoints, matching SG schema/consumer updates,
live observed execution steps and content-addressed model archive URLs.
Later benchmark-only commits do not change that runtime. Subsequent UI-only
source `e90a7e9` adds settings and moves the SG description into the trace;
it retains these inference pins.

The broad downstream pronoun/relative-gap filler has been removed. Do not
restore it. The main interpretation is the original checked reader circuit;
the latest consumer fixes accept its explicit participant links without
inserting missing actors. Strict primary projection does not inspect syntax.

Recovery is not restricted to a proven reader error: the host cannot infer
reader correctness from schema validity. In tolerant mode it may try the
second reader when the first interpretation has no executable projection or
when an eligible read-only native attempt stops without a result. Missing
source data can therefore trigger another reading even when the first reading
was semantically correct. Original and recovered circuits remain separate.
Strict mode disables this host recovery. Useful review targets are
[reader selection](../docs/interpretation.mjs),
[native miss eligibility](../docs/pipeline.mjs), and
[primary versus tolerant adapters](../docs/agent.mjs).

Some narrow downstream reference handling remains in skill code, rather than
a general pronoun filler: workspace/history selection such as “summarize them”
and source-dialogue grammar with declared pronoun agreement. Inspect
[history-reference](https://github.com/ml-circuits-research/goal-to-tool/blob/9ea294d/skills/dialogue/history-reference.mjs),
[dialogue grounding](https://github.com/ml-circuits-research/goal-to-tool/blob/9ea294d/skills/dialogue/index.mjs), and
[source-dialogue grammar](https://github.com/ml-circuits-research/goal-to-tool/blob/9ea294d/skills/source-dialogue-grammar/index.mjs).
This is not a claim that every downstream linguistic adapter has disappeared.
Whether each remaining path is properly isolated and disabled by strict mode
is an explicit review concern.

P12 is a completed, fresh 225-question public diagnostic, excluding all 2,475
previous IDs. No inference code was changed during its three frozen runs.
All 675 replies and checked circuits are retained in the
[evaluation-only case audit](../legacy/benchmarks/mintaka/current-release-case-audit.json),
with [frozen configuration](../legacy/benchmarks/mintaka/current-release-frozen-summary.json)
and [protocol](../legacy/benchmarks/mintaka/CURRENT-RELEASE-PROTOCOL.md).
Machine grading gives both native configurations 9 acceptable, 13 wrong and
203 unanswered replies; GPT-2 XL gives 64 acceptable and four partial replies.
The [root adjudication](../legacy/benchmarks/mintaka/current-release-root-review.json)
accepts one valid native alternative and rejects incorrect added GPT-2 claims:
native 10 acceptable, 12 wrong, 203 unanswered; GPT-2 XL 55 acceptable, one
partial, 159 wrong, 10 unanswered. Raw machine labels remain unchanged.
They cannot be compared as paired progress against P11's different questions.
The configured server exposes more citations but no machine-graded answer gain.

The main research gap is still typed SG-to-obligation decomposition: 54 cases
contain valid root-relative property backlinks, while the learned projector
currently handles narrower single-query-node shapes and finite-source effect
interfaces. Production sources additionally require uncertainty and closure
evidence. Renaming their richer observations into a complete fixture set would
be unsound. Another priority is the opaque whole-question `intent-result`
path: an internally solved extraction can still ignore rank, exclusion, order
or answer type in the original question. Review those boundaries before
expanding the library, rather than treating more citations as solved goals.

## Mandate

Use the existing symbolic ReAct engine. Intuition is an optional accelerator:
without it, systematic search must retain compatible alternatives and attempt
feasible problems within the explicit budget. Learn reusable typed schemata,
relations and decompositions, not question/answer pairs or provider-specific
plans. All original conditions, policy boundaries and evidence obligations must
survive abstraction. Neural scores cannot prove facts or authorize actions.

The current priority is structural abstraction and an inexpensive learning
environment with executable feedback. Broad public QA remains an external
transfer check. No new public panel is scheduled until there is a substantive
change to evaluate. The [diagnosis guide](planning-diagnosis.md) records the
current hypotheses and controlled inspection procedure.

The supplied [schema-learning proposal](goal-to-tool-schema-learning-proposals.md)
has been pulled and reviewed. Its adoption sequence, actual baseline and
experiment acceptance criteria now live in the toolkit's
[learning ledger](https://github.com/ml-circuits-research/goal-to-tool/blob/main/docs/learning/baseline.md).
The later focused instruction supersedes the broad roadmap: one offline
SG-to-obligation fragment learner, at least 40 distinct structural holdout
requests with contrasts, and baseline/library comparison at identical budgets.
The initial target is ten additional correct requests out of 40, zero falsely
verified replies and an execution trace showing new fragment composition.
The first frozen run misses that target: both arms verify 0/40 requests across
all five contrasts. The library lowers the SG but all 200 learned-arm episodes
reach the native search cap before a tool call. The complete library has 58
programs and expands 116 matches/794 rules per request. See the linked review
record for committed case-level failures and the distinction between missing
projection and post-expansion search failure. That first panel has no positive transfer.

The frozen follow-up (`3858b12`, runner `6bc2aff`, evidence `c95a872`) selects
one minimum-cost method per typed SG interface using fit structure only. On
40 fresh requests with five contrasts each, baseline and full archive remain
0/40, while the two-method library verifies 40/40 with actual native execution.
The 58-program archive remains unchanged. Four compiler applications and 14
rules replace 116 applications and 794 rules. Each selected episode executes
15 calls at cost 15, with 9,886 cumulative expansions and maximum 2,048 in one
planning invocation. This is a completion gain under the configured caps,
not an overall speedup or equal consumed aggregate compute. The linked review
indexes all 600 outcomes, receipt-supported proofs and budget checks.

The generic query-root follow-up (`7b8d8bf`, primary `12bca1f`, scope cleanup
`6911dc9`) removes the hand-written comparison-root restriction. On 40 new
count-of-intersection requests with five contrasts each, the legacy selected
projector and generic atoms-only control verify 0/40, while the generic portable
projector with the unchanged learned set/count methods verifies 40/40. Each
successful episode consumes all 18 original slots and executes 13 calls at
cost 13. Its 9,078 cumulative expansions include a maximum 2,048 in one native
search. This is another finite SG composition result, not a public chat score.
The earlier review includes all 600 records and records the then-open pinned
session-catalog bridge. Atomic mappings are checked SOP, independent of providers.
No neural training, corpus intake, NLU/storage/ReAct changes or GPT-2 campaign
belongs to this iteration. The [experiment review record](schema-learning-experiment-review.md)
indexes the actual results, failures and remaining limits.
Selected-effect provenance is already implemented and pushed as `3744605`;
that prerequisite alone does not demonstrate learned composition.

The ordinary session bridge is now implemented (`f67f3b7`, accounting hardening
`5b36a34`). A new frozen panel (`6d89d99`, evidence `bf98d8c`) submits 40 fresh
queries across five source revisions each within persistent ThinkingSessions.
Baseline and atoms-only arms reject the executable root contract in all 200
episodes, with zero calls. The learned arm verifies all 200 episodes, or 40/40
robust requests, using 2,600 actual calls and a median 169.87 ms per submission.
Every query retains its original meaning, exact consumed slots and host caps;
source revisions and turn namespaces remain distinct. The current review links
all 600 outcomes and native proofs. This removes the tested fixed-catalog
obstacle, but production source-contract transfer remains open; the finite
source interface does not silently match the production RDF catalog.

## Implemented and measured

| Stage | Implementation | Evidence and boundary |
| --- | --- | --- |
| Explicit composable obligations | `goal-to-tool/skills/typed-obligations/` | Nine separately described capabilities, independently evaluated finite-source results, source revisions, partial observations and provider substitution |
| Generic search optimization | `goal-to-tool/lib/planner.mjs`, `docs/typed-obligations/grounded-fact-sharing.md` | Same nine-cell matrix, three repeats: 18/27 solved off, 24/27 on; optional and off by default |
| Date normalization and scalar anchors | `skills/calendar-day/`, typed obligation projection | Strict Node controls preserve the original SG and require real binding receipts; no event-role or pronoun repair |
| Real RDF providers | `skills/rdf-source/typed-obligations.mjs` | Complete pinned release; identity, enumeration, type and exact date reads. Qualified/conflicting/missing/limited evidence remains unknown and is retained in bounded diagnostics |
| Proof schemata and optional guidance | `skills/proof-schemata/`, `lib/branch-shape.mjs` | Checked scalar proofs produce closed SOP schemes. An optional hint orders primary reactive branches at equal lower cost; the stored graph cannot execute |

The proof-schemata experiment has six training executions across two chain
shapes, four operator signatures and three source/provider pairs. Eight held-out
executions across four disjoint pairs match those shapes. Three independently
solved executions with an unseen shared-prerequisite fork do not match either
scheme. Across all observations there are three DAG families and six operator
signatures. A miss and a budget exit are censored. An internally solved but
independently wrong receipt chain is excluded. A valid guarded proof abstains
because this fragment cannot preserve its guard yet. This is same-family
recognition, with no demonstrated new-family transfer or search acceleration.

Subsequent contract-backed extraction (`f754dab`) preserves cross-role dataflow
and anonymous typed input/output ports. A separate native fixture learns five
cross-role links and matches two held-out executions, including renamed ports
and a changed observed value. Independent parameters remain separate despite
coincidentally equal training values. This is another same-family control,
not evidence of transfer to unrelated structures.

The optional hint (`ced0fc7`, work bounds strengthened in `010b7ff`) now has
ordinary `runAgent` tests. On a scalar zero-cost chain with 30 equal-cost
decoys, the unassisted arm exhausts cap 38 and the hinted arm independently
solves with maximum 33 expansions in an invocation. At cap 1,024 both solve;
cumulative work changes from 129 to 69 expansions. Repeated wall times are near
parity. Nonzero-cost controls preserve optimum cost two, show no expansion gain
and add slight overhead. No general latency or public QA gain is established.
Lists/records, including the YAGO collection family, remain outside this hint.

The subsequent native scalar arena (`086e1eb`) now has measured results:
270 unique episodes across 45 worlds, plus 162 paired hint replays. Baseline
outcomes are 193 independently verified, 63 source misses and 14 schema-valid
but wrong results; none throw. Only 78 verified fit episodes are eligible for
learning. Development expansions change from 2,784 to 2,785, structural-world
expansions from 2,898 to 2,930, with no verified outcome gains. The 18 genuinely
held-out reconvergent targets have zero positive hint scores. These results
justify moving from whole-graph matching to reusable fragments; they do not
establish search acceleration or chat progress. Full partition accounting and
oracle limits are recorded in the learning ledger.

The [eleventh public evaluation](../legacy/benchmarks/mintaka/TYPED-OBLIGATIONS-RESULTS.md)
is complete: eight current acceptable replies out of 225, 207 unanswered,
versus 43 acceptable for fixed GPT-2 XL. Adding full YAGO and typed collection
providers changes no useful verdict; those collection providers are never
called. Source-only success and this public result must remain separate.

## Review questions for schema guidance

1. Does the learned graph preserve every dataflow equality implied by the
   producing contracts? `f754dab` resolves the same-role-only gap for supported
   scalar contracts, including `entity` to `anchor`. It reconstructs unique
   historical prerequisites and checked observed bindings. Ambiguous historical
   support, constants inside fact roles, opaque values, guards and incompatible
   nominal types still abstain. This is not a complete anti-unifier of proofs.
2. Does template loading reject unknown fields, conditions, malformed references
   and unused/unowned fragments? Closed SOP validation must apply before
   matching. Commit `e035c5e` fixes the observed permissive recognizer and adds
   four focused controls. Silently ignoring a guard is unacceptable even in a
   ranking hint. `010b7ff` also bounds total matching work over shared DAGs;
   limiting graph-node count alone was insufficient.
3. Can source/revision identity, policies, polarity and unsupported evidence
   remain explicit? Unsupported structures must abstain rather than lose a
   condition. Opaque whole-question records do not expose their constraints.
4. Is the final-value oracle independent? Engine `solved` alone is insufficient.
   Use independently evaluated generated source tasks and accepted observations.
   Failed source reads are not automatically negative planning examples.
5. Is guidance useful at fixed budgets and on genuinely unseen structure?
   Renamed records and providers test invariance, not structural diversity.

## Optional guidance and next implementation experiment

Keep ordinary unassisted search as the baseline. The optional `branchHint` hook
orders partial proof candidates only when their existing admissible lower costs
tie. It exposes an anonymous structural view: typed pending/established obligations,
role equivalences, grounded inputs, unresolved prerequisites and declared
costs. Use bounded structural matching first. Unknown templates yield zero hint.
Keep all branches, eligibility, authorization, deduplication, proof checking,
replanning and budget rules. A template supplies neither a fact nor a stored
executable plan.

The compiled matcher has a global 512-visit cap over all schemes, with a
neutral result on exhaustion. Projection has independent node/field limits;
the planner scores at most 512 branches per invocation. Invalid or throwing
score calls are neutral. The API guides primary reactive search only, not
global, investigation or auxiliary frontier searches. Continue comparing
off/on outcomes and actual work; fewer expansions need not reduce wall time.

## Learning as an executable game

An episode supplies a goal, initial observations and a permitted tool catalog.
The agent chooses one action, receives a checked state transition/observation
and replans. A deterministic evaluator checks the final outcome or state
predicate. Any valid solution can win; matching one reference call sequence
is not the objective. Record success, soundness, source coverage, cost, steps,
expansions, time and censored budgets separately.

Start with mechanically generated, independently verifiable typed tasks and
systematic search. Retain whole episode and proof provenance for later schema
mining. Separate provider, source-snapshot, entity and structural-family splits.
Count distinct families and operator signatures before deciding whether the
intuition model has enough diversity to train. Never expose the oracle result,
reference program or hidden game state to the inference agent.

Potential external inputs, researched but not installed in inference. The
supplied proposal changes the acquisition order to native curriculum,
ProofWriter/RuleTaker and KQA Pro/KoPL, then FinQA and reactive environments.
No additional corpus is being imported while the native fragment mechanism
is unproven. The earlier external-source shortlist remains background:

| Source | Useful supervision | Intended role |
| --- | --- | --- |
| [TextWorld](https://www.microsoft.com/en-us/research/project/textworld/) and [code](https://github.com/microsoft/TextWorld) | Generated text quests, simulator state and rewards | Sequential tool use, observation, exploration and replanning with outcome checks |
| [MathQA](https://math-qa.github.io/) | English problems, operation programs and correct options | Arithmetic composition and candidate schema extraction from training-only programs |
| [FinQA](https://github.com/czyssrs/FinQA) | Report text/tables, annotated programs and execution answers | Typed table acquisition, numeric composition and executable answer evaluation |
| [ScienceWorld](https://github.com/allenai/ScienceWorld) | Text tasks, simulator observations/rewards and gold action sequences | Later scientific experiments and richer stateful reasoning; keep reference sequences outside inference |

Programs can accidentally return the right answer for the wrong reason.
MathQA's authors explicitly describe this annotation problem. The
[FinQA paper](https://aclanthology.org/2021.emnlp-main.300/) also distinguishes
execution accuracy from exact program accuracy, since equivalent programs can
differ. Use type/unit checks, independent evaluation, varied inputs
and metamorphic controls; accept valid alternative methods. A deterministic
oracle is available only where the task semantics or simulator actually define
one. External text annotations still require an intake quality audit.

LLMs are not required in the episode judge or core learning loop. An optional
external assistant may propose missing knowledge, definitions or a tool
implementation. Treat that as a separately sourced proposal requiring schema,
execution and independent held-out checks before adoption. Do not silently
replace the symbolic solver with an LLM teacher at inference time.

## Snapshot and experiment status

All P11 native arms, GPT-2 replay, batched answer judging and advisory semantic
audit have finished. Contract-backed scheme mining and optional hint controls
have finished; no new neural model has been trained. The generated scalar
planning arena has finished and shows no gain from the current hint, as
reported above. The supplied proposal is now the staged implementation plan;
the first negative result is preserved, the fit-selected follow-up verifies one
finite composition family, and generic query-root projection verifies a second
composition using unchanged learned methods. Ordinary persistent-session
integration now passes its own frozen contrast panel; production reader/source
transfer remains unestablished. One Sol implementation worker
is used; the parent reviews,
evaluates and publishes. Browser bundles remain at their previous pins.

FinQA's training-only intake is now available outside inference: 6,251 programs
match their annotated numeric execution answers, with 382 operation/reference
skeletons but only 36 represented at least ten times. The approximately 0.05 s
evaluation loop excludes parsing and all agent work. This is teacher-data
quality/diversity evidence, not an agent or language score. Development/test
splits were not downloaded. See the [intake and executable-feedback design](https://github.com/ml-circuits-research/goal-to-tool/blob/main/docs/intuition/learning-environments.md)
for provenance, replay code, leakage boundaries and unresolved source bindings.

The archived P11 benchmark reader is pinned to upstream `a83e942`, source tree
`702404644aee61f7de1be878d4dbd13b7bcd9edf`. Exact module, converted model,
defaults and source pins are in the public evaluation freeze. Current upstream
research work is separate and is not committed by this session.

The current release upgrade separately builds published reader `ba24630` and
aligns the toolkit's SG contract to that version. It does not replace the
archived P11 inputs, predictions or scores. Installed brainVSS c24 and rVSS
d22seg weights are already current; the rebuild includes the current portable
runtime, goal rules, schema, heads and defaults. The current reference scorer
remains off because its published control evaluation did not justify enabling
it. See the current experiment review for parity and integration evidence.

The earlier decimal-checker dependency is resolved. Toolkit `451f449` requires
core `decimal`, which was initially available only in local upstream work.
Upstream `657ef66` now publishes that support. Schema verification was repeated
using checker code extracted from published commit
`017c3e10c6ebb3b1f301b9d5e5162bd216357362`, with no local upstream edits.
The full toolkit `verify:nlu` and both root/compression artifact checks pass
against that committed checker. This removes the old verification limitation;
it does not update the separately frozen semantic-goal reader or model assets.
