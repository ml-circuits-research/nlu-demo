# Source dialogue transfer

Both arms use the actual Node host, a supplied passage and complete conversation order. The enabled arm alone enables the frozen source-dialogue grammar. At most one contextual tool chain can replace ordinary planning on a turn. An attempted contextual chain that cannot verify its span returns a clarification. It does not run a second extractor. A successful result advances the enabled arm's ordinary session history and is seen by the next turn's receipt observer. The flag defaults to off. [Frozen protocol and cohorts](PROTOCOL.md).

## Reproduce

Run from the feature checkout. Without `--source`, each command downloads its official checksum-pinned dataset once before creating offline worker sessions.

```sh
node tests/source-grammar-transfer/run.mjs --suite quac --jobs 3 --output /tmp/source-grammar-quac.json
node tests/source-grammar-transfer/run.mjs --suite coqa --jobs 5 --output /tmp/source-grammar-coqa.json
```

The causal metrics compare the same question in the two independent histories. A *parsed opportunity* passed the grammar adapter's surface, syntax and semantic frame checks. This count includes candidates that fail a more specific receipt, event or pronoun check. A *proposal* invokes the local passage chain. A *verified contextual answer* passed the original source ID, role, offsets and read-only tool chain checks. The aggregate's *without verified span* also includes ordinary host clarifications or unverified prose. QuAC and CoQA use different scoring rules as specified in the protocol.

## Paired results

All 32 conversations completed. Enabled and disabled rendered exactly the same answer on every turn. There were no exact-match or F1 gains or regressions, no added or lost verifications, and no host failures.

| Panel | Turns per arm | EM, both arms | F1, both arms | Verified passage spans, both arms | Verified spans with zero EM | Turns without verified span |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| QuAC natural dialogue | 117 | 11.97% | 16.69% | 20 (17.09%) | 17 (14.53%) | 97 (82.91%) |
| Fresh CoQA classic | 260 | 11.25% | 14.51% | 51 (19.62%) | 20 (7.69%) | 209 (80.38%) |

QuAC supplied eleven unanimously unanswerable turns. All sixteen passages contained at least two distinct multiword capitalized spans, the protocol's distractor-availability proxy. The grammar admitted zero opportunities among 101 later turns. It found one later turn that immediately followed a source-verified answer matching the reference majority in both arms. That question was outside the supported frames, so the verified-prior stratum is too small for a coverage claim.

On CoQA, three of 244 later turns (1.23%) passed the grammar's initial frame checks. All three lacked a prior receipt usable by the adapter. Nineteen later turns followed a source-verified answer matching the reference majority in both arms. All nineteen were outside the supported frames. Eleven of sixteen passages met the capitalized-span proxy. Across both panels there were zero contextual proposals, verification-stage abstentions, contextual answers or contextual wrong spans. These trials locate a coverage gap in the frame and prior-witness gates and do not measure the downstream extractor on newly grounded requests.

A separate implementation smoke using the frozen authored `records` case reached the ordinary source verifier on turn one and rendered a freshly verified original-passage quote from the source-dialogue route on turn two. The public panels supplied no evidence for default promotion. They were read only through the frozen host and parent scorer, and no feature changes followed the benchmark outcomes.

[QuAC aggregate](quac-aggregate.json) and [CoQA aggregate](coqa-aggregate.json).
