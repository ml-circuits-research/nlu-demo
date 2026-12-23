# Review 97 checks on completed order108 runs

These scripts only read stored input, scores and committed receipts from the visible development panel. They have no runtime entry point. They never feed a sentence, a selected span or a check back into inference. They do not estimate a new policy score.

## Reproduction

Extract all order108 archives for the cache, before, place, repair and repairPlace under a common folder. Preserve the existing part and score directory names. From nlu-demo use a fresh output path.

```sh
d=benchmarks/webmeet/scripts/context/recovery125
node --test "$d/inspect.test.mjs"
node "$d/audit.mjs" "$ORDER108" "$OUT"
```

The first attempt crashed on a rejected layout without an emitted call. Its source and log are archived with the results. The current recorder counts incomplete receipts separately. All original grades and fixture assertions are unchanged.

## What was counted

- **Reference recovery.** Count each weak place111 lookup that overrides a missing hint and finds a single object. Within the same circuit, record the later edits targeting that object. Check only successful rename and set calls. A recovered source or destination of an arrow does not authorize a rename. The proposed rename check needs both a naming expression and the replacement in the active part. For a property the editor can have normalized a supplied synonym. Count both direct occurrences and the supporting words reported by the tool. The second column uses the author's marked request in place of the active part. That information exists only for this retrospective analysis.
- **Exposure.** Use exact contiguous sequences from the existing soplang-nlu source order. The reviewed terms are in terms.json. Names and property words also include the exact board labels, editor catalog, palette and lookup aliases. The experiment with the writer's dividing mark assumes the introductory sentence and request have already been separated perfectly. The second count treats each source boundary independently. A boundary can mark a comma inside the request. Every case starts from a fresh session.
- **Denominators.** A paired change requires observations on both sides. New unwanted changes and previously unwanted changes that disappeared are different counts. The net difference between the two totals cannot identify which cases would benefit from a check. Flagged edits are possible interventions, never guaranteed improvements. No inference is attempted on altered messages.
