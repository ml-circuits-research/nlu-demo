# Reproduce the reference-pair panel

[Cases and protocol](../../../cases/context/references31/) · [Baseline outcomes](../../../results/context/references31/parents.md) · [Prior failure logs](../../../results/context/references31/attempts/)

Use sibling checkouts of nlu-demo, wireVM-webmeet and sop-llm-dataset. Work from the workspace root. The first phase reads the visitor messages with soplang-nlu rVSS and constructs unscored prior exchanges in an unweighted real executor. Frozen fixtures and goals are separate. The recorder imports the prior exchanges only. It sees no expected final change. The independent scorer opens goals after recording.

### Recount without inference

```sh
set -e
s=nlu-demo/benchmarks/webmeet/scripts/context/references31
r=nlu-demo/benchmarks/webmeet/results/context/references31
for run in "$r"/runs/*; do
  node "$s/score.mjs" --check "$(basename "$run")"
done
python3 -B "$s/report.py" --check
```

Read one prediction archive with `gzip -dc`. The first line identifies the exact weights and reader, menu, inputs and script digests. Each subsequent line stores one pair. Its `fixed` records contain only the last decision after fixture preparation. Its `own` records include each actual prior user request, response, state and call chosen by the same policy. A pair with two possible prior answers from identical visitor requests has no `own` record. The corresponding `effects.json` stores judgement separately.

### Run a new candidate

Submit the reader and inference through pworker. Only use a fresh output name. The existing reader results and fixtures are already frozen. To reconstruct them in a fresh workspace submit `node nlu-demo/benchmarks/webmeet/scripts/context/references31/prepare.mjs` with fresh output paths. Archive earlier versions instead of overwriting them.

Example pworker job script for a compatible copy of the world-only wireVSS candidate.

```sh
set -e
s=nlu-demo/benchmarks/webmeet/scripts/context/references31
candidate=wireVM-webmeet/models/wireVSS/weights/candidates/exchanges-v1/wireVSS-input1-copied.zip
node "$s/record.mjs" wireVSS input1 "$candidate" wireVSS-input1-reproduction
node "$s/score.mjs" wireVSS-input1-reproduction
```

The input audit checks the board, pending questions, profile and active memory, current reading, all encoded feature and type arrays, identifiers and current literal values. In input 1 the two branches of every history pair must yield the same encoded input. In input 5 that equality still holds for the prior-assistant-only family. The protocol reports the number of unplanned encoding collisions and identical inputs producing different calls.

The terminal scorer reuses the locked six-node panel's effect checker on the independent four-node scenes. The grade covers every object and connection, layout, bars and serial, excluding ephemeral display focus at the terminal step. Changed profile or active memory, unresolved questions, rejection and more than 20 decisions all fail. Earlier turns in the own-history panel must produce the exact observable answer, selection and world from the fixture. Alternative call sequences are admissible.

### Paired refits

For [fit31](https://github.com/ml-circuits-research/wireVM-webmeet/tree/main/tests/lineage/simulation/fit31), compare contrast with random alternatives. For [web31](https://github.com/ml-circuits-research/wireVM-webmeet/tree/main/tests/lineage/simulation/web31), compare backward training with replay. The archive header preserves the actual model filename. In results paths the input name comes immediately after the architecture, including for web31.

Use the same recording and scoring commands as for the parents. For each experiment collect a separate job manifest mapping the 36 output names to pworker job IDs, under `predictions` in `fit31.jobs.json` or `web31.jobs.json`. Use the fit marker for launch only after the archive digest and parity result are confirmed. Keep the entire pair as one resampling unit. No choice of the better seed or branch.

```sh
python3 -B "$s/compare.py" fit31 --check
python3 -B "$s/compare.py" web31 --check
```

The first write in a fresh workspace omits `--check`. The descriptive intervals repeat both paired seed draws and whole conversations. The same draw of conversation indices is shared across all sampled seeds. No claim about unseen writers or backbone variability is possible from these intervals.
