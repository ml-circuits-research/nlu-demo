#!/usr/bin/env bash
# Worker payload. Launch from the workspace only after the fit has successfully exited.
set -euo pipefail
mode=$1
case "$mode" in toolVSS|wireVSS) ;; *) exit 2 ;; esac
src=wireVM-webmeet/runs/editor-full-$mode-1
scoring=nlu-demo/benchmarks/webmeet/scripts/continuity
outputs=nlu-demo/benchmarks/webmeet/results/continuity/full-editor-1/$mode
for epoch in {1..5}; do
    test -s "$src/$mode-pass$epoch.safetensors"
    unzip -tq "$src/$mode-pass$epoch.zip"
done
python3 -Bu "$scoring/development.py" "$mode" "$outputs/dev" \
    wireVM-webmeet/models/"$mode"/weights/twice-"$mode"-*.zip "$src/$mode"-pass{1..5}.zip --workers 4
python3 -Bu "$scoring/unseen.py" "$outputs/unseen" "$outputs/dev"
cmp "$outputs/unseen/split.jsonl.gz" nlu-demo/benchmarks/webmeet/results/continuity/unseen/split.jsonl.gz
