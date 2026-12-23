# Directed networks from whole requests

This is a visible development benchmark for creating directed diagrams in one
turn. Every case has one authored message, the actual starting scene, its focus,
and a typed plan fixed before the author saw the task. There is no conversation
history. The development families come from the frozen paths100 collection.
The existing graph113 diagnostic studies the shorter stories35 recordings.
These cases exercise a separate source and keep failures in the denominator.

## Frozen population

The SHA-256 of `wireVM-webmeet/tests/lineage/simulation/paths100/collection.json`
is `49a6181ec13b5826d9e36f255c6908ece01d63accff39a4ac0cb06da1495dd6d`.
The assignment and replay sources are in
`sop-llm-dataset/datasets/common/simulation/batches/paths100/`. Use the
collection's development parents and its effective stream per packet.
The initial plan pool was marked for training before the family split.
The collector reserved 69 development families by SHA-256 before packing.
Both planned-program and recovered-stream evidence remain available.

| Starting situation | Assigned | Readable | Whole teacher replay succeeded | New nodes requested | Directed arrows requested | Explicit styles |
|---|---:|---:|---:|---:|---:|---:|
| Empty board | 235 | 229 | 225 | 852 | 646 | 118 |
| New network among unrelated objects | 228 | 225 | 214 | 880 | 686 | 121 |
| Missing first source | 232 | 228 | 216 | 232 | 561 | 125 |
| Missing first destination | 206 | 204 | 193 | 206 | 499 | 97 |
| All endpoints present | 907 | 890 | 871 | 0 | 1,756 | 0 |
| Remark with no edit | 499 | 494 | 493 | 0 | 0 | 0 |
| Total | 2,307 | 2,270 | 2,212 | 2,170 | 4,148 | 461 |

These are allocation counts. The 95 failed whole teacher replays remain in
the benchmark. The writer's `|||` separators are stripped and the resulting
parts are joined with one space as in the original reading contract. An
unexpected part count does not suppress an available message. There are
2,259 identical whole readings with the pinned SOP reader. The same reader
handles the 21 further available messages. Eleven produced a reading and
ten failed. Packet 25 has 27 missing development messages. No text was
invented for them. The counts above are reproducible from the input and
grade shards. The SHA-256 of the ordered JSON list of paired header hashes
in the first cache is
`30ac82a1ce75073e1d0e1c4dda314d180ca6da988289e268ccb85801700a4f7f`.

## Run through pworker

Launch each job from `nlu-demo` with the four active repositories side by
side. Record each job ID, purpose and stage. No network service is needed.
Use the commands below as worker commands. Select a fresh path for any
change of weights, source revision, menu or settings.

```sh
C=benchmarks/webmeet/scripts/context/networks115
D=../wireVM-webmeet/runs/rectangle108/networks115
node --test "$C/measure.test.mjs"
node "$C/prepare.mjs" "$D/cache" 0 1 100
node "$C/verify.mjs" "$D/cache"
```

The cache preparation and inference commands accept a first packet number,
stride and exclusive stop. For four concurrent processes submit four jobs
with the final arguments `0 4 100`, `1 4 100`, `2 4 100` and `3 4 100`.
Give each packet a single owner. Completed packets are checked and reused
on restart. A missing input packet is reported and can be processed on the
next run. A shard includes compressed JSON lines and a JSON header with
checksums for compressed bytes and plain content.

Use the same cache and policy settings for each candidate. Each candidate
needs its own registered archive and sidecar, including its declared menu.
The loader refuses a relation107 archive without the matching typed extension.

```sh
node "$C/run.mjs" "$D/cache" "$D/blend86-joint93" blend86 joint93 0 1 100
node "$C/run.mjs" "$D/cache" "$D/paths100-joint93" paths100 joint93 0 1 100
node "$C/run.mjs" "$D/cache" "$D/relation107-joint93" relation107 joint93 0 1 100
```

The `place111` experiment is a variant. To isolate it, retain the same
candidate name, pass `place111` in place of `joint93`, and change the output
directory. Finish all shards of each compared candidate before scoring.

```sh
node "$C/score.mjs" "$D/cache" "$D/blend86-joint93" "$D/report-blend86-joint93" 100
node "$C/score.mjs" "$D/cache" "$D/paths100-joint93" "$D/report-paths100-joint93" 100 "$D/blend86-joint93"
node "$C/score.mjs" "$D/cache" "$D/relation107-joint93" "$D/report-relation107-joint93" 100 "$D/paths100-joint93"
```

