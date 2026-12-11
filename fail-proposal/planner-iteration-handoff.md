# Handoff: planning from imperfectly grounded semantic goals

## Request to the MVP planning session

Please investigate the representation and planning boundary described below and propose a generic next iteration. We need to discover useful tool compositions from semantic goals, source knowledge and tool contracts, including when no complete plan is initially known. We must not encode question-to-answer pairs, topic-specific routes or preferred provider sequences.

Use independently authored correct semantic circuits first, so upstream reading errors do not obscure downstream limitations. An implementation is active in the shared checkout. Keep any prototype in an isolated local worktree and coordinate before changing shared files. Do not push extra remote branches. Public benchmark questions, references and failure cases must remain outside inference and training.

## The actual blockage

An unknown tool sequence is normal: discovering it is the planner's job. The planner does not need to know the answer value in advance. It does need a sufficiently precise wanted fact, typed variables and constraints, plus tool effects and prerequisites expressed in compatible terms.

That semantic connection is often missing in our chat. A valid reader circuit may express a relation, nested entity description, time restriction or requested maximum, while the native goal exposes a coarse property lookup or keeps the remaining conditions in an opaque `Record`. Tools may return useful records, but those records do not necessarily establish the typed bindings or intermediate obligations that backward regression needs. Forward fact integration then supplies more information without creating a usable path toward the wanted result.

The ordinary chat primarily uses bounded backward regression, forward fact saturation and observation-driven replanning. This is not a general semantic search with two independently constructed frontiers that automatically meet. The retained global planner also supports modeled state transitions, but source discovery and open-ended question answering do not automatically provide those models.

We need to make the goal/data connection explicit enough that search can discover the sequence. A stronger ranker cannot select an absent operator or a prerequisite that was never represented. More source rows cannot resolve an unexpressed relation or an opaque scope condition by themselves.

## Current architecture and code entry points

- `soplang-nlu` produces the original semantic-goal circuit. Preserve it. Do not rewrite the research reader in this iteration; severe reader failures belong in the separate semantic/syntax failure records.
- `goal-to-tool/skills/property-goal/` interprets checked property goals. `skills/catalog-read/native-focus.mjs` lowers them to source-independent native requests. The ordinary intents include `answer.named-source-field` and `answer.semantic-source-property`.
- Their wanted facts include `verified-source-property(input, entity, field, ...)` and `verified-semantic-property(input, entity, field, ...)`. The original input carries `sop`, `text` and `syntax`. Provider selection comes from the tool's own declared needs/provides, parameters, policies and actual observations.
- `lib/planner.mjs::planNext` performs bounded best-first regression with unification, typed ports, guarded rules, policy checks and a proof tree. `lib/engine.mjs` executes an admissible frontier action, validates its native SOP observation, updates state and replans. `lib/inference.mjs` saturates declared rules. Global state planning remains in `lib/global-planner.mjs` and related transition modules.
- `lib/investigation.mjs` supports bounded evidence discovery for an unresolved obligation. A declaration retains the original bound roles and requests a different candidate/evidence fact. Discovery does not establish the original goal. The new `tolerant-evidence` mode rejects exploratory investigation in strict mode.
- `skills/compositional-query/` preserves nested query nodes and pending slots. It now includes native recorded relation sets, separate class decisions and scoped cardinality. However, many intermediate bindings remain identity-oriented, and several conditions still live inside structured criteria rather than independently plannable facts.
- `skills/property-hypotheses/` proposes source property/direction hypotheses from checked semantic roles and imported metadata. Backends publish their own predicate/type/direction capabilities. Native source reads report actual values or scoped ambiguity, unsupported mapping, missing identity, empty read and cutoff outcomes. A lexical or neural score does not prove relation equivalence.

Current corrected evaluation freeze: toolkit `bee7b2730171fc5fa1e4a2e03d9c80f2bf4831b7`, demo `500d17cd5c237cd9f674f47ad86f9b2db2427888`. The metadata workflow now investigates the same original native property want, using its exact `(input, entity, field)` roles. An earlier host implementation submitted a separate hypothesis task after failure; that route was rejected during review and removed. Do not reintroduce it.

One concrete contract defect was also found: ordinary misses in native passage-property acquisition were declared as terminal stops. Those wrappers now allow continued planning, with the usual anti-repeat, policy and budget controls. Legacy evidence tools were not globally changed. The current public experiment includes a metadata-disabled new-runtime control to separate this continuation correction from the retrieval mechanism.

## Why the MVP looked stronger

The original MVP is retained in Git at `f031fe26b6dfb3343c5da3f7e8bfe52aff96305f:MVP/`. Its generic planner indexes declared effects and regresses through prerequisites; that inspected implementation does not select plans by scenario identifier or benchmark question.

Many MVP scenarios supply the intended formal task, domain vocabulary, initial facts and explicit contracts in advance. Some operational domains use simulations or purpose-built adapters. For example, a file-copy scenario already submits a typed `copy` task with source and destination roles. The test does not need to infer those roles from arbitrary conversation or discover an unfamiliar source ontology.

