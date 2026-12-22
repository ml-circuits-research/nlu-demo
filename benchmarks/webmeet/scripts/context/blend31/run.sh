#!/bin/bash
# Submit this payload from the workspace root using pworker.
set -eu
mode=$1
arm=$2
panel=$3
scripts=nlu-demo/benchmarks/webmeet/scripts/context
results=nlu-demo/benchmarks/webmeet/results/context/blend31
trained=wireVM-webmeet/runs/blend31
if test "$panel" = diagram; then
  "${PYTHON:-python3}" -B wireVM-webmeet/tools/simulation/blend31/assemble.py "$mode" "$arm"
fi
if test "$panel" = diagram-existing; then
  panel=diagram
fi
for seed in 731 732 733; do
  name=$mode-blend31-input1-$arm-$seed
  file=$trained/$name.zip
  dest=$results/$name
  if test "$panel" = diagram; then
    info=wireVM-webmeet/tests/lineage/simulation/blend31/$name.json
    if ! test -e "$trained/$name.json"; then
      cp "$info" "$trained/$name.json"
    fi
    cmp "$info" "$trained/$name.json"
    node "$scripts"/exchanges/panel.mjs "$mode" "$file" diagram "$dest/diagram.jsonl"
  elif test "$panel" = interruptions; then
    node "$scripts"/interruptions.mjs "$mode" "$file" "$dest/interruptions.jsonl"
  elif test "$panel" = knowledge; then
    node "$scripts"/exchanges/panel.mjs "$mode" "$file" knowledge "$dest/knowledge.jsonl"
    node "$scripts"/knowledge-recount.mjs "$dest/knowledge.json" "$dest/knowledge.jsonl"
  else
    echo 'Unregistered panel' >&2
    exit 1
  fi
done
