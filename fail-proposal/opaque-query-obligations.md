# Expose unresolved query criteria to ordinary planning

This is a downstream architectural proposal, not a list of reader failures. It applies even when the original semantic circuit correctly expresses the question. Public evaluation content must remain outside inference and training.

## Observed boundary

The native compositional compiler preserves every checked slot and the original semantic circuit. It connects nested entities through native identity query bindings. However, `lowerCompositionalQuery` still packages pending criteria under a structured `source` value, and intermediate `composed-relation-identity` bindings represent identities. The source provider checks the pending criteria internally. Preserving a criterion in an opaque argument is necessary for correctness but does not make that criterion an independently plannable obligation.

Consequently the planner can select a compatible declared provider and receive an honest failure, but cannot necessarily construct a sequence that reads a typed literal, filters a candidate set, orders its members and establishes a constrained result. A stronger ranker cannot select a missing candidate operation. A larger database cannot expose a hidden parameter as a typed result port.

In two frozen 225-turn original-question Node runs, candidate receipts were retained on 142 and 129 turns. Categorized blockers appeared on 144 and 131 turns; all recorded categories were `scoped-source-miss`. These counts overlap, and a candidate receipt does not prove question relevance. They demonstrate that the present diagnostic granularity cannot identify missing data as the dominant cause. Pending query roles include quantity, maximum, time, location and other qualifications; this is a trace inventory, not an independent adjudication that every original reading was correct. [Mechanical saved-trace audit](../benchmarks/diagnostics/native-gap-audit.mjs) · [Counts and limitations](../benchmarks/diagnostics/native-gap-summary.json)

## Required general mechanism

1. Represent an interpreted query as source-independent typed value and set ports, plus explicit obligations for each supported constraint. Preserve unrecognized slots as unresolved obligations; never silently discard them.
2. Let each provider describe its own produced value types, completeness, roles, scope and provenance. Source metadata supplies domain predicates and class relationships. A lexical or neural match proposes a relation hypothesis; it does not prove equivalence.
3. Declare reusable filter, comparison, aggregation and ordering operations through ordinary prerequisite/effect contracts. Only a complete source-scoped collection can prove an exact count or extremum. Bounded collection can support examples or lower bounds with their explicit limits.
4. Lower a final requested value to the conjunction of its data and criterion witnesses. Keep criteria visible to backward search. Execute one admissible step and replan using the actual typed observation.
5. Diagnose the outstanding frontier: no compatible installed effect, an unbound typed input, a connecting prerequisite not established, a scoped source miss, an unavailable adapter, policy rejection, or a search budget cut. Report which branch and original slot generated each obligation. A bounded search cannot establish global impossibility.
6. In tolerant mode, present established intermediate source values and the unresolved interpretation or scope. Do not claim the original goal is satisfied. Strict mode may stop without speculative interpretation.

## Evaluation before promotion

Use independent source-generated tasks spanning entity, date, number, text and set values, changed intermediate observations, incomplete collections, ambiguous identities and absent operators. Substitute a compatible provider by installing its own contract alone. Hold the goal fixed and remove or change one intermediate value; later actions and supported conclusions must follow that observation. Compare ordinary search with any optional circuit template disabled. Then freeze the implementation and run a new original-question panel of several hundred turns, judging final replies rather than tool-call sequences.

Keep the currently published negative result: the bounded-recovery fix restored a regression but produced no additional acceptable answers on either 225-turn panel. Do not present the trace inventory or a successful generated component test as broad question-answering improvement.
