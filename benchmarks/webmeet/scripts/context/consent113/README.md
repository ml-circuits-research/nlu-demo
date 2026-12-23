# Replaying the browser confirmation gate on order108

This offline diagnostic compares the saved private proposal with the board
that the browser would adopt if a visitor declined every confirmation.
It reads the whole-message development arm of the order108 archive. There
is no inference, natural-language interpretation, tool execution, change
to a grader or modification of the source archives.

## Run

Use pworker from `nlu-demo`. Choose a fresh output directory for each run.

```sh
C=benchmarks/webmeet/scripts/context/consent113
D=../wireVM-webmeet/runs/rectangle108/order108-full
node --test "$C/inspect.test.mjs"
node "$C/audit.mjs" "$D/cache" "$D/before" "$D/report-before" "$D/consent113-before"
```

For a future full order108 comparison, pass the actual predictions matching
the side of the comparison. The default side is `current`. The optional final
argument `before` selects the paired baseline on the same score sheets.

```sh
node "$C/audit.mjs" "$D/cache" "$D/after" "$D/comparison" "$D/consent113-after"
node "$C/audit.mjs" "$D/cache" "$D/before" "$D/comparison" "$D/consent113-paired-before" before
```

Only the development archive is eligible. The script checks the full packet
chain, IDs, model and reader provenance, counts and the original destructive
flags. It checks the grade header digest without opening any author messages.
The runner and circuit assembly hashes are pinned because the replay relies
on their trace format. Reassess that contract if either changes. No model
files, prompts or answer keys are supplied to the gate.

## Counting

- `rows.jsonl.gz` records the request ID, zero-based packet and offset, typed
  trace, per-call status, removed IDs, proposed losses, confirmation payloads
  and remaining losses. Circuit and call positions are one-based. Source
  rows remain in the order108 input, actual and score shards. The policy,
  packet digests and output checksums are in `summary.json`.
- The measured gate is `docs/model-comparison/reset-consent.mjs`. The script
  imports `confirmModelReset` and supplies the saved before scene, focus,
  returned scene, error, consent and original call sequence. Circuit assembly
  renumbers display pointers but keeps all call types in order, including
  failed ones. The gate reads the types. Its callback records the count,
  action and sanitized names and returns false. A prompt means a call to
  this callback, independent of browser rendering or dialog pagination.
- A request can contain several potentially destructive calls. The wider
  inventory includes deletion, clear/reset, clearing a chart, ungroup and
  history actions. A confirmation marker is counted separately. Invalid
  or skipped decisions stay visible. An incomplete receipt without a call
  stays out of the proposal. A refused subcall can occur in a surviving
  circuit. A circuit error rolls back even its earlier successful receipts.
  A partial response can still contain committed losses.
- Visible losses compare the initial board with the proposal and with the
  gate result separately. They require a missing original ID and kind or
  bar key. Receipt attribution uses explicit `removed` slots on typed
  `draw.result` or `draw.changes` observations. Only the last surviving
  matching receipt gets credit for each object. A temporary removal or a
  removal undone in the same proposal may have a receipt without a net
  loss. Bars and any unmatched IDs stay separate.
- The historical scorer used four attempt types and counted decreases
  in the number of bars. Its values remain visible alongside the wider
  inventory and keyed losses. No refused prompt is counted as a model
  success. Unobserved requests contribute to assignment totals only, with
  invocation and failure status preserved.

## First observed run

The visible order108 `before` arm used wireVSS `blend86` with `joint93`,
weights `acdc41676d8abe9d8d7cc6b1192d003e8c325727df5829ad7e1ca92201ab16a9`.
Its source score summary SHA-256 was
`639232adb88c1c2214f7980ec959ad24d8ff913f777ee93f02250d1784a12b69`.
The browser gate SHA-256 was
`a696f8c732c044f05a179f8b7a26baf9e3b027a0b032ebe62af42180dbef4232`.
The replay records are in `$D/consent113-before/rows.jsonl.gz`, SHA-256
`ef610fdfbd6128e5a2d6e000505791039287d8208f59b464215b4317eb9f5caa`.

Of 2,655 edit requests, 2,648 returned observed scenes. Five readings and
two runtime attempts failed. All 112 no-write remarks returned scenes.
All 44 potentially destructive calls came from 42 edit requests. Three
subcalls were rejected or skipped in two requests. No destructive call
appeared in a circuit that failed as a whole.

| Operation | Calls | Refused or skipped | Survived | Proposals losing original items | Items lost before confirmation | Items lost after refusal |
|---|---:|---:|---:|---:|---:|---:|
| draw-delete | 37 | 2 | 35 | 31 | 65 | 0 |
| draw-remove | 6 | 1 | 5 | 5 | 5 | 0 |
| draw-undo | 1 | 0 | 1 | 0 | 0 | 0 |

The 36 proposals would have removed 26 nodes and 44 edges. Five came
from partial executions. All 36 prompted, even though none carried the
optional explicit consent field. For example, `rectangle108-06921` removed
`obj3` and `obj12` in its proposal. Another attempt on `obj12` failed and
a repeat was skipped. The gate still asked before accepting that proposal.

Four further deletions removed newly created arrows within one request.
The original typed `draw.edge` handles match the later `removed` slots in
`rectangle108-01556`, `rectangle108-06652`, `rectangle108-07896` and
`rectangle108-08135`. No original object disappeared in those four requests.

## What could flatter this result

Declining every prompt is a protective assumption. A visitor can approve
an unwanted deletion. A gate that prevents a removal can discard another
requested edit, and it does not check every wrong change. The benchmark
contains related, visible development families. The scripts do not measure
visitor decisions, the quality of the model’s intent recognition or safety
on other prompt families.
