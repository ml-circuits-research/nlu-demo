# Can the VSS policies learn the direction of a reply?

**The new wireVSS pointer corrected more low scores than the number of high scores it lost in all three orders.** Among the same 91 confirmed replies it went from 35 to 42 correct, 40 to 48, and 41 to 49. It still missed 21, 12 and 10 replies. The corresponding toolVSS changes were 24 to 24, 40 to 48 and 41 to 50, with 44, 10 and 9 missed replies. Neither policy learned better abstention in this experiment.

The [profile36 domain policies](../profile36/) are the matched controls. Each new policy keeps every original tensor and adds the existing pointer-mode projection of numeric SOP values and a learned gain vector. It receives no hand-written word rules or preselected action. We supervised just the score pointer on 205 accepted training replies. Both valid magnitudes on the intended side of neutral were allowed. The model still chooses the operation, axis, score and stopping point at inference. The six candidate archives are available for byte-verified reconstruction from the profile37 ledger in wireVM-webmeet.

## What changed

The [paired report](report.json) links every first call difference to a changed score in the supervised role. All 312 recorded first choices per policy, including the extra blank copies, stayed identical within each pair. None of the score changes altered a later operation choice. Four blank copies in wireVSS order 733 changed an argument. The [drawing](../../../cases/context/clutter/) and [Knowledge](../../../cases/conversations/knowledge.jsonl) controls have identical persisted predictions to their respective parents in all six runs. That preserves the earlier failures including personal questions during drawing.

The original [profile grader](../../../scripts/context/profile31/report.py) finds 91 confirmed directions in the [168 messages from six fictional SOL voices](../../../cases/context/profile31/). Among those directions, 44 are high and 47 low. The 13 verified absences have a separate unsupported-score count. Forty disputed answers stay in the raw data. Precision is the fraction of directions correct among emitted directions. Coverage is the fraction of 91 that receive a direction. The social openings, six one-node commands and blank counterparts remain separate. The outcome tables use the [profile36 conventions](../profile36/).

Across three paired orders wireVSS precision went from 116 of 230 emitted directions (50.4%) to 139 of 230 (60.4%). Its pooled coverage was 230 of 273 repeated opportunities. Precision increased on all six voices. ToolVSS went from 105 of 210 (50.0%) to 122 of 210 (58.1%), with 210 of 273 covered. It improved on four voices and regressed on two. The [recount](../../../scripts/context/profile37/compare.py) retains paired resampling by visitor and training order. These repeated decisions still come from just 91 different confirmed directions.

## What could flatter the result

Every new pointer fits all 205 training directions when given the teaching prefix. A training fit that high with 2,265 distinct numeric input IDs and only 205 examples can reflect memorization. The same six fictional development voices and question bank have informed several previous studies. The parents usually guessed high. Every corrected direction was low and every regression was high. We cannot conclude from these tests that scores transfer to people, that the system understands the answers or that it estimates intensity accurately.

## Opposing answers to the same question

After inspecting the direction changes we made a [separate comparison](../../../scripts/context/profile37/matched.py) of high and low alternatives from the same visitor on the same axis. [All 43 complete pairs](opposites.json) had both directional labels confirmed. An incomplete prediction means one or both scores were absent or neutral. A reversed prediction assigns both directions incorrectly. These counts expose how often a policy changed from the same guess on opposing replies to correctly distinguishing them. They are descriptive and do not change the original grading.

| Run | Pairs | Old both right | New both right | Old reversed | New reversed | Old same sign | New same sign | Old incomplete | New incomplete |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| toolVSS-pointer-731 | 43 | 0 | 2 | 0 | 5 | 12 | 5 | 31 | 31 |
| toolVSS-pointer-732 | 43 | 2 | 12 | 0 | 6 | 32 | 16 | 9 | 9 |
| toolVSS-pointer-733 | 43 | 2 | 12 | 0 | 5 | 33 | 18 | 8 | 8 |
| wireVSS-pointer-731 | 43 | 3 | 8 | 0 | 3 | 21 | 13 | 19 | 19 |
| wireVSS-pointer-732 | 43 | 3 | 11 | 0 | 3 | 29 | 18 | 11 | 11 |
| wireVSS-pointer-733 | 43 | 3 | 13 | 0 | 4 | 31 | 17 | 9 | 9 |

## Direction changes on confirmed replies

