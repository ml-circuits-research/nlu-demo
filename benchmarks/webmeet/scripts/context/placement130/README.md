# Placement audit on visible development drawings

This diagnosis uses [carry124](../carry124/README.md) after completion and scoring. Its 13 placement requests are part of the original 14 stories. Repeated runs on those messages do not increase the number of independent cases.

## Reproduce

Run from the workspace root using Node 22 and Python 3. Submit the large training inventory through pworker. Use a fresh destination. The archived review builds, active packed training arrays and carry124 recordings are required to rebuild the input evidence.

```bash
set -euo pipefail
set -C
here=nlu-demo/benchmarks/webmeet/scripts/context/placement130
dest=wireVM-webmeet/runs/placement130
carry=wireVM-webmeet/runs/carry124/a
python3 -B "$here/inventory.py" "$dest/train-a"
node "$here/study.mjs" "$carry" "$dest/train-a" | gzip -n > "$dest/cases.jsonl.gz"
node "$here/report.mjs" "$dest/train-a" "$dest/cases.jsonl.gz" > "$dest/report.md"
node --test "$here/cases.test.mjs"
```

Keep `train-a/inventory.json`, `train-a/placements.jsonl.gz`, `cases.jsonl.gz` and `report.md` together. To verify archived outputs rerun the last report command with `| cmp - "$dest/report.md"` in place of the redirect. The report requires just these files and the source scripts. The full diagnostic additionally checks the original input files.

## Evidence

- [inventory.py](inventory.py) opens only selected training packs and verifies the three schedule pins, traces, menu types, masks and row counts. It loads packed gold indices with the prior effects92 codec. Graph reconstruction is needed only for packs with placement labels. Every dev flag must be false. The archive tracks those older packs for which only the trace has an original pin. Never add the same placement across schedules to estimate unique exposures.
- [study.mjs](study.mjs) requires graded carry124 records and matches their archive hashes against the trained model audit. One JSON line per release includes the frozen source register, 13 cases and all three outcomes per case. Each entry records the selected calls, argument hints, receipts, initial focus and pending state, observed label and coordinate results, and independent effect grade. No policy or boundary weights are executed.
- [offered.mjs](offered.mjs) enumerates contiguous groupings of the already recorded SOP graph supported by the delivered partition code. Each grouping is eligible only if the original perception digest is reproduced, with the same source order and channel index. This identifies the actual value offers without running a syntax reader or model. The Document arm has no internal digest. That arm's structural offers use the Certified observation as an explicitly marked inference when coordinates, document and part count match.
- [cases.mjs](cases.mjs) separates emitted calls from a mechanical proof check. It passes the existing reference arguments into the released pure scene editor, then checks the frozen effect predicate and final scene. This verifies only geometry and grading. It does not route a message, execute a learned policy or receive model credit.
- [report.mjs](report.mjs) counts omissions per original message and binding failures per proposed call. A repeated skipped action remains visible. A successful edit of the wrong target is recorded as changed and still loses its placement point.

## Reading the training counts

An active label is a supervised placement call in one training pass. A row can carry more than one. “Created” means a prior action produced the target's typed node handle. “Renamed” requires the same target pointer in the prior rename. Exact sequence comparisons remove only lookup calls and retain order and multiplicity. Sequences measure coverage of whole programs. A real policy can use several shorter circuits to solve the same task.

No benchmark message is used to label training, build a routing rule or rewrite an existing score. Historical labels, requests and original outputs are preserved.
