#!/usr/bin/env bash
# Run the original panel under its original reader release. The cached SOP
# readings pin this exact revision. Leave the serving tree untouched.
set -eu
mode=$1
work=$2
key=$mode-mass38-balanced45-731
web=nlu-demo/benchmarks/webmeet
rev=bdda0842b0a8befbe4e4532df9840afec59132e6
mkdir -p "$work/$web" "$work/nlu-demo/docs/build/nlu"
for link in wireVM-webmeet sop-llm-dataset "$web/cases" "$web/results";do
  ln -s "$PWD/$link" "$work/$link"
done
cp -R "$web/scripts" "$work/$web/"
for file in manifest.mjs nlu/soplang-nlu.mjs nlu/rvss.zip nlu/soplang-nlu-assets.zip;do
  git -C nlu-demo show "$rev:docs/build/$file" >"$work/nlu-demo/docs/build/$file"
done
cd "$work"
echo 'fc79a9eda629c34bbd497400a213bc8040f6e8be6b82ff4a6b9e87a91fe06399  nlu-demo/docs/build/nlu/soplang-nlu.mjs'|sha256sum -c -
export NODE_OPTIONS=--preserve-symlinks
scripts=$web/scripts/context
out=$web/results/context/stories35/controls/$key
archive=wireVM-webmeet/runs/mass38/$key.zip
node "$scripts/exchanges/panel.mjs" "$mode" "$archive" diagram "$out/diagram.jsonl"
node "$scripts/exchanges/panel.mjs" "$mode" "$archive" knowledge "$out/knowledge.jsonl"
node "$scripts/knowledge-recount.mjs" "$out/knowledge.json" "$out/knowledge.jsonl"
node "$scripts/interruptions.mjs" "$mode" "$archive" "$out/interruptions.jsonl"
node "$scripts/stories35/record.mjs" "$mode" input4 "$archive" "$key"
node "$scripts/stories35/score.mjs" "$key"
node "$scripts/stories35/score.mjs" "$key" --verify
