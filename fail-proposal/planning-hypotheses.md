# Goal-directed investigation and revisable hypotheses

This proposal concerns downstream reasoning with a correct semantic-goal
circuit. Reader failures belong in the separate semantic and syntactic
failure records.

## Existing mechanism

`goal-to-tool/lib/planner.mjs` performs bounded best-first backward search.
It unifies a wanted fact with a declared tool effect or schema rule, regresses
through its prerequisites, and uses matching observed facts as supported
leaves. Typed output variables connect prerequisites and later arguments.
`lib/engine.mjs` executes an eligible action, validates its observation,
updates the fact state and replans. Exhausted invocations are excluded for
the relevant evidence state. A failed source lookup does not prove that a
requested fact is false.

The optional plan intuition scores structural features of eligible candidate
plans. The current local planner uses cost first and intuition to rank
equal-cost candidates. This is not an online learned revision of a general
theory of how to solve a class of requests.

## Corrected value-flow problem

An opaque record argument can hide the ports needed to connect one tool's
result to another tool's input. The parameter-only contract mode exposes
typed ports, while independent semantic-goal declarations describe the
wanted source identity and property. Actual verified source identities can
then satisfy recursive query bindings.

The independent 240-case component panel covers two-, three- and four-edge
positive paths. It deliberately supplies complete semantic queries and
requires unique intermediate targets. Passing it establishes value flow
and evidence preservation for that family; it does not establish broad
investigation or conversational competence.

## Next general extension

A candidate investigation should retain its wanted fact, unresolved typed
roles, available supporting observations, alternative prerequisites, expected
observable result, estimated cost and remaining budget. These are hypotheses
about how to obtain evidence. They must not be inserted as observed facts.

When no complete supported path is known, expose a frontier of unresolved
obligations. A reusable search, inspection or clarification capability can
advertise an effect that supplies candidates or evidence for a role. Its
contract must distinguish candidate discovery from establishing the role's
identity or the final answer. Eligibility still comes from the capability's
own contract; the host must not select a provider sequence.

Rank admissible frontier investigations using structural relevance to the
goal, role and type compatibility, supported and missing prerequisites,
estimated information gain, cost and budget. Execute one bounded step and
use its actual observation to bind, split, reject or suspend a hypothesis.
Preserve alternative branches and reasons for rejection. An empty result,
ambiguous result and contradicted prerequisite require different updates.

Improve a learned ranker offline from batches of execution traces and final
outcomes. Hold out source identities, relation combinations and providers.
Keep the executive's evidence and permission checks authoritative. A single
failed lookup must not teach a global negative fact or a topic-specific
planning rule.

## Required evaluation

Use fresh populations containing known solvable paths, missing prerequisites,
multiple compatible providers, ambiguous identities, set-valued intermediate
results, source misses and bounded loops. Compare supported final outcomes,
useful partial progress, wrong answers, cost and latency. Change an
intermediate observation while holding the goal fixed to verify that later
arguments follow the observed value. Supply an existing intermediate fact
to check that redundant work can be skipped.

Measure recursive clarification and set-valued reasoning separately. The
current optional nested graph strategy reports candidates and verified
progress but does not yet resume a nested query from a bare candidate ID.
The current single-property typed clarification protocol must not be
presented as covering that missing capability.
