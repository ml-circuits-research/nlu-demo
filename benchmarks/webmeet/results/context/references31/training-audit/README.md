# Which training prefixes reach the policy?

Post-hoc development diagnosis of all 23 matched parents in the 846 accepted backward31 training rows. Each parent has two branches. The models below are the frozen exchange parents, before any fit31 or web31 continuation. Do not treat this as held-out performance.

[Raw toolVSS](toolVSS.jsonl) · [Raw wireVSS](wireVSS.jsonl) · [Counts and digests](report.json) · [Training rows](../../../../../../../sop-llm-dataset/datasets/common/simulation/batches/backward31/accepted.jsonl)

The earlier request and the committed inspection reply both change in every pair. Nothing identifies the contribution of the reply alone here. Each branch has one supervised final command and STOP. Across all 846 rows there are **zero supervised inspections**. The preceding 46 inspections are supplied to produce history.

## Before the first model choice of the final turn

| Field that differs between siblings | World and request (1) | Add previous request (5) | Add previous request and reply (4) |
|---|---:|---:|---:|
| World wires, current request, object addresses or legal targets | 0 | 0 | 0 |
| Number of wires | 0 | 17 | 17 |
| Ordered linked atoms, role edges, learned term IDs, bipolar vectors | 0 | 23 | 23 |
| Multiset of role and value codes in the experimental argument projection | 0 | 23 | 23 |
| First hidden state and operation logits, both policies | 0 | 23 | 23 |
| Required operation or target type | 0 | 0 | 0 |
| Required target pointer | 23 | 23 | 23 |

In every condition the packed training representation agrees with runtime replay of the training history on all 46 branches through the first decision marker. The verifier checks all ordered linked numeric triples, role edges, types, bipolar vectors, learned IDs, labels, pointer eligibility and STOP. The 15 set pairs and eight scale pairs differ in the target node. No syntax edge directly indexes a board object. The exact whole label appears as one value code in 23 of 46 branches with history. Other names may be spread over multiple lexical wires. The optional argument projection pools all syntax values and incoming roles without an explicit turn index. Different codes make discrimination possible, but do not by themselves connect a mention to a target.

## What happens when the model chooses its own preceding action?

Counts below are branches out of 46. Prior success matches the exact expected inspection call and committed reply. Equal input compares all codes for the next decision to the prepared prefix. A final scene match requires a successful transaction and exact equality with the recorded scene. It does not by itself require the preceding turn to be correct.

| Policy | Input | Prior success | Equal world wires | Equal input | Final with prepared prefix | Final with own prefix |
|---|---|---:|---:|---:|---:|---:|
| toolVSS | 1 | 3 | 29 | 14 | 4 | 3 |
| toolVSS | 5 | 1 | 22 | 8 | 8 | 3 |
| toolVSS | 4 | 1 | 22 | 1 | 11 | 4 |
| wireVSS | 1 | 8 | 34 | 24 | 11 | 9 |
| wireVSS | 5 | 10 | 34 | 23 | 12 | 12 |
| wireVSS | 4 | 4 | 27 | 4 | 11 | 5 |

The real first turn often produces another response, a different board or a rejection with no committed turn. Under input4 this changes the entire available prefix in 45 of 46 toolVSS branches and 42 of 46 wireVSS branches. Re-reading the recorded user requests and committed assistant replies with the pinned reader reproduces their syntax. These cases give evidence of a training exposure problem. They do not rule out other limitations, since even the prepared prefixes fail frequently.

## Reproduction

Use the prepared fit31 packs in `wireVM-webmeet/runs/fit31`. In a clean results checkout submit the following from the workspace root through pworker. The two recorders create new files exclusively. The last command checks the raw logs and packed arrays without changing any model. Omit `--check` only to create a new report in a fresh checkout.

```sh
s=nlu-demo/benchmarks/webmeet/scripts/context/references31
node "$s/training-audit.mjs" toolVSS
node "$s/training-audit.mjs" wireVSS
python3 -B "$s/training-audit.py" --check
```

Pworker runs were `gpu-563941d77139` for toolVSS, `gpu-f1862f704f3f` for wireVSS and `gpu-e11ca9b02626` for packed verification. The JSONL files include the policy hashes, case IDs, reader hash, raw calls, errors, visible responses and digests of the inputs and decisions.
