# Learning to select names on an empty board

## First observation with paths100

The most expensive problem is **selecting enough node creations and pointing them at the right names**. Missing spellings and incorrect tool corrections explain a much smaller fraction of the missing names. A single part ending after its first node is different from a whole request ending that way.

The evidence is the [visible sketch139 population](../sketch139/README.md) on the real wireVSS paths100 input4 joint93 run with boundary92. These results are descriptive. The [report](../../../results/context/titles154/paths100/report.md), [counts](../../../results/context/titles154/paths100/summary.json) and [typed records](../../../results/context/titles154/paths100/rows.jsonl.gz) include all 2,215 assignments and their signatures. The score join uses the original `before@paths100` archive. Of the 9,007 requested names, 262 have no observable result because the message was unavailable, the reading failed or execution failed. All counts below refer to the 2,155 returned boards and their 8,745 requested names unless indicated.

### Three places where things go wrong

1. **Opportunity.** Only 647 returned turns have enough calls in the right parts for a one-to-one assignment of all titles. Of those, 491 still fail to select all the correct titles. In 1,446 returns there are too few non-retry draw-node attempts, even before requiring local availability. Just 41 returns have a single creation followed by an immediate final stop. In 143 turns one part stops that way with another available local title missing. A part boundary can expose a title in a later part with no creation attempt.
2. **Choice.** The first raw draw-node hint is outside the requested set on 1,194 of 1,942 turns with a node attempt. In 1,090 of those 1,194, that same part offers at least one requested name. Across all attempts, 2,763 hints are outside the requested set. Of those, 1,278 do not even overlap the positions of any requested title. Only teaching completion of short spans would leave many of these untouched.
3. **Publication.** The 2,756 distinct raw exact choices lose 10 final titles. Another 96 titles reach the board without an exact raw draw-node choice, giving 2,842 final hits. There are 150 final corrected titles with no direct confirmed publication. A name can have both an earlier rejected hint and a later corrected publication, so these are different counts. Only 2 of the 5,903 missing titles are exclusively explained by refusal. Refusals also occur after a perfectly good earlier creation.

The fixed-attempt calculation is deliberately narrow. It first charges 3,407 missing direct hints to too few slots and then 31 to the remaining lack of available names. Part placement accounts for another 215 and choice within those opportunities for 2,336. A differently selected operation or pointer could change every subsequent step. The 5,092 matchable titles are a hindsight bound for existing slots. They do not predict the result of retraining.

For two-node drawings the raw choice gap is 338 versus 150 too few slots. For six-node drawings the same gaps are 586 and 1,321. Raw title accuracy and name count should be measured independently by drawing size.

### What is known about the SOP reading

Whole legal literals exist for 8,583 names. Only one of these is completely lost from the projected offers. Another 100 missing names have the exact source spelling without a whole literal, and 62 have no exact source spelling. These findings do not rule out unrelated attachment or boundary errors. For 1,130 missing titles, the model requested creations only in other parts of the turn. All projection and trace checks were available for the observed group.

The [case and literal table](../../../results/context/titles154/paths100-signals/summary.json) and [per-assignment collisions](../../../results/context/titles154/paths100-signals/rows.jsonl.gz) measure the **same** raw run. Of the 2,156 recorded readings, none has a protected quote marker. There are 187 compound markers among 66,982 SOP entries. Quoted-title performance remains unknown. The original message delimiters cannot be recovered from absent flags alone.

| Exact name case | Requested | Current offer | Local call | Selected | Final hit |
| --- | ---: | ---: | ---: | ---: | ---: |
| Mixed case starting with an uppercase letter | 4,325 | 4,263 | 3,422 | 1,961 | 2,033 |
| Lowercase | 4,420 | 4,319 | 3,200 | 795 | 809 |

