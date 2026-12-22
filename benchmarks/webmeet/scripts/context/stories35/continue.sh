#!/bin/bash
set -eu
mode=$1
key=$2
task=$3
base=nlu-demo/benchmarks/webmeet
scripts=$base/scripts/context
archive=wireVM-webmeet/runs/stories35/$key.zip
out=$base/results/context/stories35/controls/$key
case $task in
 story)
  node "$scripts/stories35/record.mjs" "$mode" input4 "$archive" "$key"
  node "$scripts/stories35/score.mjs" "$key"
  node "$scripts/stories35/score.mjs" "$key" --verify
  ;;
 board)
  node "$scripts/exchanges/panel.mjs" "$mode" "$archive" diagram "$out/diagram.jsonl"
  ;;
 knowledge)
  node "$scripts/exchanges/panel.mjs" "$mode" "$archive" knowledge "$out/knowledge.jsonl"
  node "$scripts/knowledge-recount.mjs" "$out/knowledge.json" "$out/knowledge.jsonl"
  node "$scripts/interruptions.mjs" "$mode" "$archive" "$out/interruptions.jsonl"
  ;;
 *) exit 2;;
esac
