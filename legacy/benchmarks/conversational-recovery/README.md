# Conversational recovery baseline replay

These are evaluation-only fixtures and runner instrumentation. They are outside the inference runtime, its source corpus, and model training. Existing P12 input, answers, references, and settings remain frozen.

- `oracle-rank.json` freezes all case IDs ranked within complexity groups before inspecting the oracle readings. The fixed hash rule is in `rank-oracle-sample.py`.
- `oracle-sample.json` records the 30 sampled failures. `select-oracle-sample.py` uses the prior default arm grade and documented review overrides for eligibility. It does not use reference answers to rank cases.
- `oracle-reviewed.json` contains the manually authored and reviewed semantic goals. It has one additional user arithmetic probe outside P12. Check both snapshots in the [P12 protocol](../mintaka/CURRENT-RELEASE-PROTOCOL.md) and the upstream checker at `ba24630`.
- `frozen-probes.json` contains separate authored regression and holdout conversations. Do not tune against holdout outcomes.
- `activity-coverage.json` measures what the released runtime actually emitted. The exact local parity replay preserves every exposed stage and activity. No policy decision, unlogged candidate, or missing circuit is reconstructed.

## Reproduce

From the repository's workspace root, prepare a new output directory from the existing frozen P12 runner snapshots, full freeze manifest, and pinned source data. Use the exact local locations authorized by the freeze. The commands below write only to the new output directory.

```bash
suite=nlu-demo/benchmarks/conversational-recovery
baseline=/path/to/frozen-p12
output=/path/to/new-replay-output
bash "$suite/prepare.sh" "$baseline" /path/to/soplang-nlu "$output"
python3 "$output/replay.py" "$baseline" default
python3 "$output/replay.py" "$baseline" configured
oracle_sha=080bc747ce319883981a6f8bf9baf164f630389db3673ccfe19f7a12f660cfbf
python3 "$output/replay-oracle.py" "$baseline" "$output/oracle-reviewed.json" "$oracle_sha" default
python3 "$output/replay-oracle.py" "$baseline" "$output/oracle-reviewed.json" "$oracle_sha" configured
```

The included runner patch adds trace capture and an evaluation-only substitution at the reader response boundary. It delegates to the released reader session, preserves input, context, syntax, read errors, and release assets, and replaces only `goals` for the exact frozen current request. Execution continues through the same host and native planner. The identity substitution control checks that passing the original selected goal through this boundary retains the original answer, source cards, reads, and operations. The pure power control is separate from the A/B results.

To export validated execution SOP, run `node "$output/export-trace.mjs" "$output" "$output/default-activity-replay.json" default "$output/default-trace.sop.gz"` and repeat with `configured`. To produce the local A/B comparison, first capture the original typo using `node "$output/typo-baseline.mjs" "$baseline/nlu-demo" "$baseline/goal-to-tool" "$output/typo-baseline.json"` and then run `python3 "$output/summarize-oracle.py" "$output"`. The raw replay files can be large. They are kept outside Git. Tool calls and native solved states are recorded independently of final-answer correctness.
