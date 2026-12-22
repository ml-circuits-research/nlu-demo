# Joint VSS development results

Each number is a count on a visible, repeatedly inspected English development panel. The selected model supplies all actions, arguments and stopping decisions. There is no combined score. These runs are separate from the public demo and from sealed evaluation.

## The same cases at each stage

| Candidate | Edits /300 | Knowledge /215 | Mixed knowledge /31 | Profile direction /108 |
|---|---:|---:|---:|---:|
| [toolVSS parent](parent.json) | 16 | 165 | 8 | 55 |
| [toolVSS initial](initial.json) | 28 | 164 | 11 | 44 |
| [toolVSS joint](joint.json) | 35 | 159 | 8 | 47 |
| [toolVSS query](query.json) | 42 | 158 | 8 | 48 |
| [toolVSS pilot](pilot.json) | 31 | 156 | 8 | 12 |
| [toolVSS pairs](pairs.json) | 42 | 150 | 8 | 44 |
| [toolVSS arrows](arrows.json) | 44 | 143 | 8 | 49 |
| [toolVSS names](names.json) | 76 | 151 | 7 | 44 |
| [wireVSS parent](parent.json) | 40 | 204 | 23 | 55 |
| [wireVSS initial](initial.json) | 46 | 203 | 24 | 53 |
| [wireVSS joint](joint.json) | 57 | 200 | 20 | 60 |
| [wireVSS query](query.json) | 59 | 205 | 22 | 60 |
| [wireVSS pilot](pilot.json) | 61 | 202 | 20 | 49 |
| [wireVSS pairs](pairs.json) | 63 | 207 | 19 | 58 |
| [wireVSS arrows](arrows.json) | 67 | 203 | 21 | 46 |
| [wireVSS names](names.json) | 87 | 202 | 21 | 49 |

[Drawing cases](../../../cases/context/clutter/requests.jsonl) start on the six-node board. Each [knowledge conversation](../../../cases/conversations/knowledge.jsonl) must match every expected answer, including evidence when requested. The [interruption panel](../../../scripts/context/interruptions.mjs) prepares a specific interview question, asks for a drawing edit, then uses a reply to that question. It checks the first new score on the known axis against the intended direction. It does not measure the accuracy of an entire profile, opening an interview, or independently identifying several axes.

## Edits by task

| Candidate | Colour /50 | Rename /50 | Arrow /50 | Size /50 | Shape /50 | Two edits /50 |
|---|---:|---:|---:|---:|---:|---:|
| [toolVSS parent](parent.json) | 5 | 2 | 0 | 7 | 2 | 0 |
| [toolVSS initial](initial.json) | 6 | 6 | 1 | 9 | 6 | 0 |
| [toolVSS joint](joint.json) | 6 | 6 | 1 | 12 | 10 | 0 |
| [toolVSS query](query.json) | 6 | 7 | 3 | 14 | 12 | 0 |
| [toolVSS pilot](pilot.json) | 4 | 4 | 3 | 11 | 9 | 0 |
| [toolVSS pairs](pairs.json) | 5 | 8 | 3 | 14 | 12 | 0 |
| [toolVSS arrows](arrows.json) | 9 | 11 | 4 | 10 | 10 | 0 |
| [toolVSS names](names.json) | 16 | 13 | 4 | 23 | 18 | 2 |
| [wireVSS parent](parent.json) | 7 | 2 | 7 | 12 | 12 | 0 |
| [wireVSS initial](initial.json) | 10 | 6 | 5 | 13 | 12 | 0 |
| [wireVSS joint](joint.json) | 11 | 6 | 5 | 21 | 14 | 0 |
| [wireVSS query](query.json) | 7 | 6 | 8 | 20 | 16 | 2 |
| [wireVSS pilot](pilot.json) | 9 | 10 | 6 | 21 | 14 | 1 |
| [wireVSS pairs](pairs.json) | 11 | 6 | 7 | 22 | 13 | 4 |
| [wireVSS arrows](arrows.json) | 11 | 9 | 11 | 19 | 12 | 5 |
| [wireVSS names](names.json) | 12 | 13 | 10 | 24 | 23 | 5 |

## What changed between query and pairs on the same boards

| Task | Both correct | Gained | Lost | Both failed |
|---|---:|---:|---:|---:|
| toolVSS all | 26 | 16 | 16 | 242 |
| toolVSS colour | 3 | 2 | 3 | 42 |
| toolVSS rename | 4 | 4 | 3 | 39 |
| toolVSS connect | 0 | 3 | 3 | 44 |
| toolVSS scale | 9 | 5 | 5 | 31 |
| toolVSS shape | 10 | 2 | 2 | 36 |
| toolVSS pair | 0 | 0 | 0 | 50 |
| wireVSS all | 38 | 25 | 21 | 216 |
| wireVSS colour | 7 | 4 | 0 | 39 |
| wireVSS rename | 2 | 4 | 4 | 40 |
| wireVSS connect | 5 | 2 | 3 | 40 |
| wireVSS scale | 16 | 6 | 4 | 24 |
| wireVSS shape | 8 | 5 | 8 | 29 |
| wireVSS pair | 0 | 4 | 2 | 44 |

