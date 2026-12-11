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

## Current investigation frontier and remaining extension

The engine now has a bounded investigation frontier. An SOP declaration
can relate an unresolved typed obligation to a distinct candidate-discovery
observation while retaining its grounded scope. The same planner chooses
eligible read-only providers from their contracts. Candidate discovery
does not establish identity or the original goal. A separate verifier must
do that. The optional required-prerequisite frontier can also establish an
independent comparison operand after another operand is unavailable.

Diagnostics distinguish a missing compatible capability, missing grounded
input, missing connecting prerequisite, an actual scoped source miss and
an unavailable provider binding. These judgments describe the loaded
catalog and explored branches. A missing semantic-to-wanted-fact mapping
is a separate failure before capability search; neither it nor a source
miss proves that the answer cannot be obtained elsewhere.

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

Observed-choice clarification now preserves a checked scoped candidate and
resubmits the unchanged root goal with that refinement. The next provider
is selected again from contracts, rather than stored in the answer choice.
Measure this separately from discovering an unknown decomposition or
choosing among a set of values by an extremum or temporal condition.

## Latest broad transfer and next operator families

Across two question-disjoint Mintaka panels, 450 original requests, the
typed comparison module added one sourced partial operand and zero complete
answers. Its known complete semantic shapes and source fields are too
narrow for the public task distribution. The title index likewise improved
source access without a final-answer gain. Preserve these negative results
when prioritizing further work. [Paired measurements](../benchmarks/mintaka/README.md#confirmation-and-typed-comparison-transfer)

The next generic operator families are selection by minimum/maximum over
explicit alternatives, comparison against a typed constant, temporal
relations and duration, and constrained set aggregation. Bind their wanted
facts from semantic roles, keeping goal meaning separate from the source
providers. A complete pairwise Boolean comparator does not by itself answer
which alternative is earliest, or how many events meet a condition. Each
missing operation should be an independently described capability with
explicit source-scoped prerequisites, not a host-selected sequence.

Broader structured sources should preserve literal precision, units and
statement qualifiers before these operators consume them. A year, a date,
an event duration and a present-day age are different types of evidence.
Teach a ranker which admissible investigation is promising only from
independent source-generated tasks and execution outcomes; do not turn the
public questions or their reference answers into runtime knowledge.

The [opaque-query-obligation review](opaque-query-obligations.md) identifies
the next implementation boundary: pending criteria are retained, but often
remain inside a provider's structured argument instead of becoming separate
typed prerequisites that ordinary search can satisfy. Its saved-trace audit
separates observed candidate retrieval from a claim of missing knowledge.
