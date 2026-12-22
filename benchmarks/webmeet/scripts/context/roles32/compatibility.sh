#!/bin/bash
# Re-run previous archives after the opt-in network change, then compare every trace byte.
set -eu
scripts=nlu-demo/benchmarks/webmeet/scripts/context
results=nlu-demo/benchmarks/webmeet/results/context
workspace=wireVM-webmeet/runs/roles32/compat
mkdir -p "$workspace"
for mode in wireVSS toolVSS; do
  if test "$mode" = wireVSS; then suffix=copied; else suffix=sum; fi
  parent=$mode-input1-$suffix
  blend=$mode-blend31-input1-backward-731
  node "$scripts"/exchanges/panel.mjs "$mode" "wireVM-webmeet/models/$mode/weights/candidates/exchanges-v1/$parent.zip" diagram "$workspace/$parent.jsonl"
  node "$scripts"/exchanges/panel.mjs "$mode" "wireVM-webmeet/runs/blend31/$blend.zip" diagram "$workspace/$blend.jsonl"
  cmp "$workspace/$parent.jsonl" "$results/exchanges/$parent/diagram.jsonl"
  cmp "$workspace/$blend.jsonl" "$results/blend31/$blend/diagram.jsonl"
  sha256sum "$workspace/$parent.jsonl" "$workspace/$blend.jsonl"
done
