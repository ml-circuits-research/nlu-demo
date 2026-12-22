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
