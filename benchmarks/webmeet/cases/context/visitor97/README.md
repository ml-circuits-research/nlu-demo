# Visitor97 — a second reading of diagram requests

[reading.jsonl](reading.jsonl) records what a Codex agent understood a visitor
to be asking for in the 300 visible development messages from
[decomposition90](../decomposition90/). These are judgments by one agent.
No visitors voted, and no human agreement rate has been measured.

The agent read each complete message in isolation, with its supplied board,
before checking the original effect list for alignment. The original cases
and labels were visible. The agent also wrote the original dependent group,
so that group shares an author with this reading. No model output, run
result or benchmark implementation was consulted for these judgments.

Keep these notes separate from exact success. The original cases and scorer
remain authoritative for that measure. Use this file only for a separate
offline description of visual alternatives. Never supply the notes or their
derived tags to inference, a writer, a training process or an input selector.

## Reading a record

Each line contains the original `id` and a `goals` list. The 644 requested
effects each have one entry. The other 30 messages each have one explicit
no-action entry.

| Field | Meaning |
| --- | --- |
| `part` | One-based part of the original message. All parts were read together. |
| `effectIndex` | Zero-based position in the original effects list, or `null` for a no-action control. |
| `operation` | `colour`, `size`, `node`, `rename`, `arrow` or `none`. |
| `subject` | Affected box, new box name, old name for a rename or origin of an arrow. Null for no action. |
| `value` | Original colour or size tag, replacement name or arrow destination. Null for creation and no action. |
| `surface` | `fill` for the interior, `outline` for the boundary, `either` when either placement conveys the requested hue, or `unspecified` outside a colour instruction. |
| `magnitude` | `large` and `small` specify the desired size. `larger` and `smaller` describe a change relative to the starting size. Other goals use `unspecified`. |
| `after` | Zero-based earlier effects needed for an antecedent, a new name or entity, a shared instruction or explicit sequencing. An empty list gives no additional order constraint. |
| `excludePartial` | True rules out an alternative interpretation for that goal. False permits only the narrow visual alternative recorded alongside it. |
| `alternative` | Optional description of the allowed variation. |
| `ambiguous` | Present and true where an additional reading still needs judgment. It never authorizes an extra edit. |
| `reason` | The cue or context behind this particular judgment. |

## Limits of a visual alternative

A colour alternative requires the same box and hue. For example,
`controls-011` leaves the placement of red open. The apprentices in
`controls-001` should see a purple **fill**. A purple border alone misses
that request. Both entries retain the original operation tag.

A relative size request can be satisfied by different ways of changing the
same box in the requested direction. The amount still matters. In
`controls-008`, “a bit” supports a modest reduction. In `dependent-028`,
“up to large” gives an explicit endpoint, so a mere increase is insufficient.
Two tool sequences that produce the identical requested state need no
interpretive exception.

Changing the subject, swapping arrow endpoints, losing a required label,
omitting a requested effect or adding an unsolicited edit changes the
meaning. No visual alternative excuses any of these. Preserve the
dependencies in `after` when interpreting fragments. The notes impose no
extra execution sequence on unrelated edits. All no-action messages require
the board to remain unchanged.

Two entries carry an explicit ambiguity flag. In `dependent-001`, “before”
may refer to the event sequence or the placement of Warm-up. The later
arrow makes the sequence clear. In `independent-062`, “a small Charity
node” appears among additions, yet Charity already exists. Resizing the
existing box is the conservative reading. Neither case grants an optional
extra operation.

## Counts of judgments

| Source | Outline only | Fill only | Either | Named size | Relative size | No action |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| [Controls](../decomposition90/controls.jsonl) | 0 | 2 | 12 | 2 | 12 | 30 |
| [Dependent](../decomposition90/dependent.jsonl) | 0 | 12 | 55 | 41 | 3 | 0 |
| [Independent](../decomposition90/independent.jsonl) | 62 | 0 | 0 | 59 | 0 | 0 |
| Total | 62 | 14 | 67 | 102 | 15 | 30 |

The remaining 384 effects comprise 169 arrows, 108 renames and 107 new
nodes. These counts describe wording, with no model predictions involved.

## Source fingerprints

| File | SHA-256 |
| --- | --- |
| controls.jsonl | `3714be080332a739b653b17823539f03568a69f93d1b9336278632a134531921` |
| dependent.jsonl | `9990d828ac1e85f98533756362053b0687292fdf582637b91cf805abd2105f5d` |
| independent.jsonl | `90e51e95f730c98a01740dc5de6f724fc1e048c6fb05db4f436dac3b373eadf5` |
| reading.jsonl | `7f389d86de12bedca7a520923af24545300ae89bc8463c980b8aab9412205058` |
