#!/bin/bash
# Submit this script from the workspace root through pworker.
set -eu
base=nlu-demo/benchmarks/webmeet
node "$base/scripts/context/clutter-cache.mjs" "$base/results/context/clutter/reader.jsonl"
