# Continuity of VSS after migration

These are previously inspected development panels. The question is whether moving the runtime changed behaviour with identical parameters. No adaptation, tuning, LLM judgement or browser shortcut participates. The target for a future demo cannot be claimed from this table.

[Inputs](../../cases/continuity/) · [Implementation](../../scripts/continuity/) · [Raw outputs and counts](../../results/continuity/)

## Conditions

- Pinned toolVSS roles and wireVSS steps use the old 66 operations and the original 12-call limit. The replay includes the misc provider to reproduce old social responses. The product does not enable misc. The frozen document schema comes from runtime.zip before optional display extensions. The active encoder also runs in the comparison against the old implementation.
- The generated panel uses every eligible test session, with 14,959 drawing turns and 14,013 old dialogue turns classified by reference call family. The latter include social replies, personal records, corrections and references. They cannot measure personality estimates. The additional capability panels have separate denominators.
- [Sol selection](../../scripts/continuity/sol.py) checks the archive and verdict hashes, skips uncommitted attempts and stops including a session after a rejected commitment. Three exact duplicate first turns with identical programs and outcomes are retained as context, with the lexical session-ID tie-break from curate.py. All 638 committed turns in 152 selected sessions are replayed. Only 515 count. Own-state results advance with the model's actual world, including after rejections. Prepared runs take the reference state *before* the current message and are diagnostic only.
- [Historical scoring.mjs](https://github.com/ml-circuits-research/wireVM-webmeet/blob/06b29eb/history/experiments/compare/scoring.mjs) is imported unchanged. Module bindings map its old imports to active files. The bridge supplies the tool registry to the host-only reference executor. The strict test checks state, response, evidence and the relevant effects, allowing equivalent actions. The paired grader is the original specific 12-step function. A whole session passes only if every turn passes.
- For the first changed grade per model, condition and domain, compare.py extracts the published browser files at nlu-demo 915f6d1 and the migrated implementation at wireVM-webmeet 06b29eb. It runs them beside the current checkout. It requires identical bytes for the serialized features, types and handles at every decision of the published and corrected paths, plus identical calls, errors and responses. Logs contain byte lengths and SHA-256 digests. This is a direct check on the inspected differences, not proof of full input equality on every possible board.

## Replay

Check out the peer repositories next to nlu-demo. Use Node 22.15 or newer and Python 3.11 or newer. Submit the following commands through pworker from benchmarks/webmeet. Use a fresh output folder for each replay. The scripts refuse to replace traces.

```sh
for panel in generated sol paired supplements; do
  python3 -B scripts/continuity/run.py "$panel" "$OUTPUT" --workers 8
done
```

The committed comparison can be verified offline without model execution.

```sh
python3 -B scripts/continuity/provenance.py | diff -u results/continuity/summary.json -
```

The input verification job requires Git history for the two pinned commits. Use a scratch copy of the results and run `python3 -B scripts/continuity/compare.py` through pworker with fresh diagnostic output paths. The main replay needs no checkout of the old project.

## Interpretation

The former generated examples reuse training families. Only one turned-in diagram state or one successful lookup does not establish that someone can build a diagram and discuss their profile for twelve turns. The Sol set is a reviewed selection of committed synthetic requests, with no unparseable attempts counted as visitor failures. The prepared condition cancels the impact of prior model mistakes. Neither condition evaluates a real person's assessment of their profile.

## Checkpoint choice on development data

For new exports, use the product modules and eligible development histories. The historical replay above keeps its original module set. The selection job loads only dev rows, with whole sessions and an independent history for the model. Every candidate must match the mode, observation contract and menu. The original strict grader evaluates the actual effects. The report retains the best exports for each module, including ties. There is no weighted average or automatic promotion. The probe option tests the interface only and produces no selection. The two archived base models are controls.

Run this command in pworker from benchmarks/webmeet for each architecture, passing explicit paths to the model exports.

```sh
python3 -B scripts/continuity/development.py "$MODE" "$FRESH_OUTPUT_DIR" "$EXPORT_1" "$EXPORT_2"
```

The trace files contain session and turn addresses, predicted programs, replies, errors and effect grades. A module label describes the reference call providers, so a lookup in a sequence about a person can still be a knowledge operation. These old development examples do not measure spontaneous questions or axis scores.

## Later compatibility runs

For each repeat, record the runtime commit before starting pworker. Compare each new gzip trace with the frozen evidence in results/continuity/full-state. Save the eight SHA-256 lines in the worker log with the temporary output path replaced by `<replay>/`. Run the following verification. Give every run a fresh destination. A mismatch requires a separate report with both traces.

```sh
python3 -B scripts/continuity/confirm.py "$OUTPUT" "$LOG" "$RUNTIME_COMMIT" > "$FRESH_DIR/summary.json"
```

[Run at 6c84630](../../results/continuity/confirmations/6c84630/summary.json) checks pworker gpu-f91614fcae8a against the original eight files. Paths in its report are relative to results/continuity. The two data pipeline probes gpu-da345fdacb7b and gpu-c72f9dff091c use a small sample, no fitting and the original seed. Their matching outputs confirm the probe path only. They do not test weak-label examples or constitute a trained model.
