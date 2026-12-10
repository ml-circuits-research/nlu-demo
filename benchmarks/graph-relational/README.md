# Typed graph composition from complete semantic goals

This benchmark checks the symbolic component with 240 source-generated
positive cases. It supplies complete semantic goals with explicit Wikidata5M
entity and relation IDs. It bypasses the English reader and ordinary chat.
The sample excludes the 12 seed entities in the toolkit development panel.
Every remaining seed entity appears in at most one case.

| Relations per goal | Cases | Exact terminal target set and source rows | All relation observations match source rows | Original runtime |
| --- | ---: | ---: | ---: | ---: |
| 2 | 80 | 80 | 80 | 1.82 s |
| 3 | 80 | 80 | 80 | 2.33 s |
| 4 | 80 | 80 | 80 | 2.79 s |
| Total | 240 | 240 | 240 | 6.94 s |

The original run averaged about 29 ms per goal on a local Node process with
an open SQLite database. The elapsed time includes creating the thinking
session and submitting each circuit. It excludes language processing,
SQLite opening, network transfer, and any preceding dialogue.

## Sampling and scoring

For each relation count, the selector hashes
`indexed-relation-independent-v2:<length>:<draw>` with SHA-256. It uses the
first four bytes to select a raw source row and takes that row's subject as
the seed. For each hop it considers the distinct predicates in the first
80 outgoing rows ordered by predicate, object and row. It rotates that list
using the next byte of the draw hash and uses the first predicate whose
bounded edge set is suitable. An intermediate must have exactly one target
with outgoing edges and must not revisit an earlier entity. The final
relation may have multiple targets. Each relation's full set must fit within
16 source rows. Failed draws are skipped and the first 80 complete paths per
length are retained. This deliberately samples resolvable paths.

The runner renames the registered providers and gives the session only the
seed ID and sequence of property IDs. It checks the supported terminal
fact's exact target set, predicate, subject, raw row IDs and graph revision.
Separately, the `causal` result field checks the presence of a matching typed
relation observation for every expected hop, with the exact targets and
source rows. The check imposes no tool order. The run uses a limit of eight
operations and cost 16 per goal. The checks measure source-supported result
and observation fidelity conditional on complete input. English
understanding, name ambiguity, negative cases, ordinary dialogue, and
language model comparisons are outside this benchmark.

## Reproduce

Use Node.js with `node:sqlite`, the toolkit with standard dependencies
installed, and the local indexed graph built from the same raw snapshots.
Run these commands from the demo checkout with a fresh output path for each
script.

```sh
node benchmarks/graph-relational/freeze.mjs /path/to/graph.sqlite /tmp/recreated-panel.json
cmp benchmarks/graph-relational/panel.json /tmp/recreated-panel.json
node benchmarks/graph-relational/run.mjs /path/to/graph.sqlite /tmp/replay-results.json /tmp/recreated-panel.json
```

The scripts default to a sibling `goal-to-tool` checkout and accept an
explicit toolkit path as their last positional argument. The runner defaults
to the checked-in panel if its third argument is omitted. The first reviewed
implementation was toolkit `ca29cc4`. The source graph and alias digests
are embedded in the panel and checked when opening SQLite. The frozen
panel's SHA-256 is
`8f1beab4349f1d8a7a59770503b36bd12624d26791a942cb8f9dbc7dc276a5e5`.
`review-summary.json` preserves the original review counts, timings, and
digest of the detailed results. A replay generates detailed outcomes locally.
