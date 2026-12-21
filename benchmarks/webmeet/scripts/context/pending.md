# Does the first decision refer to the open question?

This is a development diagnostic, registered before running the frozen lexical controls and later training candidates. [The original inputs and hashes](../../results/context/visitors/preregistration.md) are visible. Keep the first reply of each of 108 development visitors as the final input, with exactly the same current question, covering both directions on every axis. Measure the first decision at answers 1, 5, 6, 10 and 15. At answer 6 also remove the closed question and reply syntax history, or reverse its exchange blocks, without changing world state or current turn. Reversal keeps the input length fixed. Report each choice and paired gains and losses. No condition uses measured performance to choose its inputs.

Earlier exchanges combine different development visitors and are a synthetic preparation, not a coherent interview. The tool poses each public question and the VM records the matching stored answer as answered without any scores. Sample previous questions without repeating a dimension, with seed 731. Calls during preparation are uncredited. No previous answer lets the agent know a future question or target score. At the measured point the unmodified policy selects one operation and its arguments from all available options. Record whether it first closes the open question, closes an old one, chooses another operation, stops or fails. This measures the question pointer alone. It does not measure status, score, execution, continuation or conversational quality.

From benchmarks/webmeet run the following through pworker. Specify a distinct output path per candidate. For parallel workers replace 0/1 with the zero-based shard and total.

```sh
node scripts/context/pending.mjs MODE ARCHIVE results/context/pending/NAME/part-0.jsonl 0/1
python3 scripts/context/pending-report.py results/context/pending/NAME
```
