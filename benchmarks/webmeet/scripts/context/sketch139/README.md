# Open graph openings

[The protocol](PROTOCOL.md) fixes the comparison before prediction. This is a
one-turn development panel. Every assignment starts with an empty board, no
focus, and no conversation history.

## Population

The original writer records remain in
`sop-llm-dataset/datasets/common/simulation/batches/sketch127/replay/`.
The input cache uses the exact archived SOP reading once per ID. No new reading,
repair, substitution or selection of successful teacher rows takes place.

| Archived status | Assignments | Themes | Planned nodes | Directed arrows | Styles |
|---|---:|---:|---:|---:|---:|
| All assignments | 2,215 | 69 | 9,007 | 7,112 | 532 |
| Teacher reached the requested board | 1,996 | 69 | 8,005 | 6,315 | 469 |
| Name binding failed | 149 | 48 | 694 | 551 | 36 |
| Execution failed | 11 | 10 | 48 | 35 | 11 |
| Reader rejected the message | 11 | 10 | 51 | 43 | 3 |
| Writer text missing | 48 | 39 | 209 | 168 | 13 |

The last two groups have no input for a model. The other three groups all run.
The teacher is the typed program from before the author wrote a message.
Its success only qualifies an opening for a subsequent follow-up study.
The benchmark keeps every assignment, including all 219 teacher failures.

The frozen training overlap audit reports zero matches against its public
comparison and zero normalized cross-fold matches among verified sketches.
All 69 development themes were used in 7,030 earlier training rows. The
additional 6,731 sketch127 training rows use other families. No reading
matched an archived training syntax digest. That comparison covered 234,365
of 243,515 paths100 rows and all 6,731 additional sketch127 rows. The 9,150
missing digests and possible paraphrases limit any novelty claim.

## Running from nlu-demo

Use registered pworker jobs for model stages. Preparation requires the signed
sketch127 collection, the two schedules, original dataset batches, and each
schedule's archived input4 trace. Retain the resulting cache for workers.

```sh
D=benchmarks/webmeet/scripts/context/sketch139
W=../wireVM-webmeet/runs/sketch139
node --test "$D/measure.test.mjs"
node "$D/prepare.mjs" "$W/cache"
node "$D/run.mjs" "$W/cache" "$W/paths100" paths100 joint93 0 1 96
node "$D/run.mjs" "$W/cache" "$W/sketch127" sketch127 joint93 0 1 96
node "$D/score.mjs" "$W/cache" "$W/paths100" "$W/sketch127" "$W/results"
```

The runner's final numbers specify the first packet, stride and exclusive end.
For five lanes use first values 0 through 4 and a stride of 5. A pilot can use
end 1 in both runs and a separate report directory with an extra trailing
argument of 1 for the scorer. All outputs are write-once. An existing packet
must match its hashes and policy settings to resume.

## Evidence

- `ready.json` authenticates all 96 input packets. Each row contains an ID,
  empty scene, focus and reading. The runner passes the scene, focus and
  translated SOP input alone to the portable browser model under Node.
  The loader, joint93 configuration, boundary92, executor and reply handling
  are shared with the established evaluation runtime. There are no module
  hooks or alternate scoring paths in the runner.
- `targets/population.json` signs the packet headers and assignment counts.
  `targets/openings.jsonl.gz` carries all original IDs, families, packet
  numbers, local indexes, scene digests and signed replay references. The
  `opening` object of each eligible row matches the rounds131 handover.
  A follow-up benchmark must adopt the actual model state as its next input.
- `part-N.actual.jsonl.gz` and its header record the policy, selected weights,
  reader, code, decisions, raw calls, receipts and final state. The runner
  never reads the targets folder. The scoring process opens no policy.
- `part-N.score.jsonl.gz` contains both outcomes by original ID. The scorer
  uses the [reference reconstruction](../networks115/reference.mjs),
  [board and refusal measurements](../networks115/measure.mjs) and
  [paired aggregation](../networks115/aggregate.mjs) directly. It validates
  archived editor digests even on failed teacher rows.
- `summary.json` keeps observed and assigned denominators separately. Paired
  gains and losses in `report.md` use all assignments. The earlier
  observed-only pairs remain in `paired`. A missing edge counts as reversed
  when the opposite edge is present. The added unrequested reverse count
  excludes an opposite edge that belongs in the target. Empty boards cannot
  measure damage to pre-existing objects.
