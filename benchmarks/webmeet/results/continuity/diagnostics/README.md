# First divergence on the 18 December development traces

These are explanations of existing grades. They do not assign new grades. Cases have been inspected.
Use the same repositories as the parent report. Run the model replay in a scheduled pworker job from `nlu-demo/benchmarks/webmeet`, with a fresh output path.

```sh
python3 -B scripts/continuity/diagnose.py "$out"
python3 -B scripts/continuity/breakdown.py "$out" > "$out/breakdown.json"
python3 -B scripts/continuity/patterns.py > "$out/patterns.json"
```

The replay asserts every decision input hash, call sequence, response and error against the two full-state Sol traces. It records the selected operation before argument decoding can fail. A separate execution checks availability of reference pointers with the reference history. A missing pointer on the model's own board can be a consequence of a previous error. We report the first difference from the labelled program **on failed turns only**. Alternate programs can be valid. An argument with no decoded call is recorded as unavailable. Identical calls with a failed effect remain separate. The prepared-state grades come from the saved second replay. A structural reading check cannot assess whether the syntax has the right meaning.

The first diagnostic run (gpu-6aacb10cdfd6) aborted on a context-only turn with two module owners. Only scored turns need one module. The second (gpu-1acdc6e8d693) kept the mixed context in the history and verified both traces. Logs are in the parent logs directory. Join by session and originalTurn. The two acknowledgement targets are cddb72098438740c44fc8c19/4 and e420828029f8122fa78f77a2/1.

The paired breakdown conditions separately on six and seven correct preceding effects. Object numbers match creation order, memory order and horizontal order in these cases. Co-occurrence does not establish which one caused the choice. The prior target is the node selected for the earlier colour edit.

The unchanged overlap script in wireVM-webmeet/tools counts single short messages. It compares the four candidate action shards only. Visitors saved for possible future training are excluded. The old tours contribute inline drawing messages only. The ten long opening descriptions are external references. Pattern overlap does not prove that the active model trained on a case.

## What reaches argument selection

Run `node scripts/continuity/visibility.mjs > "$out/visibility.jsonl"` in pworker. The audit reconstructs only the six successful turns from the frozen trace and verifies the seventh turn input hash. It does not use a reference program or make a new prediction. The historical session schema is restored as in the original replay. The linked features are inspected immediately before tensor embedding. The shared value triple is present both on the requested objects and in the current input. This proves availability at that boundary, not correct representation of direction in the learned vectors.

Run `python3 -B scripts/continuity/binding.py` after placing that trace alongside this file. The second part inspects the current three-module training selection without weak labels. Its positional distribution is restricted to the original first-turn labels consisting of a single direct arrow between two existing typed nodes on a four-node board numbered obj1 through obj4. Counts cover all first utterances, including implicit references. These are not matched to the seventh-turn wording. The skew is a plausible explanation, not proof of causation. Names are counted only on initial boards with a non-context first turn.