| Run | Pole | Total | Scored by both | Old right | New right | Fixed | Lost | Both missed |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| toolVSS-pointer-731 | high | 44 | 24 | 24 | 14 | 0 | 10 | 20 |
| toolVSS-pointer-731 | low | 47 | 23 | 0 | 10 | 10 | 0 | 24 |
| toolVSS-pointer-732 | high | 44 | 38 | 38 | 25 | 0 | 13 | 6 |
| toolVSS-pointer-732 | low | 47 | 43 | 2 | 23 | 21 | 0 | 4 |
| toolVSS-pointer-733 | high | 44 | 39 | 39 | 26 | 0 | 13 | 5 |
| toolVSS-pointer-733 | low | 47 | 43 | 2 | 24 | 22 | 0 | 4 |
| wireVSS-pointer-731 | high | 44 | 32 | 32 | 24 | 0 | 8 | 12 |
| wireVSS-pointer-731 | low | 47 | 38 | 3 | 18 | 15 | 0 | 9 |
| wireVSS-pointer-732 | high | 44 | 37 | 37 | 30 | 0 | 7 | 7 |
| wireVSS-pointer-732 | low | 47 | 42 | 3 | 18 | 15 | 0 | 5 |
| wireVSS-pointer-733 | high | 44 | 38 | 38 | 29 | 0 | 9 | 6 |
| wireVSS-pointer-733 | low | 47 | 43 | 3 | 20 | 17 | 0 | 4 |

## Calls in the 144 active replies

| Run | Turns with trained role | Calls with role | Changed turns | Later operation changed |
| --- | ---: | ---: | ---: | ---: |
| toolVSS-pointer-731 | 74 | 74 | 25 | 0 |
| toolVSS-pointer-732 | 123 | 124 | 43 | 0 |
| toolVSS-pointer-733 | 125 | 127 | 45 | 0 |
| wireVSS-pointer-731 | 107 | 107 | 28 | 0 |
| wireVSS-pointer-732 | 120 | 120 | 30 | 0 |
| wireVSS-pointer-733 | 123 | 123 | 35 | 0 |

## Blank copies of replies

| Run | STOP first | Rejected | Asked | Distinct questions | Board | Scored | Reply only | No effect |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| toolVSS-domain-731 | 0 | 0 | 144 | 7 | 0 | 0 | 0 | 0 |
| toolVSS-domain-732 | 0 | 0 | 144 | 3 | 0 | 0 | 0 | 0 |
| toolVSS-domain-733 | 0 | 0 | 144 | 3 | 0 | 0 | 0 | 0 |
| toolVSS-pointer-731 | 0 | 0 | 144 | 7 | 0 | 0 | 0 | 0 |
| toolVSS-pointer-732 | 0 | 0 | 144 | 3 | 0 | 0 | 0 | 0 |
| toolVSS-pointer-733 | 0 | 0 | 144 | 3 | 0 | 0 | 0 | 0 |
| wireVSS-domain-731 | 0 | 139 | 4 | 1 | 1 | 0 | 0 | 0 |
| wireVSS-domain-732 | 0 | 2 | 11 | 4 | 131 | 0 | 0 | 0 |
| wireVSS-domain-733 | 0 | 92 | 4 | 1 | 1 | 5 | 42 | 0 |
| wireVSS-pointer-731 | 0 | 139 | 4 | 1 | 1 | 0 | 0 | 0 |
| wireVSS-pointer-732 | 0 | 2 | 11 | 4 | 131 | 0 | 0 | 0 |
| wireVSS-pointer-733 | 0 | 92 | 4 | 1 | 1 | 5 | 42 | 0 |

## Social openings

| Run | STOP first | Rejected | Asked | Distinct questions | Board | Scored | Reply only | No effect |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| toolVSS-domain-731 | 0 | 2 | 16 | 4 | 0 | 0 | 0 | 0 |
| toolVSS-domain-732 | 0 | 3 | 15 | 1 | 0 | 0 | 0 | 0 |
| toolVSS-domain-733 | 0 | 3 | 15 | 1 | 0 | 0 | 0 | 0 |
| toolVSS-pointer-731 | 0 | 2 | 16 | 4 | 0 | 0 | 0 | 0 |
| toolVSS-pointer-732 | 0 | 3 | 15 | 1 | 0 | 0 | 0 | 0 |
| toolVSS-pointer-733 | 0 | 3 | 15 | 1 | 0 | 0 | 0 | 0 |
| wireVSS-domain-731 | 0 | 16 | 2 | 1 | 0 | 0 | 0 | 0 |
| wireVSS-domain-732 | 0 | 6 | 2 | 1 | 10 | 0 | 0 | 0 |
| wireVSS-domain-733 | 0 | 10 | 1 | 1 | 0 | 0 | 7 | 0 |
| wireVSS-pointer-731 | 0 | 16 | 2 | 1 | 0 | 0 | 0 | 0 |
| wireVSS-pointer-732 | 0 | 6 | 2 | 1 | 10 | 0 | 0 | 0 |
| wireVSS-pointer-733 | 0 | 10 | 1 | 1 | 0 | 0 | 7 | 0 |

