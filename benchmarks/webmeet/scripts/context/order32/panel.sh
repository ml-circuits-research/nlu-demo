#!/bin/bash
# Submit via pworker after fitting all three candidates in this seed.
set -eu
mode=$1
seed=$2
phase=$3
study=order32
if test "${4:-}" = --paired;then study=order33;fi
base=nlu-demo/benchmarks/webmeet
scripts=$base/scripts/context
for arm in repeat scene request; do
  id=$mode-$study-$arm-$seed
  file=wireVM-webmeet/runs/$study/$id.zip
  dst=$base/results/context/$study/$id
  case $phase in
    board)
      node "$scripts/exchanges/panel.mjs" "$mode" "$file" check "$dst/check.jsonl"
      node "$scripts/exchanges/panel.mjs" "$mode" "$file" diagram "$dst/diagram.jsonl"
      ;;
    previous)
      node "$scripts/exchanges/panel.mjs" "$mode" "$file" knowledge "$dst/knowledge.jsonl"
      node "$scripts/knowledge-recount.mjs" "$dst/knowledge.json" "$dst/knowledge.jsonl"
      node "$scripts/interruptions.mjs" "$mode" "$file" "$dst/interruptions.jsonl"
      ;;
    *) exit 2 ;;
  esac
done
