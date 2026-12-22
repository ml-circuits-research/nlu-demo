# Full-policy continuation on 846 verified drawing requests

[All paired results](tables.md) · [Raw counts and file hashes](counts.json) · [pworker ledger](jobs.json) · [Training design](https://github.com/ml-circuits-research/wireVM-webmeet/tree/main/tests/lineage/simulation/web31) · [Exact reconstruction](https://github.com/ml-circuits-research/wireVM-webmeet/tree/main/tools/simulation/web31) · [Requests, drawings and rejections](https://github.com/ml-circuits-research/sop-llm-dataset/tree/3d62b1ec/datasets/common/simulation/batches/backward31)

Each VSS selects the operation, all arguments and STOP. A replay control replaces each new example with an earlier training request of equal call count. Both variants receive the same additional rehearsal of the other modules. They share initial weights within each of three full-world conditions and the three paired training seeds. Lexical tables remain frozen. There is no extra argument projection in these continuations. See [argument training on its own](../fit31/) and [both methods combined](../blend31/).

On the 300 already visible six-node commands, toolVSS improves most consistently for input 4, gaining 4.67 percentage points versus the matched replay. For wireVSS, differences from replay range from −0.44 to +0.33 percentage points across input conditions. These diagrams have no prior conversation. Any differences between the input conditions on that panel arise from fitting the weights. [Pairs with changing prior requests and replies](../references31/web31.md) answer a different question.

## Check for regressions

For input 1, wireVSS starting accuracy is 204/215 single Knowledge questions and 23/31 mixed conversations. After new drawing supervision the three starts give 199, 196 and 200 single answers and 21, 18 and 22 mixed conversations. The number of correct directional scores after a drawing interruption drops from 64/108 to 58, 53 and 53. The interruption commands repeat a much smaller set of 32 short commands. Every result is available in the [side effects table](tables.md#side-effects-for-input-1) with links to each run.

## Recount

From benchmarks/webmeet, run each command with the additional flag `--check` to compare to the checked-in outputs. The recount reads only recorded calls, source fixtures and weight metadata. Omit that flag only in a fresh empty report directory with the raw runs in place.

```sh
node scripts/context/fit31/direct.mjs --web31 --check
node scripts/context/fit31/names.mjs --web31 --check
python3 -B scripts/context/fit31/report.py --web31 --check
```

## What could flatter this result

The cases were inspected by developers and share diagram layouts. Three fine-tuning orders reuse pretrained parents and do not measure variability from separate pretraining runs. Reference histories can supply a successful earlier action the model would have missed. The checker selected training requests it could interpret from artificial boards. No figure here measures performance on a sealed test or in the whole public demo.
