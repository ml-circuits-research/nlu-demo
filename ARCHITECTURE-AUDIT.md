# MVP parity and chat planning

This audit uses `goal-to-tool@f031fe2:MVP` as the historical reference. The host observations below are pinned to demo commit `c7df4ef`. A library feature can be present, pass its original test and still be unreachable through the English chat.

## What runs in each layer

| Question | Observed behavior |
| --- | --- |
| Does the core still select tools from an abstract goal? | Yes. The original task compiler accepts a catalog intent. The planner matches desired facts to declared effects and requirements. The engine executes the selected action, consumes its observation and plans again. The original and reorganized global planning demos produced the same solved state in two calls. Their crash/restart demos preserved the operation ID and produced one external effect. |
| Does the deployed English host always supply an abstract goal? | At the audited host revision several paths construct requests for an already named tool. The core executes and checks them. Its provider selection is constrained by that earlier decision. Two-hop source lookup at this revision uses a host cursor to submit successive operations. |
| Is the original intuition model intact? | The V1 SOP parameter file in the original and reorganized repositories has Git blob ID `6a783770d3b18ec126a56a5abc3038490a2910fd`. The original model directory is preserved. Versions 2 and 3 and the separately bundled graph ranker were added later. |
| Does a chat turn use a ranker? | With the same English proof request and the same three premises, the packaged rVSS pipeline invoked the graph ranker once in graph mode, or the V3 ranker once in relevance mode. The latter scored three candidates. Each trace then invoked the symbolic proof verifier. For “but one plus two?” the packaged pipeline invoked the rational evaluator, returned 3 and recorded zero ranker calls. |
| What do the model results establish? | On 288 held-out synthetic proof groups with a budget of 12 candidates the graph model achieved 244 verified solves, compared with 226 for V3. These results concern premise ranking in proof workspaces. Open-domain question answering and global tool selection are separate measurements. |
| Does session recovery work through Pages? | The original runtime and its separate workbench have checkpoint and resume paths. The Pages host creates its own in-memory conversation and does not configure a persistent run journal. A reload loses that live session. A copied transcript records results for inspection. |

The ranker observations used separate Node processes invoking the distributed Pages pipeline, the garden proof in `tests/fixtures/scoped-sessions.json`, and V8 function coverage. The two proof traces contain the actual model IDs `intuition-graph-graph-18` and `intuition-relevance-v3`. The math trace contains `math.rational.evaluate`.

## Where decisions are authored

### Production chat audit at demo 6164583 and toolkit 4ed8ee5

The ordinary conversation archive at this revision declares 114 function bindings. All 114 use `result="project"`. The registered JavaScript functions return structured values with status, completeness, epistemic status, evidence and summary. The binding layer then constructs a validated `kb.observation` circuit. The executive can also accept a tool that returns an observation circuit directly. The historical dialogue-history example exercises that interface. Count the binding declarations in the archived `bindings.sop` and inspect the actual registered return functions when evaluating a migration. A generated manifest alone cannot establish what the callable returns.

The core plans backward from a desired fact through provider effects and required facts. It dispatches one ready operation, checks its returned observation and replans. At this revision the general planner orders complete eligible plans by cost and resolves ties using tool IDs. The learned proof ranker has a different input and operates within proof retrieval. The chat controller also retains domain-specific decisions.

| Path in the ordinary chat | Decision still made outside the planner at this revision |
| --- | --- |
| Source lookup after a miss | The host can queue a second grounding function after the first plan stops. |
| Multi-hop relational proof | The host can step a cursor, submit successive calls and test its terminal state. |
| Catalog, article and supplied-passage references | Separate observers retain source identity, expiry and candidate-specific state across turns. |
| Record choice and typed clarification | The host can store an executable plan in a choice and resume it after parsing a reply. |

