# Profile replies on the names candidates

This is the [same public development diagnostic](../../../../scripts/context/mass38/replies.md) as the [query and pairs runs](../replies/README.md). The new [driver](../../../../scripts/context/mass38/replies41/) accepted the names archives. Both matched all 48 prepared frames and all 432 input contexts. Only the final visitor reply was predicted. The openings, drawing requests and tool acknowledgments were supplied as history.

[Counts, weights and hashes](names.json) · [CPU jobs](names-jobs.json)

Each context has the same 144 public replies. The original scorer counts 91 confirmed directional answers and 13 with no confirmed evidence for the requested axis. It retains the 40 disputed answers for failure and board-change counts. Signed accuracy is correct divided by correct plus opposite. Missing includes a failed trial when the visitor had a confirmed direction. The no-evidence column counts any new observation, including one on a different axis whose validity was not independently labeled.

| Candidate and raw decisions | History | Right /91 | Opposite | Neutral | Missing | Signed accuracy | High /44 | Low /47 | Both /43 | Scored on no evidence /13 | Failures /144 | Board edits /144 |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| [toolVSS names](toolVSS-mass38-names-731.json) | question | 38 | 50 | 0 | 3 | 43.18% | 36 | 2 | 2 | 13 | 1 | 3 |
| [toolVSS names](toolVSS-mass38-names-731.json) | exchange | 45 | 41 | 0 | 5 | 52.33% | 42 | 3 | 3 | 11 | 0 | 0 |
| [toolVSS names](toolVSS-mass38-names-731.json) | interrupted | 42 | 46 | 0 | 3 | 47.73% | 41 | 1 | 1 | 13 | 0 | 4 |
| [wireVSS names](wireVSS-mass38-names-731.json) | question | 43 | 35 | 0 | 13 | 55.13% | 32 | 11 | 5 | 13 | 0 | 0 |
| [wireVSS names](wireVSS-mass38-names-731.json) | exchange | 46 | 40 | 1 | 4 | 53.49% | 36 | 10 | 7 | 12 | 0 | 0 |
| [wireVSS names](wireVSS-mass38-names-731.json) | interrupted | 43 | 46 | 1 | 1 | 48.31% | 41 | 2 | 2 | 13 | 0 | 0 |

Both models strongly favor high answers after a drawing. Each gets 41 of 44 high answers right, but toolVSS gets only one of 47 low answers right and wireVSS gets two. Neither model abstains on the 13 confirmed no-evidence replies in this condition. The four unintended toolVSS board edits after an interruption include two disputed replies and two confirmed directional replies.

The diagnostics change several things at once. A drawing adds a real object, a user request, an acknowledgment and another turn. This comparison alone cannot establish which caused the change.
