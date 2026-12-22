#!/bin/bash
# Run from the workspace root through pworker after a complete training job.
set -eu
mode=$1
condition=$2
case "$mode" in
  toolVSS) context=sum ;;
  wireVSS) context=copied ;;
  *) exit 1 ;;
esac
name="$mode-$condition-$context"
archive="wireVM-webmeet/runs/exchanges-v1/$name.zip"
scripts=nlu-demo/benchmarks/webmeet/scripts/context
out=nlu-demo/benchmarks/webmeet/results/context/exchanges/$name
mkdir -p "$out"
case "$3" in
  check|diagram|knowledge)
    node "$scripts/exchanges/panel.mjs" "$mode" "$archive" "$3" "$out/$3.jsonl"
    if [ "$3" = knowledge ];then
      node "$scripts/knowledge-recount.mjs" "$out/knowledge.json" "$out/knowledge.jsonl"
    fi ;;
  visitors|interruptions)
    node "$scripts/$3.mjs" "$mode" "$archive" "$out/$3.jsonl" ;;
  *) exit 1 ;;
esac