The gap already appears when a local call is available. Case can be informative while still failing to distinguish the right pointer. A requested name can occur in several parts. Among 7,147 requested candidate and part combinations where at least one node attempt occurs, 7,103 share their case class with an unwanted alternative. This falls to 7,040 after including literal flags and 5,373 after including the per-entry case sequence and width. In the 1,090 parts with a first wrong hint and at least one requested alternative, 573 first hints have the same case as a requested title. Even the richer case and width pattern collides for 205. These tables cannot estimate the gain from giving a policy these features.

### First lookups that already carried the exact name

The supplementary [typed lookup table](../../../results/context/titles154/paths100-queries/summary.json) and [linked observations](../../../results/context/titles154/paths100-queries/rows.jsonl.gz) include final hits and misses. The unit is one requested title per turn. These counts cover the first lookup using its exact pointer. They exclude lookups for other values and repeated lookups of the same title.

Of 748 first queries with a missing result, all 748 had the exact usable title in the same part. Every hint survived unchanged, with a linked receipt and zero named matches. There were no later draw-node attempts with that pointer in the same part. Five titles were created by exact pointer in a later part. Of the 743 that remained missing, 430 had node attempts only in other parts, 265 had at least one local attempt using another title, and 48 had no node attempt in any part.

An additional 18 missing titles received an ambiguous lookup, and 98 received a found result. Of the latter, the tool overrode the hint in 8 cases. A found result can refer to a different label. There are also 540 first found lookups on exact names already present at that step and present in the final result. A query that uses a title is evidence about choosing a pointer. It cannot establish that a creation was warranted at that step.

### Concrete records

All IDs here are development assignments, read after prediction. The prefix `sketch127` identifies the collection. The policy in this table is **paths100**.

| ID | Observed cause |
| --- | --- |
| `sketch127-00100` | The first part offers both `helipad` and `display team`. The two node hints are `a box` and `another`. The second part queries `helipad` and the lookup returns missing. Neither requested title reaches the board. |
| `sketch127-00335` | The first part creates `Mirrored steps`. The second offers `Weight transfer` and uses it for a lookup. There is no node creation in the second part. |
| `sketch127-00024` | The first part selects `Distress` without the full title as a local candidate. The next part offers `Distress call 82` but the selected value includes `Give` as well. Two attempted titles bracket a missing one without identifying a unique intended call. |
| `sketch127-00241` | A raw hint of `Thread` produces `Waxed Thread`. The correction gains a requested title. |
| `sketch127-04747` | The raw choice `sing-along` is exact. The engine publishes `sing-along sing-along`. |
| `sketch127-08147` | The only complete loss from the whole legal offer to all actual parts concerns `glen torran`. |

### Recommended learning checks

* On verified **training** drawings, supervise identification of the set of needed new titles alongside the usual next action and pointer. Keep each valid occurrence of the same title. Include the other offered shorter, longer, crossing and unrelated labels as competitors when they are provably outside the requested set. Mask unknown or ambiguous targets. A correct title for a later step is a valid future goal, even if it is wrong at the current step.
* Make the same policy learn the difference between a needed new node and a lookup of an already created node. At each training prefix, use the actual linked publication and live world after failed or corrected edits. Measure how many titles still need creation, separately from how many have already been mentioned or looked up. Carry unresolved evidence across real part boundaries. Never let a lookup create a node automatically.
* Compare complete board, directed edges, unrequested changes, first-choice accuracy, enough local calls and final missing names under the same split. Check commands on existing boards and untouched remarks alongside empty openings. A gain in node count alone can include extra unwanted nodes. No diagnostic target or example above should enter training or inference.

### What could flatter this result

The authors and earlier models share subject matter across development and training. Repeated mentions, shorter labels, case and graph complexity vary together. The same developer-visible cases guided this diagnosis. Missing observations are explicit. Detected titles can still be linked incorrectly, have the wrong style or appear alongside unwanted objects. In paths100, 164 observed requests contain every requested name and only 96 have exactly the requested name set. Just 48 meet the original clean semantic criterion. The full strict drawing score, complete conversation tests and previously unseen evidence remain separate.
