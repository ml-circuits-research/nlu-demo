# Confirmed errors in mixed captures

References to arrays use zero-based positions. Natural Questions references use source row identifiers. The 33 observations below stay in their original captures so surrounding controls and actual outcomes remain available.

| Capture | Confirmed observations | Error shown in the semantic goal |
| --- | --- | --- |
| [Dialogue](../benchmarks/diagnostics/dialogue.json) | `evidence[1, 2, 7, 8, 15, 19]` | Temporal scope becomes manner, numeric inputs become possessors, or an explicit scope correction is lost. |
| [Acceptance](../benchmarks/diagnostics/acceptance-v2.json) | `candidates[1, 4, 14, 17]` | Mean inputs become possessors or the operation is read as a proper name. |
| [Confirmed-source replay](../benchmarks/diagnostics/confirmed-source.json) | `evidence[1]` | A contextual authorship question becomes a statement before the confirmed reread. |
| [Encyclopedia](../benchmarks/diagnostics/encyclopedia-readings.json) | `rows[0, 1]` | A direct question becomes a statement or one work title becomes two themes. |
| [Supplied passages](../benchmarks/diagnostics/supplied-passage-readings.json) | `rows[0, 1, 3, 5]` | A coordinated question gains an assertion, a single question becomes two disconnected queries, the main predicate changes, or the requested destination becomes a literal. |
| [Natural Questions runtime readings](../benchmarks/diagnostics/nq-runtime-readings.json) | Primary source rows 364, 798, 850, 1001, 1408, 1550, 1782, 1821, 1884, 2213, 2694, 2729, 3267 | The selected pipeline emitted invalid semantic-goal circuits, including wrong value kinds, invalid references, and empty wires. Some change with spelling disabled. |
| [Natural Questions routing contrasts](../benchmarks/diagnostics/nq-runtime-readings.json) | `routingContrasts` source rows 562, 2725, 2866 | Questions become claims or a public geography question acquires the user as possessor. |

[Expected semantic-goal proposals](expected-semantic-proposals.json) reference
all 33 indexed observations. A proposal may disclose an omitted type constraint
where the schema only admits the bare interrogative role. Cases with ambiguous
source identity, missing shared-participant bindings, or unrepresentable
fractional constraints carry review notes instead of a circuit.
