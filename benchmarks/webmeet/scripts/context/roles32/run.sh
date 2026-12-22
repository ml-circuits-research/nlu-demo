#!/bin/bash
# Execute a matched roles32 group from the workspace through pworker.
set -eu
mode=$1
tranche=$2
seed=$3
panel=$4
scripts=nlu-demo/benchmarks/webmeet/scripts/context
results=nlu-demo/benchmarks/webmeet/results/context/roles32
folder=wireVM-webmeet/runs/roles32
test -f "$folder/$mode-$tranche-$seed.parity.json"
for arm in all order linked; do
  name=$mode-roles32-$tranche-$arm-$seed
  dest=$results/$name
  file=$folder/$name.zip
  if test "$panel" = diagram; then
    node "$scripts"/exchanges/panel.mjs "$mode" "$file" diagram "$dest/diagram.jsonl"
  elif test "$tranche" = expanded && test "$arm" = linked; then
    if test "$panel" = interruptions; then
      node "$scripts"/interruptions.mjs "$mode" "$file" "$dest/interruptions.jsonl"
    elif test "$panel" = knowledge; then
      node "$scripts"/exchanges/panel.mjs "$mode" "$file" knowledge "$dest/knowledge.jsonl"
      node "$scripts"/knowledge-recount.mjs "$dest/knowledge.json" "$dest/knowledge.jsonl"
    else
      exit 1
    fi
  fi
done
