#!/bin/bash
# Supplemental board regression panel, run through pworker from the workspace root.
set -eu
mode=$1
history=$2
seed=$3
context=nlu-demo/benchmarks/webmeet
folder=wireVM-webmeet/runs/references33
test -f "$folder/$history/$mode-input4-$seed.parity.json"
for projection in none random contrast; do
  if test "$projection" = none; then
    zip="$folder/parents/$mode-input4-references32-$history-$seed.zip"
  else
    zip="$folder/$history/$mode-input4-$projection-$seed.zip"
  fi
  name="$mode-input4-references33-$history-$projection-$seed"
  node "$context/scripts/context/exchanges/panel.mjs" "$mode" "$zip" diagram     "$context/results/context/references33/boards/$name.jsonl"
done
