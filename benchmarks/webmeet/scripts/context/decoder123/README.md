# Does exact argument search change a drawing?

Use the [networks115 protocol](../networks115/README.md) on the visible
development split. All three arms have wireVSS paths100 weights and the
same joint93 host. For one chosen operation at a time, the experimental
decoder evaluates the product of the model's conditional probabilities
without any loss or board information. Its [implementation](https://github.com/ml-circuits-research/wireVM-webmeet/tree/ef1f1f7/tools/simulation/decoder123)
has no access to intended objects or the scorer.

1. **Control** runs the original browser network.
2. **Audit** computes both choices while emitting the ordinary greedy choice.
   Check every emitted call, trace, reply and board byte-equivalently after
   ignoring elapsed time. The historical paths100 archive used a different
   source revision. A fresh control was run on all 100 packets for parity.
3. **Joint** emits the highest-probability complete tuple for the same
   operation. Subsequent steps may differ because the input is now different.

The three [evidence archives](../../../results/context/decoder123/) include
the predictions, traces for the two experimental arms and complete scores.
The audit report uses the historical run for reference. The control report
compares the fresh control to audit. The joint report compares joint to audit.
Every report preserves unavailable or rejected assignments. Extract the three
archives into one folder. With the original menu available, run the following
command in nlu-demo to reproduce [the paired counts](../../../results/context/decoder123/comparison123.json).

```sh
node benchmarks/webmeet/scripts/context/decoder123/compare.mjs "$folder" paths100 "$folder/check.json"
```

Of 12,392 complete greedy calls, 4,311 permitted conditional search and 61
changed tuple. All 61 were among 3,417 arrows. A different tuple occurred
in 42 requests. Thirteen subsequent operation sequences changed. Neither
arm gained or lost an exact final drawing with focus. Both had 654 of 1,808
assigned edits. The joint version caused one additional unasked edit. The
paired variants ran under concurrent CPU load. Their wall times are
diagnostics, not a browser speed benchmark.
