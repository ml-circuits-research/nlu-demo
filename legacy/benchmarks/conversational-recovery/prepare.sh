#!/usr/bin/env bash
set -euo pipefail

if [[ $# != 3 ]]; then
    printf 'Usage: %s FROZEN_P12_DIRECTORY SOPLANG_NLU_REPO NEW_OUTPUT_DIRECTORY\n' "$0" >&2
    exit 2
fi
baseline=$(realpath "$1")
upstream=$(realpath "$2")
output=$(realpath -m "$3")
here=$(dirname "$(realpath "$0")")
reader=ba24630b086b0c01219e64bffd33fdb5cda028ac
host=808f24592c9627b0c98ebaa992141f66bd50c844
toolkit=9ea294dd70181363d7d95c7817745bc500dcd644
[[ $(git -C "$baseline/nlu-demo" rev-parse HEAD) == "$host" ]]
[[ $(git -C "$baseline/goal-to-tool" rev-parse HEAD) == "$toolkit" ]]
git -C "$baseline/nlu-demo" diff HEAD --quiet
git -C "$baseline/goal-to-tool" diff HEAD --quiet
mkdir "$output"
cp "$here/"*.mjs "$here/"*.py "$here/trace-schema.sop" "$here/"oracle-{rank,sample,reviewed}.json "$here/frozen-probes.json" "$output/"
cp "$baseline/nlu-demo/benchmarks/receipt-continuation/"{run,nlu-config,typed-obligation-config}.mjs "$output/"
patch --batch "$output/run.mjs" "$here/instrument-runner.patch"
cp "$output/run.mjs" "$output/run-oracle.mjs"
mkdir "$output/upstream"
git -C "$upstream" archive "$reader" lib schemas | tar -x -C "$output/upstream"
python3 - "$baseline" "$output" <<'PY'
import json
import sys
import zipfile
from pathlib import Path

baseline, output = map(Path, sys.argv[1:])
archive = baseline / "nlu-demo/docs/build/nlu/soplang-nlu-assets.zip"
root = output / "shipped-lexicon"
with zipfile.ZipFile(archive) as z:
    for name, text in json.loads(z.read("assets.json")):
        entry = Path(name)
        if entry.parts[0] != "lexicon":
            continue
        if entry.is_absolute() or ".." in entry.parts:
            raise ValueError("Invalid shipped lexicon path")
        path = root / entry
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(text, encoding="utf-8")
PY
SOP_NLU_LOCAL_DATA="$output/shipped-lexicon" node "$output/check-oracle.mjs" "$output" "$output/oracle-reviewed.json"
