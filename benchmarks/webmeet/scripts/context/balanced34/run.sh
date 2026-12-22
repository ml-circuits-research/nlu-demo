#!/bin/bash
set -eu
mode=$1
seed=$2
arm=$3
pointer=$4
panel=$5
base=nlu-demo/benchmarks/webmeet
scripts=$base/scripts/context
key=$mode-balanced34-$arm-$pointer-$seed
dst=$base/results/context/balanced34/$key
archive=wireVM-webmeet/runs/balanced34/$key.zip
if [ "$panel" = board ];then
    python3 -I -S -B wireVM-webmeet/tools/simulation/balanced34/build.py "$mode" "$arm" "$pointer" "$seed"
    node "$scripts/exchanges/panel.mjs" "$mode" "$archive" check "$dst/check.jsonl"
    node "$scripts/exchanges/panel.mjs" "$mode" "$archive" diagram "$dst/diagram.jsonl"
elif [ "$panel" = previous ];then
    case "$arm-$pointer" in repeat-existing|scene-expanded) ;; *) exit 3 ;; esac
    node "$scripts/exchanges/panel.mjs" "$mode" "$archive" knowledge "$dst/knowledge.jsonl"
    node "$scripts/knowledge-recount.mjs" "$dst/knowledge.json" "$dst/knowledge.jsonl"
    node "$scripts/interruptions.mjs" "$mode" "$archive" "$dst/interruptions.jsonl"
else
    exit 2
fi
