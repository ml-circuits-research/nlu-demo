#!/usr/bin/env bash
# Run from benchmarks/webmeet after preparing the two work directories.
set -euo pipefail
work=${1:?Supply a work directory with v1 and v2 prepared inputs}
training=../../../wireVM-webmeet/models/profiling/training
export OMP_NUM_THREADS=4 OPENBLAS_NUM_THREADS=2
for seed in 3488 3489; do
  for version in v1 v2; do
    out="$work/$seed/$version"
    mkdir -p "$out"
    cp "$work/$version"/{manifest.json,rvss.json,rvss.i8,brainvss.json,brainvss.i8,mini.f32,mini.json} "$out/"
    export AXES_SEED=$seed AXES_VERSION=$version AXES_OUT=$out
    node "$training/terms.mjs" "$version"
    python3 "$training/axes.py" "$out"
    opts=()
    if [[ $version == v1 ]]; then opts=(--initial); fi
    node scripts/axes/compare.mjs "$out" --replicate "${opts[@]}" --blind
    node scripts/axes/compare.mjs "$out" --replicate "${opts[@]}"
  done
done
node scripts/axes/replication.mjs "$work"
