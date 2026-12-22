# Profile replies with the same prepared histories

All candidates use the [public development diagnostic](../../../../scripts/context/mass38/replies.md) and the original scorer. The [driver](../../../../scripts/context/mass38/replies41/) verified the same 48 prepared frames and 432 contexts per checkpoint as the [query and pairs runs](../replies/README.md). Each candidate decides how to respond to the final reply only.

Each context has 144 public replies, including 91 confirmed directional answers and 13 with no confirmed evidence for the requested axis. The 40 disputed answers remain in failure and board-change counts. “Right among signed” divides right by right plus opposite. A model can raise this percentage by skipping hard cases. Missing includes failures on confirmed directional replies. The no-evidence column counts any new observation, even on a different axis whose validity was not independently labeled.

## After a drawing

The visitor asks for an interview, the assistant asks a question, and the visitor requests a node. The executor draws it and replies before the visitor answers the earlier question.

| Candidate and raw decisions | Right /91 | Opposite | Neutral | Missing | Right among signed | High /44 | Low /47 | Both /43 | Scored on no evidence /13 | Failures /144 | Board edits /144 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| [toolVSS names](toolVSS-mass38-names-731.json) | 42 | 46 | 0 | 3 | 47.73% | 41 | 1 | 1 | 13 | 0 | 4 |
| [toolVSS lookup](toolVSS-mass38-lookup-731.json) | 29 | 19 | 0 | 43 | 60.42% | 25 | 4 | 1 | 1 | 0 | 0 |
| [toolVSS authored](toolVSS-mass38-authored-731.json) | 26 | 18 | 0 | 47 | 59.09% | 15 | 11 | 6 | 0 | 0 | 0 |
| [wireVSS names](wireVSS-mass38-names-731.json) | 43 | 46 | 1 | 1 | 48.31% | 41 | 2 | 2 | 13 | 0 | 0 |
| [wireVSS lookup](wireVSS-mass38-lookup-731.json) | 42 | 18 | 16 | 15 | 70.00% | 21 | 21 | 14 | 7 | 0 | 0 |
| [wireVSS authored](wireVSS-mass38-authored-731.json) | 35 | 26 | 11 | 19 | 57.38% | 17 | 18 | 8 | 5 | 0 | 0 |

Both lookup checkpoints continue from names. After a drawing, wireVSS lookup gets both answers right in 14 opposite pairs, up from 2. Its overall count drops from 43 to 42 right, with 16 neutral and 15 missing. For toolVSS the share right among signed rises from 47.73% to 60.42% while the number right falls from 42 to 29. It skips the requested axis in 43 of the 91 trials, including 14 it had scored correctly.

Authored is a separate continuation from names. Its question-only counts improve to 56 right for toolVSS and 47 for wireVSS. After a drawing those counts drop to 26 and 35. ToolVSS authored leaves all 13 no-evidence replies unscored and also skips the requested axis on 47 confirmed answers. Neither authored nor lookup changed a drawing in any condition.

## Before a drawing

The exchange condition includes the real opening request and the tool's question on an empty board.

| Candidate and raw decisions | Right /91 | Opposite | Neutral | Missing | Right among signed | High /44 | Low /47 | Both /43 | Scored on no evidence /13 | Failures /144 | Board edits /144 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| [toolVSS names](toolVSS-mass38-names-731.json) | 45 | 41 | 0 | 5 | 52.33% | 42 | 3 | 3 | 11 | 0 | 0 |
| [toolVSS lookup](toolVSS-mass38-lookup-731.json) | 46 | 35 | 0 | 10 | 56.79% | 37 | 9 | 6 | 6 | 0 | 0 |
| [toolVSS authored](toolVSS-mass38-authored-731.json) | 45 | 25 | 0 | 21 | 64.29% | 30 | 15 | 9 | 9 | 1 | 0 |
| [wireVSS names](wireVSS-mass38-names-731.json) | 46 | 40 | 1 | 4 | 53.49% | 36 | 10 | 7 | 12 | 0 | 0 |
| [wireVSS lookup](wireVSS-mass38-lookup-731.json) | 43 | 40 | 3 | 5 | 51.81% | 32 | 11 | 6 | 8 | 0 | 0 |
| [wireVSS authored](wireVSS-mass38-authored-731.json) | 46 | 36 | 1 | 8 | 56.10% | 28 | 18 | 15 | 8 | 0 | 0 |

The question-only condition starts directly with the prepared tool question.

| Candidate and raw decisions | Right /91 | Opposite | Neutral | Missing | Right among signed | High /44 | Low /47 | Both /43 | Scored on no evidence /13 | Failures /144 | Board edits /144 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| [toolVSS names](toolVSS-mass38-names-731.json) | 38 | 50 | 0 | 3 | 43.18% | 36 | 2 | 2 | 13 | 1 | 3 |
| [toolVSS lookup](toolVSS-mass38-lookup-731.json) | 47 | 40 | 0 | 4 | 54.02% | 40 | 7 | 5 | 11 | 1 | 0 |
| [toolVSS authored](toolVSS-mass38-authored-731.json) | 56 | 33 | 0 | 2 | 62.92% | 31 | 25 | 14 | 11 | 0 | 0 |
| [wireVSS names](wireVSS-mass38-names-731.json) | 43 | 35 | 0 | 13 | 55.13% | 32 | 11 | 5 | 13 | 0 | 0 |
| [wireVSS lookup](wireVSS-mass38-lookup-731.json) | 40 | 43 | 0 | 8 | 48.19% | 35 | 5 | 4 | 12 | 0 | 0 |
| [wireVSS authored](wireVSS-mass38-authored-731.json) | 47 | 34 | 0 | 10 | 58.02% | 32 | 15 | 10 | 13 | 0 | 0 |

The conditions change several things at once. The drawing adds an object, a user request, an acknowledgment and another turn. These comparisons alone cannot establish which caused a difference.

The names checkpoints favor high scores after a drawing. Neither abstains on the 13 confirmed no-evidence replies in this condition. The four unintended toolVSS names board edits after an interruption include two disputed replies and two confirmed directional replies.

[names counts](names.json) ([jobs](names-jobs.json)) · [lookup counts](lookup.json) ([jobs](lookup-jobs.json)) · [authored counts](authored.json) ([jobs](authored-jobs.json))
