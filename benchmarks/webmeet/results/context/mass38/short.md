# Short named drawing requests

This is an offline recount of existing public development runs for R40.3 and R40.4. It does not run a reader or policy. The 300 visitor requests, boards, checks, recorded calls, errors and official scene grades stay unchanged. Each candidate is the stated input4 checkpoint with seed 731. The JSON reports include weight digests and hashes of the original control logs. The corresponding compressed JSONL files contain one diagnostic row per candidate and request.

## What the panel can establish

The original [fixture check](../../../scripts/context/clutter-check.mjs) certifies that each annotated target name and arrow endpoint appears verbatim. All six nodes start grey. The label-present count measures handles in these named requests. There is no separate annotation for pointing by colour or by position. Those fields are null. The colour group asks to **change** a colour. A target's location on a board is not a reference to it by location.

The 300 requests contain 350 intended edits and 411 existing-node roles, counting the source and destination of each of 61 arrows separately. The 200 single-target edits exclude arrows and paired requests. In these tables, a right node means the handle in the annotated argument slot matches, independently of operation and value. Ordered arrow endpoints must both match for that edit's nodes field. A correctly issued argument can still be part of a rejected call.

| Candidate | Official scene / 300 | One named target / 200 | Both arrow endpoints / 50 single arrows | Named roles / 411 |
|---|---:|---:|---:|---:|
| joint toolVSS | 35 | 41 | 2 | 74 |
| joint wireVSS | 57 | 59 | 5 | 118 |
| query toolVSS | 42 | 45 | 4 | 85 |
| query wireVSS | 59 | 56 | 8 | 115 |
| pairs toolVSS | 42 | 46 | 3 | 90 |
| pairs wireVSS | 63 | 57 | 7 | 126 |
| arrows toolVSS | 44 | 45 | 4 | 93 |
| arrows wireVSS | 67 | 57 | 11 | 129 |
| names toolVSS | 76 | 79 | 4 | 141 |
| names wireVSS | 87 | 81 | 10 | 155 |

## Lookups

For each planned action, the diagnostic records consecutive draw-find calls before the next non-find call. No other tool is skipped. When a lookup occurs and the action is missing, the lookup still appears in the diagnostic. Each expected role is checked against those lookup literals. The best observed match is counted once per role in the order full label, one exact component, other. Literal comparison ignores case as the drawing lookup does. A nonliteral handle counts as other. The lookup of one word can identify a different legal node.

For an arrow, the logged calls do not explicitly say which lookup was for which endpoint. Both expected endpoints are compared against the preceding queries. This reports presence of a name in a query and can overstate intended binding. The action's actual handle is checked separately. Leading lookup requests count whole messages. The final four columns count the 148 two-word roles. The 63 requested new names in rename operations are all single words, so these results do not measure two-word replacement names.

| Candidate | Begins with find / 300 | Full | One word | Other | No lookup |
|---|---:|---:|---:|---:|---:|
| joint toolVSS | 2 | 0 | 0 | 1 | 147 |
| joint wireVSS | 1 | 0 | 1 | 0 | 147 |
| query toolVSS | 2 | 0 | 0 | 1 | 147 |
| query wireVSS | 3 | 0 | 1 | 1 | 146 |
| pairs toolVSS | 8 | 0 | 0 | 4 | 144 |
| pairs wireVSS | 7 | 0 | 1 | 2 | 145 |
| arrows toolVSS | 26 | 8 | 4 | 3 | 133 |
| arrows wireVSS | 20 | 1 | 5 | 3 | 139 |
| names toolVSS | 132 | 18 | 30 | 12 | 88 |
| names wireVSS | 120 | 15 | 27 | 12 | 94 |

## Two edits in one request

Rows remain in annotated order even when the opposite order would yield the same board. The first raw call and the first call after leading finds are recorded separately. Both exact counts agree in the original six rows. An operation requires the correct tool and, for draw-set, the right property. The tool-only count is also recorded. Scale direction counts as a value. Four second actions are arrows with no ordinary value. For them both endpoints count as nodes, leaving 46 eligible values. Missing second actions count as failures on the applicable denominators. The individual checks are independent. Exact requires the complete annotated call, including all arguments. Only the original official pass field measures the final scene, including the effects of errors, reversed plans and additional calls.

| Candidate | First exact / 50 | Second issued / 50 | Second operation / 50 | Second nodes / 50 | Second value / 46 | Second exact / 50 | Official scene / 50 |
|---|---:|---:|---:|---:|---:|---:|---:|
| joint toolVSS | 2 | 32 | 15 | 4 | 11 | 2 | 0 |
| joint wireVSS | 9 | 31 | 23 | 6 | 19 | 4 | 0 |
| query toolVSS | 4 | 33 | 19 | 5 | 15 | 2 | 0 |
| query wireVSS | 5 | 33 | 25 | 7 | 16 | 4 | 2 |
| pairs toolVSS | 2 | 35 | 23 | 7 | 19 | 5 | 0 |
| pairs wireVSS | 14 | 34 | 30 | 8 | 22 | 8 | 4 |
| arrows toolVSS | 2 | 32 | 22 | 4 | 18 | 3 | 0 |
| arrows wireVSS | 13 | 34 | 30 | 12 | 23 | 11 | 5 |
| names toolVSS | 10 | 28 | 18 | 7 | 12 | 4 | 2 |
| names wireVSS | 15 | 28 | 24 | 11 | 19 | 9 | 5 |

For the pairs stage, among the 14 wireVSS requests with an exact first action, 10 had a second action, 9 chose its operation, 4 chose its nodes, 6 of 11 provided the right ordinary value, and 4 had an exact second action. For toolVSS only 2 requests had an exact first action. Both had a second action, 1 chose its operation, 0 chose its nodes, 1 of 2 supplied its value and 0 completed it exactly. Such small conditional groups are descriptive only.

## Recount

Run from the workspace root. The [script](../../../scripts/context/mass38/short.py) checks pinned public fixtures, board hashes, reader hashes and row identities, and refuses to overwrite a different result. Supply only stages with both frozen control logs available.

    python3 -B nlu-demo/benchmarks/webmeet/scripts/context/mass38/short.py joint query pairs
    python3 -B nlu-demo/benchmarks/webmeet/scripts/context/mass38/short.py arrows
    python3 -B nlu-demo/benchmarks/webmeet/scripts/context/mass38/short.py names
