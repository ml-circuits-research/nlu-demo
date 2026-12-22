# Profile 31 visible development cases

SOL wrote six fictional visitors with one opening question per chart group. Each question has three alternative replies in the same voice. The 144 replies and 24 first messages are all separate inputs. This is a transfer check across writers within one pilot. It is visible development, with no claim about unseen humans or earlier checkpoint exposure. Do not use this batch to train a policy.

* `manifest.json` freezes visitors and questions. Each question came from the real tool. The evaluator restores that question and checks the original world digest before the model reads the reply. A first message starts with an empty world.
* `writers/` and `blind/` keep pworker requests and responses including failed attempts. `replies.json` links the messages, including disputed ones, to those jobs. `syntax.json` stores the rVSS readings.
* `labels.json` holds intended directions and the two blind readings from Qwen and Opus. They received no policy output or visitor brief. Both agreed with the writer on 91 of 96 directional answers and 13 of 48 intended absences. A disagreement leaves the label unresolved. These labels do not enter the policy.
* Openings use the writer brief. Asking a question is a weak target on a spontaneous story. A correct drawing requires a single named node on an otherwise empty board and no profile change.

After checking out the four sibling repositories, replay the provenance checks from their parent.

```sh
node wireVM-webmeet/tools/simulation/profile31/replies.mjs development --check
node wireVM-webmeet/tools/simulation/profile31/labels.mjs development --check
```

The training writers, Qwen and Opus, are in `sop-llm-dataset/datasets/common/simulation/batches/profile31`. The protocols are in `wireVM-webmeet/tests/lineage/simulation/profile31`. The scripts and predictions are under `benchmarks/webmeet/scripts/context/profile31` and `benchmarks/webmeet/results/context/profile31`.