## Same reply in two worlds

| Run | Close first active | Close first blank | Both | Active only | Blank only | Neither | Blank rejected | Blank asked | Blank scored | Blank changed board |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [toolVSS-domain-731](../profile36/toolVSS-domain-731.jsonl) | 144 | 0 | 0 | 144 | 0 | 0 | 0 | 144 | 142 | 0 |
| [toolVSS-domain-732](../profile36/toolVSS-domain-732.jsonl) | 143 | 0 | 0 | 143 | 0 | 1 | 0 | 144 | 2 | 0 |
| [toolVSS-domain-733](../profile36/toolVSS-domain-733.jsonl) | 143 | 0 | 0 | 143 | 0 | 1 | 0 | 144 | 2 | 0 |
| [toolVSS-pointer-731](toolVSS-pointer-731.jsonl) | 144 | 0 | 0 | 144 | 0 | 0 | 0 | 144 | 142 | 0 |
| [toolVSS-pointer-732](toolVSS-pointer-732.jsonl) | 143 | 0 | 0 | 143 | 0 | 1 | 0 | 144 | 2 | 0 |
| [toolVSS-pointer-733](toolVSS-pointer-733.jsonl) | 143 | 0 | 0 | 143 | 0 | 1 | 0 | 144 | 2 | 0 |
| [wireVSS-domain-731](../profile36/wireVSS-domain-731.jsonl) | 144 | 0 | 0 | 144 | 0 | 0 | 139 | 4 | 0 | 1 |
| [wireVSS-domain-732](../profile36/wireVSS-domain-732.jsonl) | 144 | 0 | 0 | 144 | 0 | 0 | 2 | 11 | 7 | 140 |
| [wireVSS-domain-733](../profile36/wireVSS-domain-733.jsonl) | 144 | 0 | 0 | 144 | 0 | 0 | 92 | 4 | 5 | 1 |
| [wireVSS-pointer-731](wireVSS-pointer-731.jsonl) | 144 | 0 | 0 | 144 | 0 | 0 | 139 | 4 | 0 | 1 |
| [wireVSS-pointer-732](wireVSS-pointer-732.jsonl) | 144 | 0 | 0 | 144 | 0 | 0 | 2 | 11 | 7 | 140 |
| [wireVSS-pointer-733](wireVSS-pointer-733.jsonl) | 144 | 0 | 0 | 144 | 0 | 0 | 92 | 4 | 5 | 1 |

## Opening an interview and keeping it coherent

| Run | Questions / 18 | Greeting / 6 | Interview / 6 | Story / 6 | Scored | Board changed | Closed / 144 | Asked without closing / 144 | Node / 6 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [toolVSS-domain-731](../profile36/toolVSS-domain-731.jsonl) | 16 | 4 | 6 | 6 | 6 | 0 | 144 | 0 | 5 |
| [toolVSS-domain-732](../profile36/toolVSS-domain-732.jsonl) | 15 | 3 | 6 | 6 | 0 | 0 | 143 | 1 | 5 |
| [toolVSS-domain-733](../profile36/toolVSS-domain-733.jsonl) | 15 | 3 | 6 | 6 | 0 | 0 | 143 | 1 | 5 |
| [toolVSS-pointer-731](toolVSS-pointer-731.jsonl) | 16 | 4 | 6 | 6 | 6 | 0 | 144 | 0 | 5 |
| [toolVSS-pointer-732](toolVSS-pointer-732.jsonl) | 15 | 3 | 6 | 6 | 0 | 0 | 143 | 1 | 5 |
| [toolVSS-pointer-733](toolVSS-pointer-733.jsonl) | 15 | 3 | 6 | 6 | 0 | 0 | 143 | 1 | 5 |
| [wireVSS-domain-731](../profile36/wireVSS-domain-731.jsonl) | 2 | 1 | 1 | 0 | 0 | 0 | 144 | 0 | 6 |
| [wireVSS-domain-732](../profile36/wireVSS-domain-732.jsonl) | 2 | 1 | 1 | 0 | 0 | 10 | 144 | 0 | 6 |
| [wireVSS-domain-733](../profile36/wireVSS-domain-733.jsonl) | 1 | 0 | 1 | 0 | 0 | 0 | 144 | 0 | 6 |
| [wireVSS-pointer-731](wireVSS-pointer-731.jsonl) | 2 | 1 | 1 | 0 | 0 | 0 | 144 | 0 | 6 |
| [wireVSS-pointer-732](wireVSS-pointer-732.jsonl) | 2 | 1 | 1 | 0 | 0 | 10 | 144 | 0 | 6 |
| [wireVSS-pointer-733](wireVSS-pointer-733.jsonl) | 1 | 0 | 1 | 0 | 0 | 0 | 144 | 0 | 6 |

