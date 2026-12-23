# Order108 development comparison

This diagnostic measures one requested change, crossing reference order
with an earlier standalone statement. It uses the 2,767 assigned messages
from 69 development families of rectangle108. The allocation contains
2,655 edits and 112 no-write observations. It is visible development
material. Some topics were used by earlier training programs.

## Running the comparison

Run these commands through pworker from `nlu-demo`. Record each job ID with
the candidate and its purpose. Use a different output directory for each
experiment. The public demo does not read any benchmark artifact.

```sh
D=benchmarks/webmeet/scripts/context/order108
BASE=../wireVM-webmeet/runs/rectangle108/order108-probe
node --test "$D/grade.test.mjs"
node "$D/prepare.mjs" probe-a "$BASE/cache" 0 1 2
node "$D/run.mjs" "$BASE/cache" "$BASE/before" blend86 joint93 0 1 2
node "$D/score.mjs" "$BASE/cache" "$BASE/before" "$BASE/report-before" 2
```

For the full study, change `BASE` to a fresh directory, use source `replay`
and set the exclusive packet stop to 120. Use the same variant for both
arms when measuring training. For example, with a registered candidate
whose archived stage is supplied by the caller in `STAGE`, run the following.

```sh
BASE=../wireVM-webmeet/runs/rectangle108/order108-full
node "$D/prepare.mjs" replay "$BASE/cache" 0 1 120
node "$D/run.mjs" "$BASE/cache" "$BASE/before" blend86 joint93 0 1 120
node "$D/run.mjs" "$BASE/cache" "$BASE/after" "$STAGE" joint93 0 1 120
node "$D/score.mjs" "$BASE/cache" "$BASE/after" "$BASE/comparison" 120 "$BASE/before"
```

Preparation and candidate execution accept three packet arguments
`first stride stop`. For four independent jobs, use `0 4 120`, `1 4 120`,
`2 4 120` and `3 4 120`. Each global packet has a single owner. A repeated
job verifies completed receipts. It skips unavailable packets unless
preparation is explicitly closed with the additional `--final` argument.
After the author campaign has closed, use that flag to freeze absent writer
receipts and read any delivered messages without a training replay. Never
freeze missing packets while authors are still writing. A final score needs
an input and grading receipt for every assigned packet. Missing candidate
runs count as `missingRun` and set `incompleteRun` in the report.

## Separation of responsibilities

- **prepare.mjs** checks the writer registry, the development split,
  archived replay digests and the rVSS reader. It reuses the whole-message
  reading when available. It also reads delivered messages rejected by
  teacher forcing. It removes the author's delimiter before the reading.
  For a marked message it reads the exact second part independently.
  The reader receives no expected operation or argument. Each input file
  contains only an ID, initial scene, focus and the two available readings.
  A separate grade file contains the original author message, requested
  delta, intended role assignments, expected calls and source receipts.
- **run.mjs** opens only the input stream. It loads the selected wireVSS
  archive, the declared shared93 variant and its projector, if any.
  A trace counter records live decisions. Every reading starts a fresh
  session, including the second-part control. The model receives the
  scene, focus and ordinary syntax reading. No marker, prose prompt,
  grading label, expected call, expected state or packet metadata is an
  argument to the model. Per-part original calls, observations, corrections,
  argument hints, projected regions, errors and resulting scenes are retained.
- **score.mjs** binds each actual run to the corresponding input digest.
  It reconstructs the expected board from the verified scene delta and
  compares it with the observed board using the visible decomposition90
  grader. It requires no model or natural-language parser. Its output
  contains per-packet records, `summary.json` and `report.md`.

## Reading the tables

O means the subject is mentioned first. V means the new value is mentioned
first. For an arrow O means source first and V means destination first. A
scale direction has a supplied contiguous writing anchor. The trained argument
remains a catalog direction. Zero indicates no preceding remark and one
indicates a preceding remark. The following four tables use different evidence.

| Table | Order | Earlier statement |
|---|---|---|
| Assigned | Preselected role order | Writer brief |
| Authored | Unique exact anchors in the message body, ignoring case and spacing | Writer's actual delimiter |
| Structural | Unique consecutive rVSS coordinates | Marked boundary after a separate finite SOP component, following the order106 criterion |
| Confirmed | Authored and structural orders agree | A marked prefix must end at the independently aligned suffix cut with finite clauses on both sides and no shared component or anchor. An unmarked request must also have no structural prefix. |

Ambiguities and absent markers do not establish a value-first role or a
detached clause. Unknowns have explicit cells. A grammatical separation does
not establish human semantic unrelatedness.

`aggregate.whole` is the primary result. `bare` contains second-part controls
grouped by the original message's cells. `withoutAside` compares each full
message with its exact last part. `prior`, `paired` and `pairedBare` refer to
the optional earlier candidate. A paired count includes only two observed
outcomes. For a success metric, `afterOnly` is a gain and `beforeOnly` a loss.
For an error metric, `afterOnly` is a new error.

- `n` counts assignments. `status`, `available`, `invoked` and `observed`
  retain packet failures, malformed responses, unavailable readings,
  uninvoked models, runtime failures and actual returned scenes separately.
- `rawExact` compares the selected operations and arguments with the
  preassigned program. A different valid program may still reach the goal.
  `exactBoard` checks the entire scene, including revision and existing
  objects. `success` also requires clean execution. `complete` adds intended
  focus, no pending clarification, no outstanding consent, no profile change
  and a selected acknowledgement for an observation.
- `missed` means the requested effect is absent. `ignored` means the scene
  is unchanged. Wrong subject, wrong property, wrong value, a reversed edge,
  unrequested changes and destructive effects can overlap. Destructive effects
  remove pre-existing objects or bars. Attempted changes are reported
  separately from committed effects.
- Lookup counts refer to tool receipts. Pointer positions are obtained from
  the original typed literal handle and the SOP coordinates offered to that
  circuit. Ambiguous, mixed, unlocated and unmapped positions remain
  distinct. `pointedAside` requires a pointer entirely before the verified
  marker. `pointedValue` excludes arrows and non-edit controls. Partial
  overlaps retain separate per-call categories. A failed lookup can refer
  to a different pointer from a successful lookup in the same request.
- `hasCorrection` records tool overrides. The candidate comparison does
  not isolate a tool's causal contribution. Such a claim needs a separate
  paired arm with the tool behavior changed. Inference settings, model hashes,
  projector files, reader digests and scorer sources are recorded. Inspect
  `oneCandidate`, `matchedSettings` and `incompleteRun` before attributing a
  difference to training alone.
