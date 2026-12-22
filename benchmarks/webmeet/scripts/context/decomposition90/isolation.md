# Isolating history and earlier drawing errors

This is the R91.4 development diagnostic for wireVSS order74. It uses only the 100 independent and 100 dependent messages in [the visible development cases](../../../cases/context/decomposition90/). Authors supplied the boundaries between requests. This diagnostic cannot measure a policy's ability to discover those boundaries. All comparisons use the frozen rVSS readings, the archived order74 weights and the original [grader](grade.mjs).

## What the model receives

| Arm | Board and selection before this part | Other session state | Encoded conversation |
|---|---|---|---|
| A | Produced by earlier A steps | As produced | Committed requests and replies |
| B | Same as A | Same as A | Empty |
| D | Same board and selection as A | Fresh session | Empty |
| C | Intended result of earlier requests only | Fresh session | Empty |

Only A continues. Each other prediction is discarded after grading. All conditions start identically, so the runner executes the first part once and reports it separately. On later parts A and B compare the same encoded world and current request. Removing the history also changes subsequent positions in the input. This comparison cannot separate changes in position from changes in meaning.

B and D measure the remaining session state together, including the clock, undo history, pending questions and last action. D and C isolate the board and selection. C advances from the original board using only earlier requested effects, with each requested edit taking focus. For example, after a requested arrow the new edge takes focus. The current requested effect is read by the scorer after inference. No reference calls, desired arguments, future effects or subsequent messages enter the current prediction.

The first invocation follows the same path as the archived author split. If a reply fails during the recording of conversation history, its attempted result is archived as uncommitted. A stops at that point. Later parts are counted as blocked. A rejected operation returned normally by the executor follows the original runner's state rules. The aggregate checks the entire A replay against the archived oracle, excluding machine time.

## How to read the tables

- The archived section includes the whole message, SOP cuts, linked SOP cuts and author cuts. Its effect counts describe the final board.
- The matched table includes only follow-ups with all four probes. The raw logs keep the two distinct prior board sources, replies, chosen calls, proof of encoded inputs, observed results and failures. IDs in paired.json use the one-based part number after a slash.
- A hit uses the original grader for that request on the prefix ending at the current step. An acquired effect is a hit that was absent immediately before the step. A later correction cannot earn an earlier step credit. The final board count can still include it.
- Local exact compares the actual step against just that requested edit from its own incoming board. When a requested label is missing or the reference edit cannot be applied, the comparison is unavailable. Such rows remain in the denominator. The clean variant also requires a completed decision with no partial execution, interruption or error.
- The gains and losses in AB, BD and DC each compare the second arm to the first. The patterns in acquiredABDCIds use one bit per arm in that order. A gain in DC on a different prior board or selection is evidence consistent with a cascading error. Gains with identical prior board and focus would signal a broken control.
- The single-part error table inspects calls on the intended board, plus the shared first parts. The direct call families are specified in [the analysis](isolation.py). A family match can still have the wrong arguments. The table uses the requested postcondition to decide success. A fragment relying on an earlier pronoun can remain ambiguous after the transcript is removed.

These are paired observations within the same visible messages. Several parts share a scene and an author. No result here is a sealed estimate of real-user performance.

## Reproduction

From nlu-demo, register the two model jobs through pworker and run them in parallel.

```sh
node benchmarks/webmeet/scripts/context/decomposition90/isolate.mjs independent
node benchmarks/webmeet/scripts/context/decomposition90/isolate.mjs dependent
```

After both jobs complete, aggregate the two immutable archives locally.

```sh
python3 benchmarks/webmeet/scripts/context/decomposition90/isolation.py
```

The default destination is `benchmarks/webmeet/results/context/decomposition90/order74/isolation91/`. To preserve an earlier run, supply the same new directory name of the form `isolation91-r2` as the last argument of all three commands. The analysis refuses to overwrite an existing paired.json.
