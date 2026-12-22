#!/bin/bash
set -eu
mode=$1
study=$2
seed=$3
panel=$4
key=$mode-transfer33-$study-$seed
base=nlu-demo/benchmarks/webmeet
scripts=$base/scripts/context
archive=wireVM-webmeet/runs/transfer33/$key.zip
dst=$base/results/context/transfer33/$key
if [ "$panel" = board ];then
    python3 -B wireVM-webmeet/tools/simulation/transfer33/build.py "$mode" "$study" "$seed"
    node "$scripts/exchanges/panel.mjs" "$mode" "$archive" check "$dst/check.jsonl"
    node "$scripts/exchanges/panel.mjs" "$mode" "$archive" diagram "$dst/diagram.jsonl"
elif [ "$panel" = previous ];then
    node "$scripts/exchanges/panel.mjs" "$mode" "$archive" knowledge "$dst/knowledge.jsonl"
    node "$scripts/knowledge-recount.mjs" "$dst/knowledge.json" "$dst/knowledge.jsonl"
    node "$scripts/interruptions.mjs" "$mode" "$archive" "$dst/interruptions.jsonl"
else
    exit 2
fi
