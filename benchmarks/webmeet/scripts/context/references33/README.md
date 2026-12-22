# Scoring references33

The [training plan](../../../../../../wireVM-webmeet/tools/simulation/references33/) predates the projection refits. It uses the unchanged references31 prepared and own-history panels, including both groups of eight control pairs. The first-turn count uses the same read-only diagnostic as references32.

As a separate development check, run the existing 300 single-request boards on each of the 12 unprojected references32 parents and all 24 references33 candidates. Use the pinned `exchanges/panel.mjs` and the existing pass field unchanged. Compare each projection against the same underlying unprojected policy, preserving paired wins, losses, ties and all traces. Report these regressions separately from the history ranking. The earlier policies have already been tested on these visible boards. No held-out claim or checkpoint selection.

The four-node paired histories and single-request boards are distinct tests. The single-request boards contain no previous inspection. Improvements there cannot establish recovery of an earlier reference. Conversely the history panel alone cannot establish preservation of ordinary editing.

## Verification

Recount from the workspace root using the recorded calls and immutable scorer. No policy invocation is needed.

```bash
s=nlu-demo/benchmarks/webmeet/scripts/context
node "$s/references31/score.mjs" --check {toolVSS,wireVSS}-input4-references33-{follow,full}-{random,contrast}-{731,732,733}
python3 -B "$s/references33/results.py" --check
python3 -B "$s/references33/inspections.py" --check
python3 -B "$s/references33/boards.py" --check
```

To generate new records, preserve the published results in their own checkout. Use a fresh workspace and the references33 training plan to run the paired histories. Then submit `bash nlu-demo/benchmarks/webmeet/scripts/context/references33/boards.sh MODE ALLOCATION SEED` through pworker for each parent. The panel archives include the exact weight hash and all 300 decisions. Register the separate pworker jobs in jobs.json and boards.jobs.json. Run the two Python commands without `--check` only when creating new reports.
