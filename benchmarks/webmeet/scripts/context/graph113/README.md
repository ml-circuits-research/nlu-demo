# Graph failures in the 14 open drawing conversations

Run from `nlu-demo` with one or more existing delivery99 recordings. Use the
first argument as the reference for paired changes. A new recording from
paths100 or relation107 can use the same interface after delivery99 has
saved its grade.

```sh
node --test benchmarks/webmeet/scripts/context/graph113/measure.test.mjs
node benchmarks/webmeet/scripts/context/graph113/audit.mjs \
  blend86-pages99/wireVSS whole99-joint105/wireVSS
```

The audit writes one JSON document to stdout. It does not load models, run
tools, dispatch messages or write files. These are **seen development cases**.
The visitor strings are checked for collection identity and excluded from
measurement. The only program parser is the project's SOP VM parser.

## Evidence

`sources` records SHA-256 hashes. The audit checks the pinned stories35
proof, recorded messages and raw trace hash, delivery99 recorder and grader,
grade provenance, and the board carried between turns. It checks every
saved effect with the frozen scorer. Every report includes the selected
strategy and weights, original score, opening and follow-up summaries, story
totals and all 84 message records. The two boards in a reference proof share
IDs, as do the two observed boards. IDs are never compared between a proof
and a recording. Comparisons use exact node names and ordered pairs of names.

`paired` counts gains and losses on the same requested effects. Each policy
accumulated its own mistakes, so paired changes also reflect differences in
earlier board state. They do not isolate a change of weights or tools.

## Reading the evidence

- `first` points to the first failed **effect in proof order** with its
  zero-based index. `priorMissing` takes precedence when a required earlier
  object is absent or not unique. The remaining observations retain concurrent
  failures. A failure with all effects present can reflect a refusal or other
  board drift. This ordering cannot establish which internal decision caused
  the failure. An absent same-operation call for a style edit is diagnostic
  only, since another operation could have produced that effect.
- `log` lists complete drawing calls. An incomplete receipt is separate.
  Skipped and refused proposals still consume proposed slots. Missing or
  unaligned receipts make application status unknown. The real scene
  difference remains measurable. An empty stored program shows no complete
  call in that program. The archive cannot reconstruct every failed attempt
  or intermediate board. Use `creation101` for the separate baseline study
  of which literal spans were available before prediction.
- Each named `draw-node` and each explicit `new.` arrow endpoint offers one
  name slot. A numeric count or a lookup offers none. For N requested names,
  S slots and H distinct requested names proposed, `nameSlotShortfall` is
  `max(0,N-S)`. Remaining mismatches are `min(N,S)-H`, including duplicate
  names. The lower bound allows an unreadable pointer to be right. Exact
  matching uses the VM's literal encoding. If both causes are possible for
  one omitted name, `nameOrSlot` leaves the assignment open.
- `newNodes` describes new IDs still present at the end of the turn.
  `unrequestedNewLabels` includes repairs to earlier omissions.
  `labelsOutsideBoardGoal` counts labels absent from the complete reference
  board after this turn. `labelsNeverInStory` counts labels absent from all
  six reference boards of this story. It counts additions, not unique strings.
  `losses` counts previously present IDs that disappeared, allowing the exact
  requested deletion. `retitled` separates name changes on surviving IDs.
  The effects score and a physical ID delta can disagree.
- `arrowSlotShortfall` uses the same positive deficit per turn for complete
  `draw-arrow` calls. Surplus calls on other turns cannot cover a shortage.
  Proposed pairs use current known handle names or typed literal hints.
  A matching lookup hint does not prove successful binding. `reversedAdded`
  includes an extra backward edge even if the correct edge was also added.
  The exclusive arrow reasons check an earlier missing end before a missing
  new one. `priorEndMissing` and `newEndMissing` intentionally overlap.

## How much can endpoint binding alone repair?

Hold the observed final nodes, names and all other actions fixed for each
turn. Count only missing directed pairs absent on both observed boards
whose two names exist on the final board. Exclude pairs that already existed
before the turn since they cannot earn a change. Preserve every hit.

Reserve each complete arrow call tied by a changed receipt to a surviving
successful new edge. A failed explicit new-end call cannot publish its new
node in this experiment. Each other free call can supply at most one missing
pair. `extraArrowsUpper` sums the smaller of eligible pairs and free calls
**within each turn**. Unknown receipts, skipped actions, timing, duplicate
names, later validations and dependencies make this optimistic. A missing
program field leaves only the pair limit. The bound does not apply to a
different sequence of calls, newly created nodes, removing duplicates or
changes propagating to later messages.

`reverseWitnesses` identifies an unwanted surviving new edge whose two
emitted handles could be swapped on the final board to supply an absent
pair. Even this observation cannot guarantee a legal runtime correction.
The guaranteed additional effect count is zero. `arrowHitsUpper` adds the
conditional ceiling to the observed hits. It is never a model score.
