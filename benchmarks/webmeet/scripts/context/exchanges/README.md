# What changes when the model sees earlier replies?

[Recorded runs](../../../results/context/exchanges/) · [Training protocol](https://github.com/ml-circuits-research/wireVM-webmeet/tree/570014d/tests/lineage/simulation/exchanges) · [Training ledger](https://github.com/ml-circuits-research/sop-llm-dataset/tree/a6efb455/datasets/common/simulation/batches/exchanges-v1)

[Full-world comparison](../../../results/context/exchanges/primary.md) · [Axis choice and direction](../../../results/context/exchanges/axes.md) · [Repeated scores and blocked turns](../../../results/context/exchanges/stops.md) · [Drawing arguments](../../../results/context/exchanges/drawing-arguments.md)

Start with 1, 5 and 4. The executor maintains the actual board, facts and profile in every condition. The question already stored in the world can also appear in the transcript. All ten policies were adapted separately with the same training decisions and the same initial weights within an architecture.

| Input | What the policy reads before the current request | Interpretation |
|---|---|---|
| 1 | Current world | Baseline |
| 5 | Current world and prior user requests | Compare with 1 for earlier requests |
| 4 | Current world and prior requests and replies in order | Compare with 5 for replies |
| 2 | Prior user requests | Secondary control |
| 3 | Prior requests and replies in order | Compare with 2 for replies |

Inputs 2 and 3 exclude world features from the sequence. The argument head has anonymous output addresses and the executor still checks types. A drop against 4 can include the cost of that interface change. All conditions see results of earlier actions within the current request.

## Recount the published data

Use sibling checkouts of nlu-demo and wireVM-webmeet. The depth check also reads sop-llm-dataset. Run from the workspace root after pulling the completed results. These commands read the archives without training or invoking the models.

```sh
set -e
scripts=nlu-demo/benchmarks/webmeet/scripts/context/exchanges
python3 -B wireVM-webmeet/tools/simulation/exchanges/depth.py --check
python3 -B "$scripts/count-pairs.py" --check
python3 -B "$scripts/report.py" --primary --check
python3 -B "$scripts/summary.py" --primary --check
python3 -B "$scripts/report.py" --check
python3 -B "$scripts/summary.py" --check
python3 -B "$scripts/axis-breakdown.py" --check
python3 -B "$scripts/stops.py" --check
node "$scripts/drawing-arguments.mjs" --check
```

For a partial archive, run `python3 -B "$scripts/report.py" --one toolVSS-input4-sum` on a completed panel and `python3 -B "$scripts/axis-breakdown.py" --partial` on completed profile interviews.

## Inspect an individual prediction

Open a model directory under [results](../../../results/context/exchanges/). Check the archive digest in `training.json` and the four first-decision vectors in `check.jsonl`. The records are visible development data.

* In `visitors.jsonl`, follow one visitor by ID. Each turn has the question, policy calls, committed observations, expected axis and score. Join the visitor ID and turn number with [confirmed directions](../../../cases/context/verification/confirmed.jsonl). A direction is counted only on its expected axis. The [post-hoc breakdown](axis-breakdown.py) keeps the same denominator.
* `interruptions.jsonl` checks whether a drawing command preserves an open question and whether the next reply is scored correctly. The 108 visitors reuse 32 commands.
* `diagram.jsonl` compares the actual final board with the requested change on independent six-node boards. An accepted edit can still have the wrong effect. See the [post-hoc argument analysis](drawing-arguments.mjs) and the [separate two-turn diagnostic](pairs.md).
* `knowledge.jsonl` has the predicted answers and sources for the [single and multi-turn questions](../../../cases/conversations/knowledge.jsonl).

## Reproduce a run

Submit model and reader jobs through pworker. Use fresh output paths in an isolated workspace, since existing prediction files are protected against replacement. Keep the original archives. Follow the linked training protocol for all five preparations, then both fits per input. The runner reads the ZIP and its JSON metadata under `wireVM-webmeet/runs/exchanges-v1`. The archived candidates are in `models/<mode>/weights/candidates/exchanges-v1` in wireVM-webmeet.

Use the archived reader outputs for identical case inputs. From the workspace root, submit `bash nlu-demo/benchmarks/webmeet/scripts/context/exchanges/run.sh wireVSS input4 check` first. Repeat with `visitors`, `interruptions`, `diagram` and `knowledge`. Use `node nlu-demo/benchmarks/webmeet/scripts/context/exchanges/pairs.mjs wireVSS input4` for the extra two-turn diagnostic on full-world inputs only. For each run preserve the fit metadata as `training.json`, the output traces and the pworker job IDs.