## Direction on the asked axis

| Run | Right | Opposite | Neutral | Missed | Precision | Coverage | Unsupported / 13 | Triple / 12 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [toolVSS-domain-731](../profile36/toolVSS-domain-731.jsonl) | 24 | 23 | 0 | 44 | 51.1% | 51.6% | 5 | 0 |
| [toolVSS-domain-732](../profile36/toolVSS-domain-732.jsonl) | 40 | 41 | 0 | 10 | 49.4% | 89.0% | 12 | 0 |
| [toolVSS-domain-733](../profile36/toolVSS-domain-733.jsonl) | 41 | 41 | 0 | 9 | 50.0% | 90.1% | 12 | 0 |
| [toolVSS-pointer-731](toolVSS-pointer-731.jsonl) | 24 | 23 | 0 | 44 | 51.1% | 51.6% | 5 | 0 |
| [toolVSS-pointer-732](toolVSS-pointer-732.jsonl) | 48 | 33 | 0 | 10 | 59.3% | 89.0% | 12 | 0 |
| [toolVSS-pointer-733](toolVSS-pointer-733.jsonl) | 50 | 32 | 0 | 9 | 61.0% | 90.1% | 12 | 0 |
| [wireVSS-domain-731](../profile36/wireVSS-domain-731.jsonl) | 35 | 35 | 0 | 21 | 50.0% | 76.9% | 7 | 0 |
| [wireVSS-domain-732](../profile36/wireVSS-domain-732.jsonl) | 40 | 39 | 0 | 12 | 50.6% | 86.8% | 9 | 0 |
| [wireVSS-domain-733](../profile36/wireVSS-domain-733.jsonl) | 41 | 40 | 0 | 10 | 50.6% | 89.0% | 9 | 0 |
| [wireVSS-pointer-731](wireVSS-pointer-731.jsonl) | 42 | 28 | 0 | 21 | 60.0% | 76.9% | 7 | 1 |
| [wireVSS-pointer-732](wireVSS-pointer-732.jsonl) | 48 | 31 | 0 | 12 | 60.8% | 86.8% | 9 | 1 |
| [wireVSS-pointer-733](wireVSS-pointer-733.jsonl) | 49 | 32 | 0 | 10 | 60.5% | 89.0% | 9 | 1 |

## Drawing and Knowledge controls

| Run | Draw / 300 | Asked | Profile changed | Knowledge raw / 215 | With evidence | Asked | Profile changed |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [toolVSS-domain-731](../profile36/toolVSS-domain-731-controls.jsonl) | 93 | 28 | 28 | 156 | 156 | 0 | 0 |
| [toolVSS-domain-732](../profile36/toolVSS-domain-732-controls.jsonl) | 97 | 26 | 26 | 156 | 156 | 0 | 0 |
| [toolVSS-domain-733](../profile36/toolVSS-domain-733-controls.jsonl) | 95 | 26 | 26 | 156 | 156 | 0 | 0 |
| [toolVSS-pointer-731](toolVSS-pointer-731-controls.jsonl) | 93 | 28 | 28 | 156 | 156 | 0 | 0 |
| [toolVSS-pointer-732](toolVSS-pointer-732-controls.jsonl) | 97 | 26 | 26 | 156 | 156 | 0 | 0 |
| [toolVSS-pointer-733](toolVSS-pointer-733-controls.jsonl) | 95 | 26 | 26 | 156 | 156 | 0 | 0 |
| [wireVSS-domain-731](../profile36/wireVSS-domain-731-controls.jsonl) | 120 | 6 | 6 | 204 | 204 | 0 | 0 |
| [wireVSS-domain-732](../profile36/wireVSS-domain-732-controls.jsonl) | 116 | 7 | 7 | 204 | 204 | 0 | 0 |
| [wireVSS-domain-733](../profile36/wireVSS-domain-733-controls.jsonl) | 114 | 7 | 7 | 204 | 204 | 0 | 0 |
| [wireVSS-pointer-731](wireVSS-pointer-731-controls.jsonl) | 120 | 6 | 6 | 204 | 204 | 0 | 0 |
| [wireVSS-pointer-732](wireVSS-pointer-732-controls.jsonl) | 116 | 7 | 7 | 204 | 204 | 0 | 0 |
| [wireVSS-pointer-733](wireVSS-pointer-733-controls.jsonl) | 114 | 7 | 7 | 204 | 204 | 0 | 0 |