The final optional directory is the earlier candidate's actual predictions.
A smaller stop or a missing prediction shard produces an incomplete report.
Use a separate directory for partial inspections. Always check `allPackets`,
`incomplete`, `oneCurrent`, `oneBefore`, `matchedSettings` and the exact
source differences before interpreting a paired result. Differences in
loader code, menu or policy parameters prevent a training-only attribution.

## Evidence and separation

- `prepare.mjs` checks the frozen assignment, family membership, packet
  order, reader hashes, recovered stream, original receipts, plans and
  whole readings. The input stream has only a row ID, scene, focus and
  current reading. Separate grade shards retain the authored wording,
  expected operations, target digest, author and teacher evidence.
- `verify.mjs` opens only the cache and static editor configuration. It
  reconstructs every target from typed original edits in a separate process,
  round-trips the scene through the SOP world codec and verifies the original
  pre-author effect digest and exact focus. This works even on missing or
  rejected utterances.
- `run.mjs` uses the same portable `loadCandidate`, source order, input4
  exchange projection, parameter rules and learned circuit selection as
  order108. It runs the policy in Node, without a UI, network or automatic
  approval. It reads no grade files. The prompt ID, author, assignment and
  teacher calls are never passed into inference. The trace includes the
  actual calls, hints, receipts, corrections, decisions, question observations,
  partial results, rejected calls and final proposal. Every run starts from
  an independent cloned world. A fresh policy archive fixes the candidate,
  and every packet records hashes of the runner and active sources.
- `score.mjs` joins only matching packet headers and IDs, checks the original
  world and the reference effect, then reads the saved proposals. It does
  not load a model or run an author, interpreter or reader. Each score packet
  pins the input, grade and actual headers. `summary.json` records source hashes,
  policy keys, packet hashes, status totals and paired changes. `report.md`
  is a condensed view. To inspect a case, find its ID in the score shard,
  then open the same packet and row in the three original streams.

## Interpreting the measures

- **Effects.** A named creation needs an added object with the exact original
  label. A directed arrow needs an added edge with the two exact endpoint
  labels in the required direction. Extra copies are reported. The first
  matching addition gets credit once. Styles are evaluated by requested
  field on the matching new node. Missing endpoints, misses with both
  endpoints present and reverse arrows are recorded separately.
- **Board.** Requested effects can all be present on a damaged board. The
  semantic result also requires preservation of all original objects by ID
  and attribute, including their positions. It compares content through the
  stories35 canonical board comparison. It permits different IDs, insertion
  order and automatic coordinates for new objects. Unexpected changes,
  unrequested additions, bars and layout changes are measured independently.
  A no-edit remark requires an unchanged board. Strict equality checks the
  complete scene including IDs, coordinates, order, revision and serial.
  `strict` also requires exact focus. Logical focus based on labels is separate.
- **Completion.** The clean measures require a complete policy trace, no
  partial, interrupted or failed step, no pending question, new profile
  observation or confirmation, and an acknowledgement for a remark.
  Question markers are typed responses, pending state, explicit parameter
  clarification, or a recorded interview question. The scorer never examines
  a question mark in the reply. The browser confirmation gate is replayed
  separately with automatic refusal. The original private proposal remains
  the basis of every accuracy score.
- **Denominators.** Assignments include unavailable and failed cases.
  Per-effect tables use observed requests, with assigned effect counts
  retained in the JSON. The `edits` groups count requested node creations,
  arrows and style changes. The `calls` groups include lookups and replies
  in the pre-author program. The policy may select another valid program.
  The `parts` groups count the original semantic parts. Paired deltas use
  only requests with both observed scenes. Other breakdowns include initial
  situation, graph, writer, traversal, layout and verification status.

## What could flatter these results

Each writer worked from an explicit assignment, which can encourage
predictable wording. A writer can also omit part of a requested change.
Families correlate multiple rows, and related topics may occur elsewhere.
Excluding unreadable requests from the observed effect tables may make
them look stronger. A correct final board can hide a failed substep.
Declining every destructive prompt is a protective assumption. This is
developer-visible material and must not be presented as a sealed benchmark.
