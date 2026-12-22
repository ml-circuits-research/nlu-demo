# Complex drawing results at seed 731

[Later continuations](continuations.md) · [Object and value projections](attachments.md) · [Missing structures and correlations](support.md)

All four policies scored **0 of 84 exact turns** on their own boards and **0 of 84** on correct prefixes. Every policy ended with **0 of 14** complete final boards and **0 of 14** conversations correct throughout. This is a visible development panel, frozen in nlu-demo `6470d83` before prediction. [Visitor sentences and definitions](../../../cases/context/stories35/README.md) and [reproduction instructions](../../../scripts/context/stories35/README.md) apply to every row. The author inspected all sentences and expected results during panel development. No visitor messages were generated with the training writer.

## Where the plans fall short

Each cell with two numbers gives the autonomous trial first and the prepared prefix trial second. There are 299 requested effects in each trial. An emitted call can be rejected, so ordered attempts overstate useful work. The last column counts turns with fewer than two complete calls among 84 requests that all need at least two.

| Model and archive | Actual effects | Ordered operation matches | Ordered typed call matches | Rejected turns | Fewer than two calls |
| --- | ---: | ---: | ---: | ---: | ---: |
| [toolVSS transfer33 order32, input 1](runs/toolVSS-transfer33-order32-731/summary.json) | 0 / 10 | 30 / 62 | 5 / 13 | 76 / 55 | 67 / 74 |
| [wireVSS transfer33 order32, input 1](runs/wireVSS-transfer33-order32-731/summary.json) | 5 / 16 | 33 / 76 | 9 / 28 | 74 / 41 | 69 / 58 |
| [toolVSS references34 explicit, input 4](runs/toolVSS-references34-explicit-731/summary.json) | 4 / 1 | 32 / 52 | 6 / 9 | 72 / 52 | 67 / 80 |
| [wireVSS references34 explicit, input 4](runs/wireVSS-references34-explicit-731/summary.json) | 5 / 5 | 51 / 54 | 9 / 15 | 64 / 32 | 58 / 80 |

No policy produced a single committed requested effect in a five to ten action turn. This includes all 14 openings. A first-turn failure leaves many later targets unavailable. Even on the correct boards, all four policies frequently stop early or select an operation for a different task.

| Required actions | Turns | Possible effects | toolVSS input 1 | wireVSS input 1 | toolVSS input 4 | wireVSS input 4 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 2 | 30 | 60 | 0 / 4 | 0 / 4 | 1 / 0 | 0 / 1 |
| 3 | 25 | 75 | 0 / 4 | 0 / 7 | 0 / 1 | 0 / 2 |
| 4 | 14 | 56 | 0 / 2 | 5 / 5 | 3 / 0 | 5 / 2 |
| 5 | 2 | 10 | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 |
| 6 | 2 | 12 | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 |
| 7 | 6 | 42 | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 |
| 8 | 2 | 16 | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 |
| 9 | 2 | 18 | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 |
| 10 | 1 | 10 | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 |

Examples from [wireVSS transfer33](runs/wireVSS-transfer33-order32-731/observed.jsonl.gz) show distinct errors.

- In painting.1 it tried to draw an arrow before it had created a node. There was no valid source. In painting.2 on a prepared board it changed Survey into a diamond but stopped before renaming it Condition.
- In solar.4 with the correct prefix, it created Meter as a circle, placed Battery below Lamp and omitted the arrow. Two requested effects happened, with an unintended move. In its autonomous trial it attempted to place Meter relative to itself and the executor discarded the transaction.
- In 27 autonomous turns and 13 prepared turns it tried to close a profile question when none was available. All these attempts failed before a complete call was emitted.

## Raw logs

All pworker jobs finished successfully on 2026-12-22 and independently regenerated matching grades with `--verify`. The ZIP hashes, per-turn grades and timing distributions accompany each log. Elapsed times here also include archive load, drawing checks and grading.

| Model | pworker job | UTC start | Seconds | Raw |
| --- | --- | --- | ---: | --- |
| toolVSS input 1 | gpu-3bbe859c5ec0 | 10:22:10.801 | 3.890 | [log](runs/toolVSS-transfer33-order32-731/observed.jsonl.gz) |
| wireVSS input 1 | gpu-1fa2a3163f67 | 10:22:25.805 | 16.513 | [log](runs/wireVSS-transfer33-order32-731/observed.jsonl.gz) |
| toolVSS input 4 | gpu-84bae708b6f9 | 10:22:10.810 | 6.894 | [log](runs/toolVSS-references34-explicit-731/observed.jsonl.gz) |
| wireVSS input 4 | gpu-af87d619af5f | 10:22:25.821 | 25.880 | [log](runs/wireVSS-references34-explicit-731/observed.jsonl.gz) |

## Training exclusion check

The training owner checked [all 85 exclusion hashes](../../../cases/context/stories35/exclude.json), including the withdrawn draft, against every accepted backward31 cohort and confirmed no normalized exact matches. Both this panel and the R33.4 panel were included in screening the next 1,412 sibling candidates. This is an exact text check reported by the training owner. The development writer did not inspect the training conversations.

## What could flatter this result

The prepared trials supply an ideal prefix. Partial effects can coexist with unwanted edits. Typed call counts compare to one acceptable ordering and can also understate alternatives. The writer knew the supported tools. Only one seed was run per policy. The input 1 and input 4 archives also differ in training, so this comparison cannot isolate the effect of history. Each story contributes six dependent turns.