Trace these paths from the [ordinary turn controller](docs/pipeline.mjs), [host registrations](docs/agent.mjs), [general planner](https://github.com/ml-circuits-research/goal-to-tool/blob/4ed8ee5/lib/planner.mjs), [executive](https://github.com/ml-circuits-research/goal-to-tool/blob/4ed8ee5/lib/engine.mjs) and [tool bindings](https://github.com/ml-circuits-research/goal-to-tool/blob/4ed8ee5/tools/tool-bindings.mjs). The updated [functional specification](docs/specifications.html#functional) requires one symbolic decision path across tools and turns.

Exercise the ordinary Node entry to verify that architecture. Keep the original goal fixed and substitute a provider with compatible effects. Change a first observation from success to a miss, ambiguity or partial result. Check how the same planner selects a subsequent operation or requests clarification. Change the prior subject and confirm the next turn uses the new identity and its source. Inspect the callable's original SOP, the facts accepted into state, the alternatives scored by intuition, the actual next call and the visible result. Replaying equivalent text or renaming an adapter cannot by itself establish these properties.

At demo revision `c7df4ef`, the English host tried eight ordered grounding paths for ordinary requests. Several constructed concrete tool requests, including factual lookup and passage verification. The generic skill catalog specified 20 patterns covering 11 distinct tools. The runtime registered 113 tool definitions. This is a count of mechanisms and reachable routes. It does not estimate a percentage of hardcoded answers.

Tool implementations, grammar and independently sourced facts belong in skills and knowledge. A named-tool dispatch in the host has a different effect: replacing the provider can require a host edit. A behavior test for genuine provider selection should hold the desired fact fixed, change the available providers or their observations, and demonstrate that the original planner chooses a different next action. For multi-step tasks the test must also check that intermediate observations satisfy the next action's declared requirements.

## Subsequent integration

The workbench now uses its existing thinking session for qualified standalone source questions and two-hop property queries. Different read providers advertise the same desired result. A definite miss becomes a prerequisite for another provider. An ambiguous result stops for clarification. In a separate intervention, changing provider names, registration order, costs and the presence of a reading changed the selected tool as specified, with a constant request and no host edits. [Provider intervention](https://github.com/ml-circuits-research/goal-to-tool/blob/main/tests/intent-provider-transfer.test.mjs)

Complete arithmetic expressions and declarative read skills now lower to desired facts as well. The packaged catalog contains 12 result contracts for these skills. Operand continuation, exact fractions, stopped arithmetic and replacement read providers were exercised. Specialized dialogue state, incomplete arguments, scoped reading, and mutations still have dedicated handling. The retained-search engine supports graph snapshots and resumption; the general English chat currently lacks a way to supply an arbitrary graph board to it.

All 650 original MVP cases mapped to current executable cases. The fresh original-file cohort passed 650/650 in the reorganized toolkit and 649/650 in the unmodified archive; the latter used incompatible clocks for a facility import. All 74 original modules and 100 original default tool names were accounted for. [Per-case test audit](https://github.com/ml-circuits-research/goal-to-tool/blob/main/docs/review/mvp-test-parity.md) · [Capability audit](https://github.com/ml-circuits-research/goal-to-tool/blob/main/docs/review/mvp-capability-parity.md)

## Toolkit review at `1ee14b2`

All 114 definitions in the conversation registry return checked
`semantic-goal.info` circuits. The original 100 default tool scenarios made
131 calls. Replaying them before and after the output migration preserved
the tool order, outcome, completeness, value and evidence. The historical
cohort passed 650/650 on the migrated tool boundary at `d780f2e`.

Returning a circuit is the first step towards composition. Of the 114
conversation definitions, only the rational evaluator also declares a
domain-specific result fact through `observedFacts` at this revision.
Other definitions can publish the common result record. Separately installed
catalog read providers declare source-record and source-field facts. Further
integration needs to show a later goal consuming the appropriate facts through
the normal English entry point.

The optional plan scorer ranks feasible, equal-cost candidates by structural
features. In a two-turn Node test, changing the weight of observed premise
roles changes the actual provider, even after exchanging provider names and
registration order. Both providers compute the same exact result. This
exercise covers symbolic request submission in the toolkit. The outstanding
host decisions above still require separate migration and testing. [Plan intervention](https://github.com/ml-circuits-research/goal-to-tool/blob/1ee14b2/tests/plan-intuition.test.mjs)

## Evaluation boundaries

The original test cohort measures historical core behavior. Host tests must also exercise formalization, recoverable bad readings, alternative providers, multi-step execution, clarification, budgets, write authorization and the final observed result. An increase in total test count alone cannot establish any of these properties. Open-domain results belong in the [quality report](QUALITY.md). Its evaluation data and the confirmed [formalization errors](fails/) and [diagnostic captures](benchmarks/diagnostics/) stay outside the inference knowledge.

[Original task compiler](https://github.com/ml-circuits-research/goal-to-tool/blob/f031fe2/MVP/src/goals.mjs) · [Original engine](https://github.com/ml-circuits-research/goal-to-tool/blob/f031fe2/MVP/src/engine.mjs) · [Audited Pages adapter](https://github.com/ml-circuits-research/nlu-demo/blob/c7df4ef/docs/agent.mjs) · [Graph ranker evaluation](https://github.com/ml-circuits-research/goal-to-tool/tree/main/skills/intuition-graph)
