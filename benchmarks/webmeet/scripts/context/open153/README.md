# Comparing wireVSS on the same drawing requests

[Protocol and expectations](PROTOCOL.md) · [Allowed pairs and training hashes](studies.json) · [Input population](../sketch139/PROTOCOL.md)

The original sketch139 harness is locked to paths100 and sketch127. This sibling accepts the registered studies without changing either that experiment or an archived score. The input and scoring contracts come from the original code. The worker records every actual policy invocation and activated tool rule. The scorer uses the same effect definitions and assignment groups. It rejects missing packets, schedule changes, mixed sources and inconsistent policy settings.

Run these commands as CPU jobs through pworker from nlu-demo. The sibling repository supplies the audited archives and the unmodified sketch139 cache. Set `BASE` and `ARM` to a pair in the registry. Use new directories. The optional worker range after joint93 is the starting packet, stride and exclusive end.

```sh
S=benchmarks/webmeet/scripts/context/open153
D=../wireVM-webmeet/runs
C=$D/sketch139/cache
W=$D/open153
node --test "$S/contract.test.mjs"
node "$S/run.mjs" "$C" "$W/$BASE" "$BASE" joint93
node "$S/run.mjs" "$C" "$W/$ARM" "$ARM" joint93
node "$S/score.mjs" "$C" "$W/$BASE" "$W/$ARM" "$W/$BASE-$ARM" "$BASE" "$ARM"
```

Run the following additional check with `STAGE` set to paths100 or sketch127. The name of each policy in the output is its actual archive stage. The comparison covers all assigned messages, including absent inputs. Elapsed time is saved separately. It has no effect on equality of outcomes.

```sh
node "$S/drift.mjs" "$C" "$D/sketch139/$STAGE" "$W/$STAGE" "$W/drift-$STAGE" "$STAGE"
```

Read `report.md` alongside the packet receipts in `summary.json`. The words in these open development examples and their effects may have been inspected. These runs cannot substitute for a previously unseen comparison by the reviewer.
