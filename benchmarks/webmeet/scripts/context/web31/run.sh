#!/bin/bash
# Invoke the unmodified graders and inference path. Submit through pworker.
set -eu
mode=$1
condition=$2
seed=$3
panel=$4
scripts=nlu-demo/benchmarks/webmeet/scripts/context
for arm in replay backward;do
  name=$mode-web31-$condition-$arm-$seed
  file=wireVM-webmeet/runs/web31/$name
  test -s "$file.ready.json"
  dir=nlu-demo/benchmarks/webmeet/results/context/web31/$name
  if test "$panel" = diagram;then
    node "$scripts/exchanges/panel.mjs" "$mode" "$file.zip" diagram "$dir/diagram.jsonl"
  elif test "$panel" = previous && test "$condition" = input1;then
    node "$scripts/exchanges/panel.mjs" "$mode" "$file.zip" knowledge "$dir/knowledge.jsonl"
    node "$scripts/knowledge-recount.mjs" "$dir/knowledge.json" "$dir/knowledge.jsonl"
    node "$scripts/interruptions.mjs" "$mode" "$file.zip" "$dir/interruptions.jsonl"
  else exit 2;fi
done
