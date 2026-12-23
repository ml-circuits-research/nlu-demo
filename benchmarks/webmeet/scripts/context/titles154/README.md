# Where do the names of new nodes disappear?

[Paired findings](COMPARISON.md) · [Paired tables](../../../results/context/titles154/paired/report.md) · [Opening audit](../../../results/context/titles154/paths100/report.md) · [First findings](FINDINGS.md) · [Protocol](PROTOCOL.md) · [Supplement on case and literal flags](SHAPES.md) · [Original experiment](../sketch139/README.md)

This is a **post-hoc analysis of visible development data** on an initially empty board. It reads every archived assignment in sketch139. It uses the requested titles only for accounting after inference. It does not execute a reader, splitter, policy, editor, trainer or scoring benchmark. No code here runs in the demo.

The panel has 2,215 assignments from 69 themes, with 9,007 requested nodes and 7,112 directed arrows. It includes 219 failed teacher rows. See [sketch139 coverage](../sketch139/README.md) for training overlap, missing syntax hashes and how the writer assignments were made. The original score stays in place.

## Reproduction

To check the arithmetic from the committed evidence alone, run the following from nlu-demo. This reads each row, reproduces every table in the primary report, checks the paired deltas when present and verifies the raw hashes and assignment IDs of the two supplements. It cannot authenticate the upstream calls or reconstruct the offers without the original archives.

```sh
S=benchmarks/webmeet/scripts/context/titles154
R=benchmarks/webmeet/results/context/titles154
node "$S/receipt.mjs" "$R/paths100"
node "$S/receipt.mjs" "$R/paired"
```

Use Node 22 in nlu-demo alongside wireVM-webmeet. The first join used Node v22.23.2, nlu-demo dependencies at `1c0f31644a23174766c8b1efa08d25d6b711cdf4` and wireVM-webmeet at `2b4ec900c5b5617295b15df0324951add0c25631`. Each result records the actual SHA-256 values of the input packets, policy, runner files, archive support and projection dependencies. The later comparisons can have different runtime hashes. Bring the original archive directories separately if the local runs are absent. The checksums alone cannot recreate a missing run. Keep the raw benchmark run separate from the committed derived observations.

For a byte-for-byte reproduction of the **first analysis only**, use nlu-demo at `406bcf6a7f10079726cefd5a01b8439a1d858813`. Later versions added handling for unavailable candidate projections in `evidence.mjs` and `report.mjs`. Both files are hashed by the audit. The original paths100 run has no such unsupported projection. Its arithmetic remains verifiable with `receipt.mjs` on the current version. From the root of nlu-demo at the pinned revision, verify using all 96 input, grade, actual and score packets. A replay of the audit needs the same receipt paths relative to the archive root. All writes use fresh output directories. To generate a separate copy, choose a new destination and omit `--verify`.

```sh
S=benchmarks/webmeet/scripts/context/titles154
R=benchmarks/webmeet/results/context/titles154
D=../wireVM-webmeet/runs/sketch139
node --test "$S"/*.test.mjs
node "$S/audit.mjs" "$D" "$R/paths100" paths100=before@paths100 --verify
node "$S/signals.mjs" "$D" "$R/paths100" "$R/paths100-signals" paths100=before@paths100 --verify
node "$S/queries.mjs" "$D" "$R/paths100" "$R/paths100-queries" paths100=before@paths100 --verify
```

Use the current revision for the paired comparison and the additional unavailable-projection tests. The first analysis fixes `before@paths100` and the paired one fixes both arms of `report`. The same outputs can be verified by appending `--verify` to the first four commands below. The commands below are for fresh output paths.

```sh
node "$S/audit.mjs" "$D" "$R/paired" paths100=report@paths100 sketch127=report@sketch127
node "$S/signals.mjs" "$D" "$R/paired" "$R/paired-signals" paths100=report@paths100 sketch127=report@sketch127
node "$S/queries.mjs" "$D" "$R/paired" "$R/paired-queries" paths100=report@paths100 sketch127=report@sketch127
node "$S/delta.mjs" "$R/paired" "$R/paired-delta.json"
node "$S/receipt.mjs" "$R/paired"
```

Each candidate argument is a directory under the input root with an optional score directory and column. With no explicit score, the script checks for matching complete archives in `results`, `before` and `report-<run>`. A raw-only result remains usable when the official comparison has not run. The audit always requires complete candidate packets and the original population signature. It never fills in a missing packet from another run. A missing visitor message or an actual error recorded in a packet remains in the report.

## New architecture comparisons

For [open153](../open153/README.md), keep the original cache at `$D/cache`. Point the audit at the raw sibling runs. Keep their original stage directory names. The original score adapter recognizes only the historical columns. The additional `open.mjs` cross-check reads genuine stage names and both policy signatures directly from the separate open153 report. It never relabels a stage or changes either set of receipts. The official report is required only for the last command.

