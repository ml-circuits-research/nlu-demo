# Running the R33.4 controls

[Protocol, inputs and proof](../../../cases/context/invariance35/README.md) · [Saved results](../../../results/context/invariance35/)

All policy runs and SOP replay go through pworker. Use the workspace root as the job working directory. The two seed 731 ZIPs are the original transfer33 order32 files in wireVM-webmeet/runs/transfer33. If needed, use the [existing transfer33 build recipe](../transfer33/run.sh) through pworker. The recorder checks each ZIP hash.

Run one job per architecture. Set `mode` to `toolVSS` or `wireVSS`. Use a fresh result folder for every attempt.

```sh
set -eu
s=nlu-demo/benchmarks/webmeet/scripts/context/invariance35
mode=wireVSS
run=primary
node "$s/record.mjs" "$mode" "$run"
node "$s/score.mjs" "$mode" "$run"
node "$s/score.mjs" "$mode" "$run" --verify
```

The recorder only reads the certified inputs. It writes the raw log with a header and one row per observation, including syntax hashes, calls, incomplete argument votes, stop decisions, rejections and complete resulting boards. Read compressed JSONL with `gzip -dc`. The offline scorer verifies the original archive and all 300 earlier results before computing paired outcomes. The first pair of fields in each `paired.jsonl` row identifies the original case and its group. See `summary.json` for all group and sensitivity counts. Output files never replace existing logs.

Run `node "$s/prepare.mjs" newName` through pworker to audit the frozen fixtures again in a new result directory. Compare the compiled inputs, goals and check file with the frozen copies. `node --test "$s/metrics.test.mjs"` verifies every single-factor intervention, target permutation and negative control from the archived files without a model.