## What happened to the 108 replies

The last four columns partition trials without an accepted score on the requested axis. Closed first means the model began by closing the question and the requested score was absent. The failure column includes errors and missing invocations. A reply trial can be unavailable if the reader failed or the original question was no longer pending.

| Candidate | Correct | Wrong or neutral | Closed first | Other unscored | Failed | No reply trial |
|---|---:|---:|---:|---:|---:|---:|
| [toolVSS parent](parent.json) | 55 | 43 | 6 | 1 | 2 | 1 |
| [toolVSS initial](initial.json) | 44 | 45 | 0 | 8 | 10 | 1 |
| [toolVSS joint](joint.json) | 47 | 39 | 10 | 7 | 4 | 1 |
| [toolVSS query](query.json) | 48 | 46 | 6 | 2 | 5 | 1 |
| [toolVSS pilot](pilot.json) | 12 | 8 | 83 | 2 | 2 | 1 |
| [toolVSS pairs](pairs.json) | 44 | 24 | 38 | 1 | 0 | 1 |
| [toolVSS arrows](arrows.json) | 49 | 25 | 32 | 1 | 0 | 1 |
| [toolVSS names](names.json) | 44 | 35 | 28 | 0 | 0 | 1 |
| [wireVSS parent](parent.json) | 55 | 41 | 8 | 1 | 2 | 1 |
| [wireVSS initial](initial.json) | 53 | 47 | 4 | 1 | 2 | 1 |
| [wireVSS joint](joint.json) | 60 | 43 | 1 | 1 | 2 | 1 |
| [wireVSS query](query.json) | 60 | 47 | 0 | 0 | 0 | 1 |
| [wireVSS pilot](pilot.json) | 49 | 35 | 22 | 1 | 0 | 1 |
| [wireVSS pairs](pairs.json) | 58 | 39 | 10 | 0 | 0 | 1 |
| [wireVSS arrows](arrows.json) | 46 | 40 | 21 | 0 | 0 | 1 |
| [wireVSS names](names.json) | 49 | 34 | 22 | 2 | 0 | 1 |

## Six-turn drawing stories

[Fourteen stories](../../../cases/context/stories35/README.md) start with a blank board. Own uses the actual resulting state, including mistakes. Prepared supplies the correct state and exchanges before every turn. An individual effect can succeed on an otherwise incorrect board.

| Candidate | Own effects /299 | Own turns /84 | Own stories /14 | Prepared effects /299 | Prepared turns /84 |
|---|---:|---:|---:|---:|---:|
| [toolVSS initial](initial.json) | 3 | 0 | 0 | 3 | 0 |
| [toolVSS joint](joint.json) | 1 | 0 | 0 | 11 | 0 |
| [toolVSS query](query.json) | 1 | 0 | 0 | 7 | 0 |
| [toolVSS pilot](pilot.json) | 1 | 0 | 0 | 8 | 0 |
| [toolVSS pairs](pairs.json) | 1 | 0 | 0 | 10 | 0 |
| [toolVSS arrows](arrows.json) | 0 | 0 | 0 | 5 | 0 |
| [toolVSS names](names.json) | 19 | 0 | 0 | 21 | 0 |
| [wireVSS initial](initial.json) | 9 | 0 | 0 | 19 | 0 |
| [wireVSS joint](joint.json) | 10 | 0 | 0 | 20 | 1 |
| [wireVSS query](query.json) | 3 | 0 | 0 | 16 | 0 |
| [wireVSS pilot](pilot.json) | 14 | 0 | 0 | 27 | 0 |
| [wireVSS pairs](pairs.json) | 4 | 0 | 0 | 16 | 0 |
| [wireVSS arrows](arrows.json) | 6 | 0 | 0 | 19 | 0 |
| [wireVSS names](names.json) | 13 | 0 | 0 | 20 | 0 |

## How to interpret the comparisons

The input4 parent uses world state, committed exchanges when present and the current request. Initial and joint are successive fits. Joint and query have matching schedules with different training plans for 354 colour references. Query trains the model to look up a node before editing it. Pilot branches from joint and adds only an early subset of the new data. Pairs branches from query, includes the full set of admitted paired drawing operations and additional profile control, scoring and rename examples. It does not count the pilot subset twice.

Arrows supervises both endpoints. Names also teaches lookup by whole label. The two stages have the same visitors and scheduled steps as pairs. Length grouping can alter their order. See [name and argument traces](short.md) and [profile replies across histories](replies/README.md).

The longer training time, data mix and supervision all change between query and pairs. A gain on these panels cannot establish the effect of data volume alone. The same cases were examined during development. Seed 731 is exploratory. A single paraphrase per profile combination in training does not establish generalization.

## Recount

[Panel scripts](../../../scripts/context/mass38) write [raw controls](../stories35/controls) and [story calls and grades](../stories35/runs). The parent controls are under [exchanges](../exchanges). Each summary above includes the weights digest and paths to the raw files. The [training coverage tables](https://github.com/ml-circuits-research/wireVM-webmeet/tree/main/tests/lineage/simulation/mass38) count the actual scheduled rows. Run report.py with the stage names, then compare.py to reproduce this page from the saved files.