This is legitimate planner/component evaluation. It does not establish broad natural-language understanding, general source grounding or chatbot competence. We have not established that every historical example is free of every possible shortcut; do not turn inspection of the generic planner into that broader claim. Conversely, poor chat results are not evidence that the MVP planner secretly contained its answers.

The transfer audit documents executable counterparts for all 650 original cases: the migrated cohort passed 650/650, while a fresh immutable original run passed 649/650 because of a clock-handoff defect. All 74 original source modules and 100 default tool names were mapped into the reorganized toolkit. See `goal-to-tool/docs/review/mvp-test-parity.md` and `mvp-capability-parity.md` for exact revisions, limits and representative executions. Those results are narrower than unrestricted English chat evaluation.

## Evidence and uncertainty

On the last fully reviewed 225-question Mintaka panel, our system produced 16 acceptable replies, two useful partials, six wrong replies and 201 unresolved replies. The matched GPT-2 XL control produced 47 acceptable, one partial, 164 wrong and 13 unresolved replies. Review was limited and references sometimes required correction; this is not a full-benchmark result.

Of our 201 unresolved turns, 145 have structured inconclusive-read findings and 123 contain candidate observations. Candidate observations do not prove question relevance or answer availability. The remaining 56 do not have the same complete diagnostic record. One separate partial turn has an explicitly missing installed intermediate scope effect. These are overlapping trace indicators, not an exclusive causal decomposition into missing tools, missing data and planning failures.

Do not assume all unresolved turns are reader failures. Do not assume every read miss proves missing knowledge. Other possibilities include ambiguous identities or classes, absent predicate equivalence, wrong role orientation, missing typed literal/set operations, incomplete scope evidence, weak extraction from prose, and insufficiently connected intermediate facts.

The new metadata experiment uses a separate 225-question cohort. Its corrected candidate runs are underway and must remain blind to implementation work. Portable MiniLM metadata retrieval has a separately measured source-only opportunity, but metadata-origin ranking is not question-answer accuracy.

## Questions for the next iteration

1. What source-independent query/obligation representation exposes entities, literals, sets, role orientation, class constraints, temporal restrictions, ordering and aggregation as composable typed ports? Which existing MVP primitives already support this, and which are only missing from the chat's lowering or contracts?
2. How can backward search request the information needed for an unresolved role while forward observations create correctly scoped bindings and additional useful subgoals? Preserve the original goal and its constraints throughout the same ReAct execution.
3. How should a hypothesis be represented so it can guide a bounded exploratory read without becoming an observed fact? Can explicit assumption/support records permit useful conditional multi-step progress while strict mode rejects unproved interpretations?
4. Which bounded relevance features let a small model or schema rules rank eligible frontier actions: type compatibility, supported roles, missing prerequisites, information gain, cost, remaining budget and source coverage? Avoid provider IDs, concrete entities or public-case features.
5. How should diagnostics distinguish no compatible declared operator, unbound input, missing connecting premise, ambiguous grounding, actual scoped source miss, unproved completeness and exhausted budget? Identify the obligation and explored branch, not a global impossibility claim.

## A useful independent experiment

Construct generated finite source fixtures for a request such as selecting the latest record satisfying a declared class and time condition. The requested answer is unknown; its structural conditions are known. Source providers can resolve an identity, enumerate a collection and expose typed dates/class evidence. Reusable comparison/filter/selection operations can establish the final witness.

Do not write the desired provider sequence into a dispatcher. Install independently described capabilities and let ordinary search compose them. Change names, identifiers, provider implementations, dates and intermediate results. Add irrelevant compatible-looking tools. A changed maximum must change the answer; an existing intermediate fact should allow redundant work to be skipped. A missing operator, unknown class membership or incomplete collection must produce a sound partial outcome or specific frontier gap, never a fabricated exact result.

Compare faithful-circuit execution separately from the original-language entry point. Evaluate final supported results rather than requiring a specific call order. If ordinary search repeatedly exceeds budget on a general family, compare an optional parameterized SOP circuit template with and without that template on new providers and task combinations.

Please return a concrete representation proposal, a small isolated prototype or patch, independent counterfactual tests, measured coverage/cost, and remaining limitations. Preserve the existing MVP capabilities. No question-specific fixes, named provider fallback chains, proof from model scores or benchmark memorization.

## Further local references

- `nlu-demo/AGENTS.md` and `goal-to-tool/AGENTS.md`
- `nlu-demo/docs/specifications.html`
- `nlu-demo/fail-proposal/opaque-query-obligations.md`
- `nlu-demo/fail-proposal/planning-hypotheses.md`
- `nlu-demo/benchmarks/mintaka/CARDINALITY-RESULTS.md`
- `goal-to-tool/skills/property-hypotheses/README.md`
- `goal-to-tool/skills/property-semantic-study/PORTABILITY.md`
