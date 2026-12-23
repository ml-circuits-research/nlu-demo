# Carryover in 14 visible drawing stories

Each release gets the same 84 whole visitor messages in the original order. Each story has an opening and five follow-ups. Compare the 70 follow-ups in pairs. The 14 openings check that the three ways to start agree on an empty board.

| Arm | Before the current request | What survives afterward |
| --- | --- | --- |
| `own` | The actual previous result or an empty opening | All committed exchanges, errors, partial edits, focus and open questions carry forward as in delivery99. A refused transaction keeps its original state. |
| `certified` | The frozen input4 world, selection, undo stack, earlier visitor syntax, earlier assistant syntax and interview history | Each result is recorded independently. |
| `loadWorld` | The same SOP document passed to the delivered `createSession().loadWorld()` | Each result is recorded independently. The next request gets its own pre-turn document. |

The stored document includes the clock, focus, undo history and the last drawing result. The VM exposes that result as `draw.history.last`. The third condition removes the exchange arrays. It still has information about earlier work. Both restored conditions use the exact same document, even at the opening.

## Run through pworker

Use Node 22 from the workspace root with the three archived builds at `wireVM-webmeet/runs/review/<site>/docs`. The sites are `blend86-pages99`, `paths100-joint105` and `repair112-joint105`. Use a fresh output directory for a new attempt. For each site submit the following with `site` set to its directory name.

```sh
set -eu
here=nlu-demo/benchmarks/webmeet/scripts/context/carry124
out=wireVM-webmeet/runs/carry124/a
node --preserve-symlinks "$here/record.mjs" "$site" "$out"
node "$here/score.mjs" "$site" "$out"
node "$here/score.mjs" "$site" "$out" --verify
```

The recorder accepts an optional last argument `own`, `certified` or `loadWorld` for separate processes with disjoint files. Only score once all three have completed. `verify.mjs "$site" "$out"` checks the own recording as soon as its receipt exists. In a single process the portable reader initializes its dictionary archive once at module import. The report identifies a reused archive in the certified arm. Every asset listed by delivery99 is checked on disk before and after each arm. Recorder outputs are exclusive. Interrupted recordings stay on disk without a completion receipt.

After scoring the three releases, [compare.mjs](compare.mjs) verifies all recordings, checks every paired turn against the report and writes a Markdown table to standard output. Use a fresh destination.

```sh
set -C
node "$here/compare.mjs" "$out" > "$out/comparison.md"
```

The separate [eligibility diagnostic](eligibility.mjs) reads the completed turn grades and original before-scenes. It checks which individual points the frozen change predicates already rule out before a new message arrives. It checks the same prerequisites against both restored before-scenes. The JSONL output contains one row per follow-up effect per release with the identity key and matching IDs where applicable. It reports failures of necessary conditions. A visible result can still be correct if an individual change point is unavailable.

```sh
set -C
set -o pipefail
node "$here/eligibility.mjs" "$out" > "$out/eligibility.md"
node "$here/eligibility.mjs" "$out" --jsonl | gzip -n > "$out/eligibility.jsonl.gz"
```

The standalone tests use the SOP file codec and static visible fixtures. They do not load a policy or syntax model.

```sh
node --test nlu-demo/benchmarks/webmeet/scripts/context/carry124/*.test.mjs
```

## Integrity and interpretation

- [Inputs](inputs.mjs) pins the original stories35 check, preparation, static fixtures, delivery99 headers and the full archived browser JS inventory for each site. The recorder opens only registered local assets, the message list, frozen visitor readings, input4 prefixes and provenance. The stored reference decision in each prefix is used only to validate the earlier speaker sequence and context length. The model receives the current typed reading and the selected pre-turn state. It receives no reference decision or post-turn effect.
- [Recorder](record.mjs) reads each message through that site's rVSS reader with original source coordinates. It keeps each source order explicitly because ordinary JSON serialization drops extra properties on arrays. It checks exact SOP equality against stories35, records every starting SOP document and both typed history arrays, and hashes the utterance, reading, source coordinates, world, histories and resulting observation. The released review loader alone chooses the policy and its learned boundary model.
- [Runtime adapter](observe.mjs) uses the release's `loadPolicy` and `model.run` for the first two arms. The public studio has no transcript setter. A read-only observer passes each original encoding unchanged to the model and logs its hash, size and prior channels. Real commit and rejection logic runs inside the release. The adapter preserves the shipped consent gate and presentation. All deletion confirmations are declined as in delivery99. The third arm uses the public session directly and exposes no internal encoding. It records the document and the two empty transcript arrays at entry.
- [Parity check](verify.mjs) requires every field of all 84 own records to agree with delivery99 except elapsed times. It checks world and history continuity, reader and coordinate equality, input hashes and all completion receipts. [Scoring](score.mjs) only then opens the original proof and [effect predicates](../stories35/effects.mjs). It verifies every own turn and summary against [delivery99](../delivery99/journeys.mjs), including the original labels and directed links, all previous placements and the rejection of unchanged, partial or unclean turns. Only `own` can count as a complete conversation.
- The prepared histories contain 210 earlier pairs over 70 distinct preceding turns. There is one request and one original assistant answer per such turn. The scorer checks each scoped assistant wire and reference against the recorded `replySyntax`, the history hash before and after, and every scoped visitor wire against the earlier reading. Those archived assistant replies are short. The current policy can commit multiple exchanges per visitor message. `replies.jsonl.gz` compares the old and current representations for both the own and certified arms. The report also restricts this comparison to previous turns that gave a clean correct result on the certified board. A changed response can come from the chosen actions or their outcome as well as their presentation. The experiment does not recreate an ideal current-version assistant.
- `summary.json` reports openings, follow-ups, first loss, turns after a loss and groups by the actual previous board. A pass needs an invoked clean edit and the requested visible state. Separate effect counts use the observed before and after for that arm. `turns.jsonl.gz` includes flags per requested effect and the previous board, focus and pending status. `history.jsonl.gz` links every prior exchange to its source. `followupPatterns` is keyed in the displayed arm order, with one bit per clean success. A left-only success is a loss on the right. A right-only success is a gain on the right.
- A recovery with the certified prefix is evidence of sensitivity to previous mistakes. The changed document, selection, history, exchange count and clock can all matter. Count cases where all requested individual changes succeeded but a previous mistake remained visible. Compare `loadWorld` against `certified` on the identical document to see what adding the frozen transcript changed. A failure remaining under the certified condition is a local failure with that context. No single difference proves a unique cause.

## What could flatter the result

The 14 stories and earlier results are public development material. The restored arms supply the intended prior work, skipping the need to recover from earlier failures. Multiple turns from the same story are dependent. These numbers say nothing about new visitors or performance on other tasks. No scores from these restored conditions belong in the public demo.
