# Which end did wireVSS choose first?

This offline diagnostic reads **visible development** predictions and saved
scores from networks115. [The design](PREDEFINITION.md) was fixed before
examining further run artifacts. Keep the original benchmark and its score
as the reference. No policy, reader, tool, grader or training job runs here.

## Reproduce

From `nlu-demo` with the matching sibling repositories, use one or more
completed archives. Each needs its actual predictions and its existing
100-packet score report, including `summary.json`. The destination must be
new on the first call. Verification reads the same archives again.

```sh
S=benchmarks/webmeet/scripts/context/first145
D=../wireVM-webmeet/runs/rectangle108/networks115
node --test "$S/trace.test.mjs"
node "$S/audit.mjs" "$D" "$D/first145-a" paths100-joint93-base145 paths118-joint93
node "$S/audit.mjs" "$D" "$D/first145-a" paths100-joint93-base145 paths118-joint93 --verify
```

The syntax is `ROOT OUTPUT RUN[=REPORT] [RUN[=REPORT] ...] [--verify]`.
The default report directory is `report-RUN`. Each pair is compared in
argument order. Repeating a training stage under distinct run names allows
comparison of two snapshots of the same weights. Use contemporary controls
such as `paths100-joint93-base145` and `repair112-joint93-base145` first.
Check each `paired[comparison].diff` for changes in runner code, network,
loader, tools and scorer. Differences prevent isolating a training effect.
Matching hashes alone do not prove a causal effect.

The analysis checks the frozen input and grade packet hashes, reader, scorer,
wireVSS input4 joint93 settings, raw row identities, programs and family IDs.
It reaggregates the saved scores and requires equality to the complete
networks115 tables. It saves its own source and dependency hashes.

## Reading the evidence

- `report.md` shows broad assignment counts, per-goal outcomes and paired
  gains and losses. `summary.json` gives the full tables by stage and pair.
  `turns` counts requests. `edges` counts individually assigned ordered
  pairs. `turns[group].proposals` counts calls, including interrupted retries.
  Groups overlap. The empty cell of an event histogram has zero occurrences.
- `rows.jsonl.gz` holds one `{assignment,outcomes}` per original input.
  `assignment.packet` and `offset` recover the original row. Within an outcome,
  `choice.first` and `choice.proposal` index `events` from zero, with −1 for
  absence. Parts start at zero and call positions at one. `effects[index]`
  follows the original ordered goals, even for absent observations.
- A raw lookup needs an exact typed label handle and one live node to count
  as a named choice. A requested name still absent, an ambiguous alias and
  an unidentified hint remain separate. `direct` belongs to the tool's
  provisional resolution. `confirmed` requires a linked outcome and one
  matching object. `initialHint` requires the very first call. `firstHint`
  can follow other calls, including earlier failures.
- A source may also be a destination. Inspect both role counts. Two adjacent
  lookups and an arrow must be in the same part for the three-call analysis.
  The first arrow anywhere is counted separately. Its proposed direction
  uses the selected IDs. A confirmed effect requires a changed result and
  linked edge view in a retained part. Final hits come from the saved board.
  `firstArrowToFinal` shows their intersection. Column totals alone can
  hide recoveries and losses.
- Every assignment remains in the counts, including 95 with a failed
  reference replay. Absent and unreadable messages have unknown outcomes.
  Paired comparisons disclose how many observations are available on both
  sides. A gain in `unasked` means more unwanted changes.

## Historical check

The original `paths100-joint93` visible run used weights
`32f9f36eaaa8ffaf6dcc1888560261f54a22dced18552aa6a6ed3c1babdfd7c7`.
Its raw predictions are in `$D/paths100-joint93`. Its original score report
`$D/report-paths100-joint93/summary.json` has SHA-256
`c3e5937a4f3695fc25aff3e3c08d0e205455167a272e92ef2b74e02b2159a1ef`.
Use that run alone for this reproduction.

| Initial endpoints and requested edges | Assigned | Observed | No proposal | First proposal requested | First effect requested | All edges | Complete request | Unwanted edits |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| All drawing requests | 1,808 | 1,776 | 245 | 941 | 1,037 | 679 | 608 | 583 |
| All present, one | 533 | 522 | 56 | 391 | 404 | 404 | 377 | 34 |
| All present, several | 374 | 368 | 13 | 238 | 254 | 122 | 105 | 130 |
| All absent, several | 387 | 379 | 58 | 146 | 163 | 13 | 8 | 266 |

Of the 238 correct first proposals with several requested edges and all
endpoints present, 117 finished all edges, 120 finished some and one finished
none. Five other requests recovered all edges. With all endpoints absent,
only 12 of 146 correct first proposals finished all edges. Tracking later
edges matters even after a good first proposal. This breakdown cannot
identify whether stopping, missing nodes or subsequent binding caused a
particular loss without inspecting its trace.

Across all 4,148 assigned edges the final board showed 2,003 hits, 165
reverse-only edges, 974 other omissions with both names present and 941
missing an endpoint. Another 65 had no observation. The 499 separate
no-edit assignments had 494 observations and 84 unwanted edits.

## Limits and possible next measurement

A lookup may be needed for another edit. An exact match cannot reveal the
chosen mention or latent intent. A saved board precedes any browser consent
decision. History is local to each request. There are no pre-action logits
or counterfactual continuations in these archives.

If a new trace is warranted, use a separate read-only observer in a matched
snapshot. Before each operation and argument selection, capture legal
candidate IDs, masks, scores and the selected address. Record the part,
call index, current state digest, linked evidence and actual outcome. Keep
grades outside inference. Compare the calls, outcomes and boards byte for
byte with the original run after removing timing fields. Use only the actual
trajectory. A changed call would invalidate that comparison.
