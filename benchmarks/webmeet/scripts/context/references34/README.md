# Recount matched history controls

[Training protocol](https://github.com/ml-circuits-research/wireVM-webmeet/tree/main/tools/simulation/references34) · [History cases](../../../cases/context/references31/) · [Board cases](../../../cases/context/clutter/requests.jsonl) · [Results](../../../results/context/references34/)

The unmodified references31 recorder and scorer archive all 272 actual turns per policy in `results/context/references31/runs/`. The unchanged exchanges runner saves the full 300 single-board requests per model in `results/context/references34/boards/`. The additional startup observations use the same inspection diagnostic as references33. The two interventions differ in training only. Neither the recorder nor the model receives an indication of the required target.

Reproduce the grade and the tables without evaluating a policy, from the common workspace root.

```bash
s=nlu-demo/benchmarks/webmeet/scripts/context
node "$s/references31/score.mjs" --check {toolVSS,wireVSS}-input4-references34-{repeat,explicit}-contrast-{731,732,733}
python3 -B "$s/references34/report.py" --check
```

When creating a new study in a fresh checkout, run the pworker commands in the training protocol, register the job IDs under predictions in jobs.json and run the report command without `--check`. All output files are created exclusively.
