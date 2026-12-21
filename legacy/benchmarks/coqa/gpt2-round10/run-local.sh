#!/usr/bin/env bash
set -euo pipefail
if [[ $# != 5 ]]; then
  printf '%s\n' 'Usage: bash run-local.sh LLAMA_SERVER MODEL_GGUF COQA_DEV PINNED_NLU_DEMO OUTPUT_DIR' >&2
  exit 2
fi
server=$1
model=$2
source=$3
demo=$4
output=$5
script_dir=$(cd "$(dirname "$0")" && pwd)
port=39726
lock="$(printenv SOP_GPU_LOCK || printf /tmp/soplang-gpu.lock)"
mkdir -p "$output"
exec 9>"$lock"
flock -x 9
printf '%s  %s\n' 3787235e7a6918f321fb9f3892e2015124f4d6691d4a0c6c1113b9933e6fe4f4 "$model" | sha256sum --check --status
if curl --noproxy '*' -fsS "http://127.0.0.1:$port/health" >/dev/null 2>&1; then
  printf '%s\n' 'The GPT-2 inference port is already in use.' >&2
  exit 1
fi
"$server" --model "$model" --host 127.0.0.1 --port "$port" --parallel 4 \
  --ctx-size 4096 --batch-size 512 --ubatch-size 256 --threads 6 --threads-batch 6 \
  --n-gpu-layers 99 --no-context-shift > "$output/server.log" 2>&1 &
pid=$!
trap 'kill "$pid" 2>/dev/null || true; wait "$pid" 2>/dev/null || true' EXIT
for ((retry=0;retry<90;retry++)); do
  if curl --noproxy '*' -fsS "http://127.0.0.1:$port/health" >/dev/null 2>&1; then break; fi
  kill -0 "$pid"
  sleep 1
done
curl --noproxy '*' -fsS "http://127.0.0.1:$port/health" >/dev/null
node "$script_dir/run.mjs" "$source" "$demo" "http://127.0.0.1:$port" own \
  "$output/predictions.json" 4 > "$output/official.json"
