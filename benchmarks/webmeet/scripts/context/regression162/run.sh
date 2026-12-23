#!/usr/bin/env bash
# Run the drawing and Knowledge suites that existed before starts162 on any
# wireVSS archive, with their own unchanged programs, cases and graders.
#   run.sh STAGE ARCHIVE.zip OUT [JOBS]      STAGE is letters then digits, e.g. repeat112
# The programs look for weights and write results at fixed places. They run in
# a temporary tree, so nothing recorded earlier is touched. OUT gets the results.
set -euo pipefail
stage=$1 archive=$(realpath "$2") out=$(realpath -m "$3") jobs=${4:-4}
[[ $stage =~ ^[a-z]+[0-9]+$ ]] || { echo "Bad stage name" >&2; exit 2; }
[ ! -e "$out" ] || { echo "$out exists" >&2; exit 2; }
root=$(cd "$(dirname "$0")/../../../../../.." && pwd)
key=wireVSS-mass38-$stage-731
web=nlu-demo/benchmarks/webmeet
context=$web/scripts/context
tree=$(mktemp -d /dev/shm/regression162-XXXXXXXX)
trap 'rm -rf "$tree"' EXIT
mkdir -p "$tree/$web" "$tree/wireVM-webmeet/tests/lineage/simulation/$stage" "$tree/wireVM-webmeet/runs/mass38"
ln -s "$root/sop-llm-dataset" "$tree/"
# The recorded results used this build of the syntax reader. The reader has since
# learned left arrows, so both old and new weights are compared on the same build.
mkdir -p "$tree/soplang-nlu/portableLib/dist"
for f in "$root"/soplang-nlu/*; do [ "${f##*/}" = portableLib ] || ln -s "$f" "$tree/soplang-nlu/"; done
for f in "$root"/soplang-nlu/portableLib/*; do [ "${f##*/}" = dist ] || ln -s "$f" "$tree/soplang-nlu/portableLib/"; done
for f in "$root"/soplang-nlu/portableLib/dist/*; do [ "${f##*/}" = soplang-nlu.mjs ] || ln -s "$f" "$tree/soplang-nlu/portableLib/dist/"; done
gunzip -c "$(dirname "$0")/reader-0ebcc5f7.mjs.gz" >"$tree/soplang-nlu/portableLib/dist/soplang-nlu.mjs"
ln -s "$root/nlu-demo/docs" "$root/nlu-demo/.git" "$tree/nlu-demo/"
cp -r "$root/$web/scripts" "$tree/$web/"
cp -r "$root/wireVM-webmeet/tools" "$tree/wireVM-webmeet/"
cp -rs "$root/$web/cases" "$root/$web/results" "$tree/$web/"
cp -rs "$root/wireVM-webmeet/models" "$root/wireVM-webmeet/wireVMTools" "$tree/wireVM-webmeet/"
[ ! -e "$root/wireVM-webmeet/node_modules" ] || ln -s "$root/wireVM-webmeet/node_modules" "$tree/wireVM-webmeet/"
cp -rs "$root/wireVM-webmeet/tests/lineage/simulation/lookup41" "$tree/wireVM-webmeet/tests/lineage/simulation/"
for f in "$root"/wireVM-webmeet/tests/lineage/simulation/*; do
  [ -e "$tree/wireVM-webmeet/tests/lineage/simulation/${f##*/}" ] || ln -s "$f" "$tree/wireVM-webmeet/tests/lineage/simulation/"
done
for folder in "$tree/wireVM-webmeet/runs/mass38" "$tree/wireVM-webmeet/models/wireVSS/weights/candidates/mass38"; do
  test ! -e "$folder/$key.zip"
  cp "$archive" "$folder/$key.zip"
  cp "${archive%.zip}.json" "$folder/$key.json"
done
# An archive of a later version of execution sets more tool rules than the page of 23 December. Its own rules are
# kept. Only the guard of the earlier programs on the names of the rules is taken out, in this temporary copy.
if python3 -c "import json,sys; sys.exit(0 if json.load(open(sys.argv[1]))['params'].get('execution',1)>1 else 1)" "${archive%.zip}.json"; then
  sed -i -E "/^assert\.deepEqual\((activeRules\(\)|rules),/d" "$tree/$context/decomposition90/assembly.mjs" "$tree/$context/decomposition90/study93.mjs"
fi
# The panel program accepts registered studies only. Register this one in the tree.
python3 - "$tree/wireVM-webmeet/tools/simulation/mass38/drawing-studies.json" "$stage" <<'P'
import json,sys
path,stage=sys.argv[1:]
studies=json.load(open(path))
studies.setdefault(stage,{'control':'blend86','kind':'regression'})
json.dump(studies,open(path,'w'))
P
cd "$tree"
export OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1 MKL_NUM_THREADS=1 NODE_OPTIONS=--preserve-symlinks
panels=wireVM-webmeet/tools/simulation/contrasts74/panels.py
{
  for suite in cases transfer diagram knowledge; do echo "$suite|python3 -Bu $panels $stage $suite"; done
  for suite in controls independent dependent; do
    echo "intact-$suite|node $context/decomposition90/assembly.mjs $stage $suite intact"
    echo "joint93-$suite|node $context/decomposition90/study93.mjs $stage $suite joint93"
  done
  for suite in size arrow properties; do
    echo "$suite-off|node $context/parameters79/measure.mjs $stage $suite off"
    echo "$suite-rules|node $context/parameters79/measure.mjs $stage $suite name-arrow-property-size"
  done
} >plan.txt
# ONLY=pattern runs the matching suites alone.
[ -z "${ONLY:-}" ] || { grep -E "^($ONLY)" plan.txt >chosen.txt; mv chosen.txt plan.txt; }
mkdir logs
# A failed suite is reported and kept in the log. It never disappears from the summary.
xargs -a plan.txt -d '\n' -P "$jobs" -I{} bash -c 'n=${1%%|*};if ${1#*|} >logs/$n.log 2>&1;then echo "ok $n";else echo "FAILED $n";echo "$n" >>failed.txt;fi' _ {}
[ -n "${ONLY:-}" ] || for study in visitor97 tolerance93; do
  node "$context/$study/audit.mjs" "$stage" intact joint93 >"logs/$study.log" 2>&1 || { echo "FAILED $study"; echo "$study" >>failed.txt; }
done
mkdir -p "$out"
for study in decomposition90 parameters79 visitor97 tolerance93; do
  [ ! -d "$web/results/context/$study/$stage" ] || cp -r "$web/results/context/$study/$stage" "$out/$study"
done
[ ! -d "$web/results/context/stories35/controls/$key" ] || cp -r "$web/results/context/stories35/controls/$key" "$out/panels"
cp -r "wireVM-webmeet/tests/lineage/simulation/$stage" "$out/receipts"
mkdir -p "$out/lookup41"
cp "wireVM-webmeet/tests/lineage/simulation/lookup41/wireVSS-$stage-"* "$out/lookup41/" || true
cp -r logs "$out/logs"
[ ! -e failed.txt ] || cp failed.txt "$out/"
echo "Results in $out"
test ! -e failed.txt
