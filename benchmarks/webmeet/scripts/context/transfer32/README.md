# Transfer32 panel commands

Restore archives following the [training guide](https://github.com/ml-circuits-research/wireVM-webmeet/tree/main/tools/simulation/transfer32/). Keep the earlier exchange and roles32 records in the workspace and use a fresh destination. Submit the following payload from the workspace through pworker. The diagram jobs run each original archive and all three continuations. Side checks cover the expanded linked transfers.

```bash
scripts=nlu-demo/benchmarks/webmeet/scripts/context/transfer32
for mode in toolVSS wireVSS
do
  for tranche in base expanded
  do
    for arm in all linked
    do
      bash "$scripts/run.sh" "$mode" "$tranche" "$arm" diagram
    done
  done
  bash "$scripts/run.sh" "$mode" expanded linked knowledge
  bash "$scripts/run.sh" "$mode" expanded linked interruptions
done
```

Check the [recorded development results](../../../results/context/transfer32/) using the commands below. Omit `--check` only while initially creating the reports. No model executes during recount.

```bash
cd nlu-demo/benchmarks/webmeet
node scripts/context/transfer32/direct.mjs --check
python3 -B scripts/context/transfer32/report.py --check
```

## Repeated targets in earlier calls

A post-hoc [address reuse audit](../../../results/context/transfer32/reuse.json) checks the availability of earlier addresses in the training labels. It then compares interrupted board edits with the same labelled scene and continuation seed in roles32 and transfer32. The narrow count includes a lost board only when the two recorded calls differ solely in the second target and the previous successful prediction reused that address. The audit neither reruns the model nor alters any grade. Check it with `python3 -B scripts/context/transfer32/reuse.py --check` from nlu-demo/benchmarks/webmeet.
