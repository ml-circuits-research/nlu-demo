#!/bin/bash
# Submit from the workspace through pworker.
set -eu
mode=$1
tranche=$2
arm=$3
panel=$4
scripts=nlu-demo/benchmarks/webmeet/scripts/context
results=nlu-demo/benchmarks/webmeet/results/context/transfer32
work=wireVM-webmeet/runs/transfer32
test -f "$work/$mode-$tranche.parity.json"
for suffix in '' -731 -732 -733; do
  name=$mode-transfer32-$tranche-$arm$suffix
  dest=$results/$name
  file=$work/$name.zip
  if test "$panel" = diagram; then
    node "$scripts"/exchanges/panel.mjs "$mode" "$file" diagram "$dest/diagram.jsonl"
  elif test "$tranche" = expanded && test "$arm" = linked && test -n "$suffix"; then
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
