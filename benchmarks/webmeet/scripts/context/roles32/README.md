# Evaluating the learned argument order

[Training and reconstruction](https://github.com/ml-circuits-research/wireVM-webmeet/tree/main/tools/simulation/roles32/) · [Matched outcomes](../../../results/context/roles32/)

From the workspace root, submit each of the following shell payloads through pworker. Use a fresh evaluation worktree. Keep the logged exchanges and blend31 reference panels. The compatibility job compares every saved byte for two older archives per architecture. The panel runner never sees any expected calls until the model has finished.

```bash
scripts=nlu-demo/benchmarks/webmeet/scripts/context/roles32
bash "$scripts"/compatibility.sh
for mode in wireVSS toolVSS
do
  for seed in 731 732 733
  do
    for tranche in base expanded
    do
      bash "$scripts/run.sh" "$mode" "$tranche" "$seed" diagram
    done
    bash "$scripts/run.sh" "$mode" expanded "$seed" interruptions
    bash "$scripts/run.sh" "$mode" expanded "$seed" knowledge
  done
done
```

From the workspace, check the saved results using the commands below. These commands only read the archived predictions. Omit `--check` to create the summaries in an empty destination after compatibility checks are recorded.

```bash
cd nlu-demo/benchmarks/webmeet
node scripts/context/roles32/direct.mjs --check
python3 -B scripts/context/roles32/report.py --check
```

The [single and paired diagnostics](../order32/inspect.mjs) compare the attempted calls with actions defined in the original development cases. The connection breakdown includes a count of repeated endpoint predictions and distinct reversed endpoints. The existing board grader determines success independently.
