#!/usr/bin/env bash
set -euo pipefail
if [[ $# != 4 ]]; then
  printf '%s\n' 'Usage: bash run-judge.sh COQA_DEV PINNED_NLU_DEMO CIRCUIT_R10_OUTPUT_DIR GPT2_OUTPUT_DIR' >&2
  exit 2
fi
source=$1
demo=$2
circuit=$3
output=$4
script_dir=$(cd "$(dirname "$0")" && pwd)
node "$script_dir/batch-order.mjs" "$output/predictions.json" "$circuit/r10-judge-baseline.json" \
  "$output/judge-predictions.json"
node "$demo/benchmarks/coqa/judge.mjs" --partial --source "$source" \
  --predictions "$output/judge-predictions.json" --output "$output/semantic.json"
