# Backward diagram evaluation

[Protocol](https://github.com/ml-circuits-research/wireVM-webmeet/tree/main/tests/lineage/simulation/fit31/) · [Build the candidates](https://github.com/ml-circuits-research/wireVM-webmeet/tree/main/tools/simulation/fit31/) · [Results and job IDs](../../../results/context/fit31/)

These are development data. We inspected these panels while designing earlier experiments. The [300 short board requests](../../../cases/context/clutter/requests.jsonl) and [paired references](../../../cases/context/references31/pairs.jsonl) are excluded from training by normalized exact message match at the parent level. This check cannot rule out related paraphrases. It runs before fitting. The runner uses the same frozen graders as the [exchange parents](../../../results/context/exchanges/).

## Collect traces

Build candidates first. Run in an isolated evaluation worktree with an empty results destination for this experiment. Keep the exchange parent results. From the workspace submit the following shell payload through pworker. Each `run.sh` invocation is an independent job. All three seeds of both training arms are retained.

```bash
scripts=nlu-demo/benchmarks/webmeet/scripts/context/fit31
for mode in wireVSS toolVSS
do
  for input in input1 input5 input4
  do
    bash "$scripts/run.sh" "$mode" "$input" diagram
  done
  bash "$scripts/run.sh" "$mode" input1 interruptions
  bash "$scripts/run.sh" "$mode" input1 knowledge
done
```

## Check the saved outcomes

These commands from the workspace only read saved traces and model fingerprints. Omit `--check` when creating the summaries for the first time. New outputs refuse to overwrite previous records.

```bash
cd nlu-demo/benchmarks/webmeet
node scripts/context/fit31/direct.mjs --check
node scripts/context/fit31/names.mjs --check
python3 -B scripts/context/fit31/report.py --check
```

[Direct calls](../../../results/context/fit31/direct.json) describe the first point at which a single expected edit is missed. [Names](../../../results/context/fit31/names.json) is an extra post-hoc breakdown based on stored rVSS syntax. An intact name is a complete string literal exactly equal to the target label. A connection requires both endpoint names. The other group includes case differences, fragmentation and missing labels. This distinction is useful for diagnosing errors. It is never given to the model and has no effect on the grade. The paired-history evaluation has a [separate runner](../references31/).

## Continued training

Pass `--web31` to each of the three recount commands to apply the same checks to [web31](../../../results/context/web31/). It compares the replay arm with the backward training arm on each schedule and writes the interpretation tables in `tables.md`. The evaluation data and grading functions stay shared.
