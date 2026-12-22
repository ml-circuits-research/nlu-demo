#!/bin/bash
# Run after adding the optional count tensor. Compare old inference traces byte for byte.
set -eu
mode=$1
scripts=nlu-demo/benchmarks/webmeet/scripts/context
results=nlu-demo/benchmarks/webmeet/results/context
work=wireVM-webmeet/runs/roleCounts36/compat
mkdir -p "$work"
if test "$mode" = wireVSS; then suffix=copied; else suffix=sum; fi
parent=$mode-input4-$suffix
linked=$mode-transfer32-expanded-linked
node "$scripts"/exchanges/panel.mjs "$mode" "wireVM-webmeet/models/$mode/weights/candidates/exchanges-v1/$parent.zip" diagram "$work/$parent.jsonl"
cmp "$work/$parent.jsonl" "$results/exchanges/$parent/diagram.jsonl"
node "$scripts"/exchanges/panel.mjs "$mode" "wireVM-webmeet/runs/transfer32/$linked.zip" diagram "$work/$linked.jsonl"
cmp "$work/$linked.jsonl" "$results/transfer32/$linked/diagram.jsonl"
sha256sum "$work/$parent.jsonl" "$work/$linked.jsonl"
