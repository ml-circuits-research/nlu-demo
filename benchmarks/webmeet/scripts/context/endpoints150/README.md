# Both ends right

An additive offline drawing diagnostic for the two developer-visible
[networks115](../networks115) and [sketch139](../sketch139) panels.
[Read the frozen protocol](PROTOCOL.md) and the
[first archived comparison](FINDINGS.md). The existing benchmarks retain
their original scoring. Nothing in this directory runs a reader, a policy,
an executor or a training job.

## Reproduce from nlu-demo

Use the archived directories from the sibling wireVM-webmeet repository.
The first invocation requires a fresh output directory with an existing
parent. Run the CPU jobs through pworker. To verify existing outputs, append
`--verify` to the same command. Verification reopens every input and score
packet, repeats the joins and compares the output hashes, including the
decompressed records.

```sh
S=benchmarks/webmeet/scripts/context/endpoints150
N=../wireVM-webmeet/runs/rectangle108/networks115
K=../wireVM-webmeet/runs/sketch139

node --test "$S"/*.test.mjs
node "$S/audit.mjs" networks115 "$N" "$N/endpoints150-a" \
  paths100-joint93 paths100-joint93-base145 paths118-joint93
node "$S/audit.mjs" sketch139 "$K" "$K/endpoints150-a" paths100=before@paths100
```

The command signature is
`node audit.mjs PANEL ROOT OUTPUT RUN[=SCORE@FIELD] [RUN2 ...] [--verify]`.
The root contains the original `cache`. Supply one or more complete
actual-packet directories, relative to that root or absolute. The directory
basenames identify runs and must be distinct. Order determines before and
after for every pair. No conclusion requires a particular run name.

Additional joint93 arms can be compared when their recorded actual packets
are available. For example, use the following shell form with the **actual
directory paths** of the synchronized control, occurrence-only and pair
supervision recordings. Use a distinct output per panel. The archived
paths100 and sketch127 stages can also be listed as additional arms.

```sh
node "$S/audit.mjs" networks115 "$N" "$N/endpoints150-comparison" \
  paths100-joint93-base145 "$CONTROL" "$OCCURRENCE_ONLY" "$DIRECTED_PAIR"
node "$S/audit.mjs" sketch139 "$K" "$K/endpoints150-comparison" \
  paths100=before@paths100 "$CONTROL_SKETCH" "$OCCURRENCE_SKETCH" "$DIRECTED_SKETCH"
```

* Each run must be a complete, single-policy wireVSS input4 joint93
  archive with the same five parameter options, boundary92 projector
  and registered reader. No archived text or target enters inference.
  The archive join checks every compressed and decompressed payload hash,
  header, position, assignment ID, scene digest and packet order. It
  enforces the frozen networks115 cache digest or sketch139 population pin.
* The networks115 default score directory is `report-RUN`. An explicit
  score column is `current` or `before`. For sketch139 the search order is
  `results`, `before`, then `report-RUN`, with column `paths100` or
  `sketch127`. Only a complete column with the same actual packet hashes
  is accepted, even if a paired report was written before another arm
  was available. A requested explicit score must exist and match.
* A new run with no matching score keeps observable final names, directed
  edges, extras, changed or lost objects, execution statuses and questions.
  Clean semantic and strict grades, full unasked changes and browser
  consent counterfactuals remain unavailable. With archived scores, the
  independent checks include every node and arrow bit, reverse and missing
  details, extra objects, losses, original changes and call refusals.
* [Assignment](observe.mjs) keeps graph degree, SOP intervals, initial
  names, first proposed lookup, first arrow, first intervention and all
  annotated attempts. The helper in [first145](../first145/trace.mjs)
  tracks actual prefix object identity. A confirmed view needs a matching
  result, typed call and edge. An intervention can be an indirect lookup
  without an explicit override. The first retained view can come later
  than the first proposal's own result.
* [Matching](match.mjs) uses a dynamic program over consumed goal sets.
  Each offered pair is consumed at most once. A lexicographic objective
  preserves exact hits, reverse pairs, one correct role, self attempts,
  wrong-role overlaps and finally single-goal unrelated pairs. Tied
  allocations are combined by taking the union of alternatives for each
  goal at identical optimum and identical consumed set. Arbitrary choices
  among those marginals need not be jointly possible. Turn-level counts
  remain exact under the declared objective. The independent test checks
  all 2,916 one- or two-goal, two-offer fixtures on three distinct labels.

## Output

`report.md` provides readable margins, interventions and paired gains and
losses. `summary.json` preserves every policy, input, code and raw header
digest, group counts and paired transitions. The report has separate
per-goal and per-turn units. In `stages.RUN.goals`, `graph/` and `mention/`
refer to an individual pair. `turnGraph/` and `turnMention/` condition
on the entire request. `initialCross/` combines initial availability
with both repetition factors. `available/` groups only observed goals by
the final board, a model-dependent condition. Zero entries can be absent.

`rows.jsonl.gz` has one member per input packet and one record per original
assignment. Standard gzip decoders joining members recover the JSON lines.
A record has `assignment` and `outcomes` keyed by the run basename.
`assignment.packet` and `offset` locate an original input. `goals[i]` and
`outcomes[run].edges[i]` identify the ordered goal and its observation.
An unobserved goal has a null outcome. For an observed goal, `proposed`
options index `arrows.filter(e => !e.retry)`, `retained` indexes `effects`,
and `delivered` indexes `boardEdges`. Option −1 means that an optimal
allocation left that goal unmatched. `unallocated` lists candidate indices
unused in every optimum for those three stages respectively. An individual
attempt's `index` is its zero-based call index over the turn, `part` is
zero-based and `position` is one-based within that part.

Full source trace and score packets remain required for reproduction.
The compact rows are diagnostic evidence and cannot substitute for inputs.
