#!/bin/bash
# From the workspace root, submit each panel and whole seed group through pworker.
set -eu
mode=$1
condition=$2
panel=$3
scripts=nlu-demo/benchmarks/webmeet/scripts/context
base=nlu-demo/benchmarks/webmeet/results/context/fit31
trained=wireVM-webmeet/runs/fit31
test -f "$trained/$mode-$condition.parity.json"
for seed in 731 732 733; do
  for arm in random contrast; do
    name=$mode-$condition-$arm-$seed
    file=$trained/$name.zip
    dest=$base/$name
    if test "$panel" = diagram; then
      node "$scripts"/exchanges/panel.mjs "$mode" "$file" diagram "$dest/diagram.jsonl"
    elif test "$panel" = knowledge && test "$condition" = input1; then
      node "$scripts"/exchanges/panel.mjs "$mode" "$file" knowledge "$dest/knowledge.jsonl"
      node "$scripts"/knowledge-recount.mjs "$dest/knowledge.json" "$dest/knowledge.jsonl"
    elif test "$panel" = interruptions && test "$condition" = input1; then
      node "$scripts"/interruptions.mjs "$mode" "$file" "$dest/interruptions.jsonl"
    else
      echo 'Unregistered panel' >&2
      exit 1
    fi
  done
done
