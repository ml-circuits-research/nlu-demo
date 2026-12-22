# Profile replies for supplied candidates

This version retains the [public development protocol](../replies.md) and its [original preparation](../../../../results/context/mass38/replies/preparation.json). Only the prediction runner has a new candidate-loading interface. It reads one simulation archive and its adjacent fit receipt. The JSON receipt names the archive, strategy and SHA-256. The reader inputs, real tool preparations, trial order and final request prediction loop come from the frozen version. No scoring labels enter that process.

All examples are visible. These trials do not measure a fresh, sealed evaluation. The fixture prepares each opening and drawing, and the selected policy only decides how to respond to the final visitor reply.

## Running from the workspace

Submit the following command as a pworker CPU job for each candidate. Pass a ZIP with the same base name as its adjacent JSON receipt. The new output directory refuses to overwrite existing traces.

```sh
node nlu-demo/benchmarks/webmeet/scripts/context/mass38/replies41/run.mjs \
  wireVM-webmeet/models/wireVSS/weights/candidates/mass38/wireVSS-mass38-names-731.zip
```

The loader accepts a toolVSS or wireVSS candidate compatible with the original input4 setup. The default scorer takes a stage name and resolves both mass38 archives for seed 731. To use different checkpoints, follow the result group name with one or more explicit ZIP paths. Scoring is offline and does not open a model.

```sh
python3 -B nlu-demo/benchmarks/webmeet/scripts/context/mass38/replies41/score.py names
python3 -B nlu-demo/benchmarks/webmeet/scripts/context/mass38/replies41/score.py lookup
```

The driver stores its own digest and the original script digest separately. It checks the original frame and prefix hashes and compares the recorded context and prior state for each trial. The [offline scorer](score.py) loads the pinned [original Python scorer](../replies.py) after verifying its archived summary is present. It calls that scorer's unchanged `measure` function for all three conditions. Both the candidate archive and its receipt must match the captured digests. A repeated scoring run verifies the existing report exactly.
