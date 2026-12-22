# Combining continued VSS weights with the trained argument projection

[Design and archive recipes](https://github.com/ml-circuits-research/wireVM-webmeet/tree/main/tests/lineage/simulation/blend31/) · [Matched results](../../../results/context/blend31/)

Use an isolated evaluation worktree with its own output folder. First restore the [web31](../../../results/context/web31/) input 1 weights and their JSON files under `wireVM-webmeet/runs/web31/`. The [fit31](../../../results/context/fit31/) projection tensors and their parity checks are stored in wireVM-webmeet. New browser bundles and repeated weights are unnecessary. The assembler verifies both inputs and appends the recorded projection to each continued model.

Submit this shell payload to pworker from the workspace root. All paired seeds are retained. Each invocation covers one architecture, one continuation and one panel. The diagram panel also builds the archives. Use `diagram-existing` to run that same panel from already assembled archives.

```bash
scripts=nlu-demo/benchmarks/webmeet/scripts/context/blend31
for panel in diagram interruptions knowledge
do
  for mode in toolVSS wireVSS
  do
    for arm in replay backward
    do
      bash "$scripts/run.sh" "$mode" "$arm" "$panel"
    done
  done
done
```

The first three assembly jobs produced complete archives but stopped before inference because the matching JSON file was in the ledger alone. The launcher now copies it next to the weights and compares both files. The recorded reruns use the original archive bytes. Job IDs and exit codes are in [jobs.json](../../../results/context/blend31/jobs.json).

To check the recorded outcomes without running a model, execute the commands below. Remove `--check` only when creating new summaries in an empty output location. The direct-call diagnostic reads the saved calls. The recount reuses fit31's board, interruption, Knowledge and interval calculations.

```bash
cd nlu-demo/benchmarks/webmeet
node scripts/context/blend31/direct.mjs --check
python3 -B scripts/context/blend31/report.py --check
```