```sh
BASE=sketch127
ARM=names152
W=../wireVM-webmeet/runs/open153
J="$R/$BASE-$ARM"
node "$S/audit.mjs" "$D" "$J" "../open153/$BASE" "../open153/$ARM"
node "$S/signals.mjs" "$D" "$J" "$J-signals" "../open153/$BASE" "../open153/$ARM"
node "$S/queries.mjs" "$D" "$J" "$J-queries" "../open153/$BASE" "../open153/$ARM"
node "$S/delta.mjs" "$J" "$J-delta.json"
node "$S/open.mjs" "$J" "$W/$BASE-$ARM"
```

Use only registered matched pairs for the open153 cross-check. It verifies the schedule pair, report signatures, packet digests, exact assignment order, node bits, hits, extras, missing nodes and missing endpoints for each stage. A change to the production menu such as a count-based create, implicit link-end creation or a different source partition requires a separate protocol. This audit is for the ordinary wireVSS input4 joint93 menu with boundary92 and nominal spans.

## Reading the evidence

* `summary.json` contains `population` and `locks`, the aggregate `turns`, `titles`, supplemental `follow` counts per run, and observed-only `pairs`. The difference fields list changed policy settings, executable sources and runner hashes. The recorded policy did not hash some of the code used to reconstruct candidates. Those files are listed under `notPinnedInOriginal`. Their current digests are separate. The source-order reconstruction must still exactly equal the recorded regions.
* `rows.jsonl.gz` contains one record per assignment in packet order. `assignment.goals` records exact labels, occurrence intervals and incident-arrow counts. `outcomes[stage].events` links a typed choice to the receipt and changes. Indices for parts, events, assignments within packets and goals are zero-based. The original in-part receipt `pos` is one-based. `retry` is the specific immediate repeated rejection followed by a skipped terminal step. Geometry is local to the indicated part. `final` lists actual object identities and names before any counterfactual UI refusal.
* `titles[i]` follows one goal from an exact spelling, whole input and actual projected offers through raw attempts, verified publications, refusals, later changes, and final membership. A null entry means no reliable returned state. A missing projection does not erase the returned scene. `callsElsewhere` means the name was legally available in parts that had no create attempts. `otherNameSelected` can also occur when every available slot was used for another correct name. It does not identify a specific wrong substitution.
* The opportunity bound freezes the actual non-retry draw-node slots. The proof uses maximum matching across candidates and projected slots. It estimates a ceiling on **distinct raw exact node hints at those slots**. Tool corrections, other publishers and effects on later actions are outside that ceiling. The order of losses is fixed in the protocol. This decomposition and the missing-final-title partition answer different questions.
* `signals.mjs` reads the checked raw observations, verifies their stage and archive signatures and records separate hashes, per-part collisions and per-choice fields. Its use of source-order case and literal flags is descriptive. It never evaluates the raw visitor string. See [SHAPES.md](SHAPES.md) for the limits.
* `queries.mjs` is a separate inspection after the first count of missing names used for lookups. It uses the first exact non-retry query per requested title, even when the title eventually appears on the board. It checks the raw pointer, tool wire, receipt, linked outcome, previous publications, resolved query and later same-pointer attempts. The outer `hit` or `missing` key refers to final membership. The inner key refers to the first lookup's status. `unalteredUnresolved` requires an exact literal, matching source hint and resolved title, the current offer in that part, an intact trace, no previous matching node at that step, no rule override, missing status on both hint and result, and no matched objects. A lookup can match an edge or another object without a known node label. The audit preserves that uncertainty. The paired table conditions on first queries in each direction.
* `delta.mjs` checks a matched accounting identity on requests with both observations and both opportunity bounds. For each stage start with all titles. Subtract the slot shortage, remaining absence of candidates, part mismatch and raw choice gap. Then subtract exact selections lost on the final board and add final hits with no exact selection. Subtract the earlier identity from the later one to recover the change in final hits. A positive contribution means that the corresponding gap shrank, or that final hits without an exact hint increased. None of these differences is a causal attribution. Cases with a missing observation or unknown bound are counted separately. Clusters by change in attempt count use both outcomes and are descriptive.
* Verification compares the exact summaries and the uncompressed row hashes. The audit uses concatenated gzip members. A standard streaming gzip reader such as `gzip -dc` reads the entire file. A reader limited to the first member would see only the first packet.

The independent tests use small fabricated typed records to check data accounting, receipt identity, retry and rollback logic, corrections in both directions, repeated and missing spans, maximum matching, absent observations and candidate collisions. They contain no model inputs or examples for training.
