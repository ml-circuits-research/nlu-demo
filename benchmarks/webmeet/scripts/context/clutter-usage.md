# Running the visible clutter benchmark

[The frozen fixtures](../../cases/context/clutter/README.md) contain 300 requests. Each shard owns all selected conditions for its cases. Match the same case ID across sizes and models. Keep the short reference once per model and case. For split jobs, submit all commands that load models through pworker from the workspace root and retain each job ID. These scripts use the 66-operation editor with 4,096 positions, 8,192 working wires and a 4,096-call experimental limit.

## Reader

[clutter-cache.sh](clutter-cache.sh) wraps the reader-only job with the default output path. In the current workspace the submission command is

```sh
bash /tmp/wm4/run "$(realpath --relative-to=/tmp/wm4 nlu-demo/benchmarks/webmeet/scripts/context/clutter-cache.sh)"
```

To choose another path, use `node nlu-demo/benchmarks/webmeet/scripts/context/clutter-cache.mjs READER.jsonl` inside a pworker job. Keep one immutable file per experiment and pass its printed SHA-256 to every policy job. The cache stores exactly one row per case, including any reader failures. The reader receives the message alone. The loader checks the reader module, weights, assets, case hashes, order and syntax digests. All output files use exclusive creation.

## Policy

The following variables are relative to the workspace root.

```sh
S=nlu-demo/benchmarks/webmeet/scripts/context
D=nlu-demo/benchmarks/webmeet/results/context/clutter
CACHE_SHA256=c07ae536d564995e7ea2d3d155fa6f271d511e70a4fb9b71026d63ee25ef4bcf
```

A dry run verifies the selection and optionally the cache without loading a policy.

```sh
node "$S/clutter-run.mjs" --plan --conditions short,256,1000,4000 --shard 0/30 \
  --cache "$D/reader.jsonl" --cache-sha256 "$CACHE_SHA256"
```

Inside a scheduled job, set `CANDIDATE` to the archive path. The released toolVSS editor can also run by omitting `--candidate`. A wireVSS archive must contain the 4,096-row position table. Profile-specific archives are rejected.

```sh
node "$S/clutter-run.mjs" --mode wireVSS --candidate "$CANDIDATE" \
  --conditions short,256,1000,4000 --shard 0/30 \
  --cache "$D/reader.jsonl" --cache-sha256 "$CACHE_SHA256" \
  --out "$D/arm-00.jsonl"
```

- Shard `I/N` selects cases whose zero-based file index modulo N equals I. Use `0/300` for the first case. The default `0/1` selects all cases.
- A size alone selects all three placements. For a subset use a comma-separated list such as `short,256-early,1000-middle,4000-late`. Conditions run in the fixed fixture order. Overlapping selections are rejected.
- Levels 16000 and 64000 exceed the configured limit even before reading the message. If selected, they produce capacity rows with the structural lower bound, no measured encoder length and no prediction time.
- The input consists of the board and cached public syntax. The separate grader compares the returned scene to the registered goal after prediction. Each trial starts a new session. Node request and prediction times exclude board construction, reader time, policy load, grading and browser interaction.
- Rows are persisted after each completed trial. `--job ID` supplies an optional run identifier. The runner otherwise uses `PWORKER_JOB_ID` if available. Retain failed attempts separately.

## Paired report

```sh
node "$S/clutter-report.mjs" "$D/report.json" "$D"/arm-*.jsonl
```

Supply the policy result files only. The report validates provenance, selection order, scene hashes, prompt identities and recorded outcomes. It refuses duplicate trials for the same weight digest, case and condition. For interrupted files ending on a complete line it lists scheduled trials still missing. Entirely unscheduled cases are counted separately.

Reports keep placements separate. They show correct results over recorded attempts, stage counts, timing distributions, changes against the same case on the short board and changes from early to later placements. For different weights, comparisons run from the first arm listed to the next, matching the same case and condition. Each paired comparison reports all shared cases and the subset where both sides reached a model verdict. Rejections and clarification requests remain failures. The Node timings provide offline measurements only.
