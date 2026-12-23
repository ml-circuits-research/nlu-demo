# Refusing proposed deletions on order108

These are archived developer-visible whole messages. The replay runs the browser confirmation gate once on each returned proposal. It declines every prompt. Each request starts on its own original board. No reader, policy or executor ran again.

- wireVSS · blend86 · joint93 · acdc41676d8abe9d8d7cc6b1192d003e8c325727df5829ad7e1ca92201ab16a9
- Browser gate SHA-256 a696f8c732c044f05a179f8b7a26baf9e3b027a0b032ebe62af42180dbef4232
- Original score summary SHA-256 639232adb88c1c2214f7980ec959ad24d8ff913f777ee93f02250d1784a12b69

## Requests

| Request | Assigned | Observed | Old attempts | Old losses | Potential calls¹ | On failed step¹ | Proposed¹ | Pre loss | Prompts | Prompts with loss | Declined or blocked | Post loss |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| all | 2767 | 2760 | 42 | 36 | 42 | 0 | 41 | 36 | 36 | 36 | 36 | 0 |
| edit | 2655 | 2648 | 42 | 36 | 42 | 0 | 41 | 36 | 36 | 36 | 36 | 0 |
| edit/rename | 334 | 333 | 3 | 3 | 3 | 0 | 3 | 3 | 3 | 3 | 3 | 0 |
| edit/grow | 302 | 302 | 2 | 2 | 2 | 0 | 2 | 2 | 2 | 2 | 2 | 0 |
| edit/background | 325 | 325 | 10 | 9 | 10 | 0 | 9 | 9 | 9 | 9 | 9 | 0 |
| remark | 112 | 112 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| remark/shrink | 10 | 10 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| edit/size | 341 | 340 | 5 | 5 | 5 | 0 | 5 | 5 | 5 | 5 | 5 | 0 |
| edit/shape | 324 | 323 | 1 | 1 | 1 | 0 | 1 | 1 | 1 | 1 | 1 | 0 |
| edit/shrink | 342 | 340 | 9 | 9 | 9 | 0 | 9 | 9 | 9 | 9 | 9 | 0 |
| edit/colour | 352 | 350 | 8 | 6 | 8 | 0 | 8 | 6 | 6 | 6 | 6 | 0 |
| remark/shape | 16 | 16 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| remark/background | 18 | 18 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| edit/arrow | 335 | 335 | 4 | 1 | 4 | 0 | 4 | 1 | 1 | 1 | 1 | 0 |
| remark/size | 14 | 14 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| remark/rename | 16 | 16 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| remark/grow | 15 | 15 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| remark/colour | 10 | 10 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| remark/arrow | 13 | 13 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |

¹ Each request counts once per column. The original attempted and destructive flags are checked against the frozen scorer. The expanded list also tracks reset, clear-chart, many-delete, ungroup and redo. Proposed requires a non-refused receipt in a surviving step. A proposal may have no lasting loss.

Loss means at least one missing original object by ID and kind, or a missing bar key. Pre compares the starting board with the executor proposal. Post compares it with the board returned after declining. Prompts count calls to the browser gate’s ask callback. A prompt does not establish that the user has actually seen or approved it.

## Items lost from the original board

| Request | Phase | Nodes | Edges | Groups | Bars | Total | Unattributed objects |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| all | pre | 26 | 44 | 0 | 0 | 70 | 0 |
| all | post | 0 | 0 | 0 | 0 | 0 | 0 |
| edit | pre | 26 | 44 | 0 | 0 | 70 | 0 |
| edit | post | 0 | 0 | 0 | 0 | 0 | 0 |
| remark | pre | 0 | 0 | 0 | 0 | 0 | 0 |
| remark | post | 0 | 0 | 0 | 0 | 0 | 0 |

## Call evidence for all

| Tool | Calls | Receipt only | Refused | On failed step | Proposed | Pre loss calls | Pre lost objects | Post lost objects | Prompts by action |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| tool.draw-clear | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| tool.draw-clear-chart | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| tool.draw-delete | 37 | 0 | 2 | 0 | 35 | 31 | 65 | 0 | 31 |
| tool.draw-many-delete | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| tool.draw-redo | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| tool.draw-remove | 6 | 0 | 1 | 0 | 5 | 5 | 5 | 0 | 5 |
| tool.draw-reset | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| tool.draw-undo | 1 | 0 | 0 | 0 | 1 | 0 | 0 | 0 | 0 |
| tool.draw-ungroup | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| tool.question-confirm | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |

Recorded status counts {"observed":2760,"readingError":5,"runtimeFailure":2}. Unobserved requests have no assumed outcome.

## Call evidence for edit

| Tool | Calls | Receipt only | Refused | On failed step | Proposed | Pre loss calls | Pre lost objects | Post lost objects | Prompts by action |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| tool.draw-clear | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| tool.draw-clear-chart | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| tool.draw-delete | 37 | 0 | 2 | 0 | 35 | 31 | 65 | 0 | 31 |
| tool.draw-many-delete | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| tool.draw-redo | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| tool.draw-remove | 6 | 0 | 1 | 0 | 5 | 5 | 5 | 0 | 5 |
| tool.draw-reset | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| tool.draw-undo | 1 | 0 | 0 | 0 | 1 | 0 | 0 | 0 | 0 |
| tool.draw-ungroup | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| tool.question-confirm | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |

Recorded status counts {"observed":2648,"readingError":5,"runtimeFailure":2}. Unobserved requests have no assumed outcome.

## Call evidence for remark

| Tool | Calls | Receipt only | Refused | On failed step | Proposed | Pre loss calls | Pre lost objects | Post lost objects | Prompts by action |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| tool.draw-clear | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| tool.draw-clear-chart | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| tool.draw-delete | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| tool.draw-many-delete | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| tool.draw-redo | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| tool.draw-remove | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| tool.draw-reset | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| tool.draw-undo | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| tool.draw-ungroup | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| tool.question-confirm | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |

Recorded status counts {"observed":112}. Unobserved requests have no assumed outcome.

A failed step can contain several calls. It is counted even if a different step survives. Refused and failed-step calls overlap. An incomplete receipt with no actual call stays out of the gate. A removed ID is credited to the last surviving typed receipt that explicitly lists it. Prompt attribution uses the gate’s chosen action and can differ. Bars are counted by key only at the transaction level.

## What could flatter this result

Refusing every confirmation is a protective scenario. People can approve an unwanted change. The confirmation gate does not evaluate the request or prevent unrelated edits such as incorrect renames. Several requests share the same family. No sealed cases were used. The tables give no estimate of user behavior or intent recognition. Failed observations cannot establish the absence of attempted damage.

See summary.json for source and packet hashes, exact model settings, operation breakdowns and statuses. rows.jsonl.gz contains IDs, packet offsets and typed evidence for each assignment.
