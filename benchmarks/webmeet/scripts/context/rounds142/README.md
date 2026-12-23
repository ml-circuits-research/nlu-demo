# Stateful drawing comparison

The [pre-registered protocol](PROTOCOL.md) applies to the open development
fold of rounds131. There are 1,384 assigned conversations, 1,384 selected
sketch127 openings and 2,768 follow-ups. The follow-ups request 5,850
individual effects.

## Run order

Run the commands from `nlu-demo` in the normal pworker jobs. Only preparation
reads any previously unprocessed visitor messages. The prediction jobs use
the portable model, the pinned boundary92 projection and the browser editor.
They need the matching rVSS asset to read each new assistant response.

```sh
D=benchmarks/webmeet/scripts/context/rounds142
W=../wireVM-webmeet/runs
R="$W/rounds142"
node --test "$D"/*.test.mjs
node "$D/prepare.mjs" "$W/sketch139/cache" "$R/cache"
node "$D/verify.mjs" "$R/cache"
```

The prepared cache is signed by its input and population SHA-256 hashes in
[contract.mjs](contract.mjs). The reference check validates all 4,152
target boards and the effect comparisons before either candidate runs.
Keep the existing cache when rerunning a worker. The selected openings all
have signed readings. Of the follow-ups, 2,703 use the archived SOP,
36 required a fresh reading, one already had a recorded reader rejection,
and 28 have no authored message. This leaves 4,123 readable visitor turns.

Use one job per stage for the pilot. Set `S` to `sketch127` or `rounds131`.

```sh
S=sketch127
node "$D/run.mjs" "$R/cache" "$R/$S" "$S" joint93 0 1 1
node "$D/verify.mjs" "$R/cache" "$R/$S" "$S" 1
```

For the full run, launch independent jobs with `i` from 0 through 4 for
each stage. Arguments after `joint93` are first packet, stride and exclusive
end. An already completed packet is checked against the exact source and
candidate hashes before reuse. One worker owns each packet.

```sh
node "$D/run.mjs" "$R/cache" "$R/$S" "$S" joint93 "$i" 5 60
```

Run the paired score after both stages finish all 60 packets. A trailing
exclusive end permits a clearly labelled preview over a complete prefix of
both runs. Use separate output folders for previews and final scores.

```sh
node "$D/score.mjs" "$R/cache" "$R/sketch127" "$R/rounds131" "$R/report"
```

## Audit trail

* `cache/part-N.input` contains conversation IDs, one opening ID and exactly
  three slots for the actual SOP readings, rejection or missing input.
  The corresponding `cache/targets/part-N.grade` holds the signed assignment,
  intended effects and reference states. Only the grader reads these targets.
* The candidate folders contain `part-N.actual.json` and
  `part-N.actual.jsonl.gz`. Each circuit records typed actions, observations,
  receipts, original hints, speaker history, reply syntax and the actual
  session returned by the browser. Undo and redo entries, prior state and
  ordered historical wires have identity proofs. A failed or blocked circuit
  cannot add an assistant turn to the adopted history. The private proposal
  is retained when a visitor declines the browser's confirmation.
* The report preserves a matched `part-N.score` pair for each packet,
  [summary fields](aggregate.mjs) in `summary.json`, and `REPORT.md`.
  The loader checks the compressed and uncompressed hashes, protocol, cache
  receipts, settings, source code and candidate identities. The audit checks
  endpoint order, projected incoming scene, per-call rows, final published
  object views, actual committed request and reply wires, browser composition,
  refusal handling and continuity across every circuit and visitor turn.
  A missing output packet or failed proof prevents a full score.
* To trace one edit, join rows on the conversation ID and use turn 0, 1 or 2.
  `effect.changes` is labelled on the adopted board. The separate
  `proposal` appears for a refusal. A matching new value on a different
  object is observable evidence of a possible wrong target. It cannot
  distinguish a bad pointer from another unrelated edit. Changes to other
  properties and lost objects are counted separately.

## Reading the counts

A complete strict success requires three clean exact boards and selections.
The final-only column includes recoveries. Local follow-up effects align
old nodes by exact unique names on the current board, preserve handles
through a rename and require fresh handles for additions. The scale check
uses the same width criterion as the pre-author verifier, holding the
original label and shape fixed. Placement and nudge checks use direction
and alignment. The exact board comparison independently checks the stored
coordinates and every other field. A blocked proposal earns no success.

Under `phrases`, 14 normalized texts recur on 23 development turns.
The corresponding IDs and the other conversations stay separate from the
exact input comparison. `physicalInputs` compares each actual pre-decision
prefix against the signed linked input4 features of 250,246 earlier rows
and 8,824 rounds131 additions. It keeps the two sources separate. Only
rounds131 trained on the additions. A single visitor message may contribute
multiple physical prefixes if it was split into circuits. The index never
participates in a prediction.

Reproduction also requires the original rounds131 ledger, overlap file,
exposure index, input4 traces and schedules in `wireVM-webmeet`, the original
sketch127 and rounds131 records in `sop-llm-dataset`, and the reader assets
identified by the input receipt. Keep the same revisions while comparing
the two candidates. Synthetic tests run offline and use no model weights.
