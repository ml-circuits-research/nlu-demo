# Typed clarification with complete semantic input

This comparison isolates the downstream protocol. It uses 240 complete
semantic property circuits generated from uniformly sampled rows of the raw
graph, with seed 2510274. Each scenario specifies an intended source entity
and property. The simulated user may choose that ID only when the current
question offers it. The object value stays outside the request and reply.
The language reader is bypassed.

| Final supported result | Before clarification | Typed clarification |
| --- | ---: | ---: |
| Correct terminal value and matching source edge | 69/240 | 163/240 |
| Unresolved or blocked | 171/240 | 77/240 |
| Solved with an incorrect expected source/value | 0 | 0 |

Ninety-five scenarios selected an offered ID, producing 94 additional
complete results. This population included 147 relation-alias ambiguities
and zero detected entity-alias ambiguities. It exercised one selection per
resolved case. Separate library and ordinary Node tests cover two successive
entity/relation selections, stale sources, cancellation, invalid replies,
snapshot restore, cumulative budgets and substitute providers.

The outcome checks the final answer's exact object ID and its source edge,
including subject and predicate. It imposes no tool order. Both arms use
the same named-property goal and dataset. The graph provider is renamed.
The base catalog provider has no source here and can report a miss.
This is a source-generated protocol test. It provides no score for English
understanding, open-domain dialogue or equivalence with a language model.

## Reproduce

Use a complete local graph SQLite pack and separate source checkouts.
The compared implementations correspond to toolkit 4c83bc6 and 4d2dd27.
The runner takes the earlier checkout, later checkout, database and a new
result JSON path as its four positional arguments. Both checkouts need the
normal Node dependencies. It records exact scenarios, source row identities,
visible answers and final outcomes.

The sampled source data is independent of the public question panels.
Generated cases and expected values stay in benchmark output.
