# Diagnostic proposals

Keep confirmed reader errors in the [failure archive](../fails/README.md).
Use this directory for unresolved diagnoses, candidate remedies and their
validation. A tool miss establishes where execution stopped. Compare the original
text, context, syntax, semantic goal and typed observation before attributing
the failure. The grouped numbers here describe their cited evaluations and
should not be added across overlapping captures.

| Boundary | Proposal | Owner |
| --- | --- | --- |
| Original text → syntactic reading | [Syntax](syntax.md) | Upstream syntax reader |
| Syntax and dialogue context → intended goal | [Semantic goals](semantic-goal.md) | Upstream semantic formalizer |
| Faithful goal needs absent evidence or vocabulary | [Missing data](missing-data.md) | Knowledge ingestion and source owner |
| Faithful goal lacks a permissible plan, executable contract or visible result | [Knowledge, tools and planning](downstream.md) | Goal-to-tool and client presentation |

All proposed wires are test or diagnostic material. The runtime consumes
independently sourced or reviewed knowledge. A proposal from a failure should
be evaluated on a group of distinct, held-out inputs before it shapes behavior.
