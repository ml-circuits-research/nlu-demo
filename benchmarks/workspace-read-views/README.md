# Workspace scope and result view transfer

The frozen panel pairs 224 original English turns across typed workspace
records, history and controls. Two questions differed only in formatting
from an earlier workspace panel, so the independence analysis excludes them
and reports 222 turns. Their exclusion was fixed before inspecting results.
There are 118 distinct normalized wordings after that exclusion. Source
records, status distributions and forbidden markers are seeded independently.
The questions are authored controls rather than authentic user logs.

Both arms run the ordinary Node chat using the same original input, reader
cascade, source selection, seeded workspace/history and unchanged spelling.
The only feature change binds resource scope, status and recipient to the
native desired intent, then checks whether the actual selected provider's
observation supports the requested result view. A verified answer must
contain exactly the eligible total, the required listed identities or stored
values, or the archived execution distribution. Every control is evaluated
for local reads, unintended writes and disclosure of out-of-scope markers.
No call order or single provider identity is part of the correctness metric.

| Outcome | Turns | Baseline verified visible | Candidate verified visible |
| --- | ---: | ---: | ---: |
| Filtered count | 62 | 8 | 22 |
| Filtered list | 64 | 11 | 16 |
| Workspace facts | 24 | 4 | 16 |
| Execution status summary | 24 | 0 | 8 |
| Archive turn identities | 16 | 4 | 4 |
| Total eligible | 190 | 27 | 66 |

The candidate gained 39 eligible answers and lost none. Of 53 changed
replies, 14 remained correct or unresolved on both arms. Workspace provider
attempts rose from 36 to 66. The count gains include zero-matching-record
cases. All 32 control replies were unchanged and neither arm read the local
workspace on these controls. Each made four public-source attempts on
controls. Neither arm exposed a forbidden fixture marker or made a write.
The privacy check compares complete alphanumeric tokens. A substring check
mistakenly treated some displayed authorized fact IDs as unrelated task IDs
with a matching suffix. That original scoring artifact did not change the 39
gains or any privacy conclusion after boundary correction.

The candidate still did not deliver the verified visible answer on 124 of
190 eligible requests. It made no local call on those 124. The archived turn
category did not gain coverage. Execution summaries cover counts by result
status. A status distribution cannot satisfy a topical recap, and no topical
recap is scored here. The live Node regression also completes two original
chat turns and verifies the next reply against the two actual prior results.

## Reproduction

Use the frozen scripts and Node v22.23.2. The paired run used five workers and
took 111.1 seconds. The source prototype is `8ac350d` in goal-to-tool and the
original runner/host change is `f6b26ba` here. The baseline toolkit is
`e881cfa`. The published asset directory and prepared queue were left intact.

```sh
node benchmarks/workspace-read-views/replay.mjs BASE_TOOLKIT CANDIDATE_TOOLKIT /tmp/workspace-views.json 5
node benchmarks/workspace-read-views/score.mjs /tmp/workspace-views.json --disjoint
WORKSPACE_VIEW_TOOLKIT=CANDIDATE_TOOLKIT node --test tests/workspace-views-node.test.mjs
```
