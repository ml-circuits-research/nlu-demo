#!/bin/bash
# Submit from the workspace root via pworker. A mode is one independent resource reservation.
set -eu
mode=$1
stage=$2
key=$mode-mass38-$stage-731
base=nlu-demo/benchmarks/webmeet
scripts=$base/scripts/context
archive=wireVM-webmeet/runs/mass38/$key.zip
out=$base/results/context/stories35/controls/$key
test -s "$archive"
(
  node "$scripts/stories35/record.mjs" "$mode" input4 "$archive" "$key"
  node "$scripts/stories35/score.mjs" "$key"
  node "$scripts/stories35/score.mjs" "$key" --verify
) & story=$!
node "$scripts/exchanges/panel.mjs" "$mode" "$archive" diagram "$out/diagram.jsonl" & board=$!
(
  node "$scripts/exchanges/panel.mjs" "$mode" "$archive" knowledge "$out/knowledge.jsonl"
  node "$scripts/knowledge-recount.mjs" "$out/knowledge.json" "$out/knowledge.jsonl"
) & knowledge=$!
node "$scripts/interruptions.mjs" "$mode" "$archive" "$out/interruptions.jsonl" & interrupted=$!
status=0
for pid in "$board" "$story" "$knowledge" "$interrupted"; do wait "$pid" || status=1;done
exit "$status"
