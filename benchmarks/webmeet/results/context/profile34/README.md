# Can a model tell a reply from an opening?

Both models saw the same SOP reading twice. Once there was a real previous interview question and once there was no interview. Every model chose all operations, arguments and STOP. There was no substitution after a bad choice. This experiment evaluates a training change on seen development cases.

The [parent models](../profile33/) are fit31 input1 contrast policies. Their input is the current world and SOP reading. Request and partial both update the operation layer with the same drawing, profile and Knowledge mix. Only the 14 explicit interview requests have positive social opening labels. Partial adds a training penalty for trying to close a previous question in each of 289 blank copies of training replies. These copies have no positive labels. A different first operation on a blank test does not establish an appropriate reply.

## Findings

Out of 144 answers per order, the wireVSS request variant tried to close an absent question 140, 142 and 141 times. Partial reduced these to 91, 79 and 89. However, closures with the real question also fell from 142, 143 and 144 to 106, 104 and 108. With partial, wireVSS started a new question without closing the old one 25, 20 and 16 times. The corresponding toolVSS partial models chose to close the real question only when one existed on just 0, 3 and 1 pairs. Their lower blank closure counts chiefly reflect a lower overall willingness to close questions.

Training solely on requested openings left wireVSS opening just 1 or 2 of 18 social messages. ToolVSS opened all six explicit requests but frequently interrupted drawing. The extra penalty did not solve either problem. None of these runs is a candidate for automatic publication.

## Data and limitations

Each run uses the same [168 messages from six fictional SOL voices](../../../cases/context/profile31/), [300 prepared drawing cases](../../../cases/context/clutter/) and [215 one-turn Knowledge queries](../../../cases/conversations/knowledge.jsonl). The [profile grader](../../../scripts/context/profile31/report.py) verifies 91 directions, 13 absences and 12 complete matched triples. It leaves 40 disputed replies out of direction accuracy. Precision is correct among emitted scores on the 91 directions. Coverage is how often such a score was emitted. The opening table counts scores and board changes on the 18 social inputs only. The six node requests are separate. The [control grader](../../../scripts/context/profile32/recount.py) compares complete board effects, exact raw Knowledge answers and supporting evidence. [Report and paired changes](report.json) include results per visitor. The linked raw records contain first operation logits, tool calls, executor rejection messages, questions and resulting observations. A blank rejection can result from any bad action, including after the first decision.

These results can flatter a model because active worlds have exactly one real prior question, training and evaluation share the question bank, and the 144 pairs repeat six voices. Neither the blank copies nor the three run orders are new participants. We inspected the earlier results before setting up this follow-up. The cases are unsuitable for a claim about users in general.

## Same reply in two worlds

| Run | Close first active | Close first blank | Both | Active only | Blank only | Neither | Blank rejected | Blank asked | Blank scored | Blank changed board |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [toolVSS-request-731](toolVSS-request-731.jsonl) | 143 | 143 | 143 | 0 | 0 | 1 | 143 | 1 | 0 | 0 |
| [toolVSS-request-732](toolVSS-request-732.jsonl) | 141 | 141 | 141 | 0 | 0 | 3 | 141 | 3 | 1 | 0 |
| [toolVSS-request-733](toolVSS-request-733.jsonl) | 143 | 143 | 143 | 0 | 0 | 1 | 143 | 1 | 1 | 0 |
| [toolVSS-partial-731](toolVSS-partial-731.jsonl) | 91 | 91 | 91 | 0 | 0 | 53 | 134 | 10 | 2 | 0 |
| [toolVSS-partial-732](toolVSS-partial-732.jsonl) | 70 | 67 | 67 | 3 | 0 | 74 | 133 | 11 | 3 | 0 |
| [toolVSS-partial-733](toolVSS-partial-733.jsonl) | 124 | 123 | 123 | 1 | 0 | 20 | 137 | 7 | 3 | 0 |
| [wireVSS-request-731](wireVSS-request-731.jsonl) | 142 | 140 | 140 | 2 | 0 | 2 | 140 | 3 | 1 | 1 |
| [wireVSS-request-732](wireVSS-request-732.jsonl) | 143 | 142 | 142 | 1 | 0 | 1 | 142 | 1 | 0 | 1 |
| [wireVSS-request-733](wireVSS-request-733.jsonl) | 144 | 141 | 141 | 3 | 0 | 0 | 141 | 2 | 1 | 1 |
| [wireVSS-partial-731](wireVSS-partial-731.jsonl) | 106 | 91 | 90 | 16 | 1 | 37 | 116 | 26 | 1 | 1 |
| [wireVSS-partial-732](wireVSS-partial-732.jsonl) | 104 | 79 | 79 | 25 | 0 | 40 | 115 | 28 | 1 | 2 |
| [wireVSS-partial-733](wireVSS-partial-733.jsonl) | 108 | 89 | 87 | 21 | 2 | 34 | 121 | 20 | 2 | 2 |

## Opening an interview and keeping it coherent

| Run | Questions / 18 | Greeting / 6 | Interview / 6 | Story / 6 | Scored | Board changed | Closed / 144 | Asked without closing / 144 | Node / 6 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [toolVSS-parent-731](../profile33/toolVSS-parent-731.jsonl) | 0 | 0 | 0 | 0 | 0 | 0 | 143 | 0 | 5 |
| [toolVSS-parent-732](../profile33/toolVSS-parent-732.jsonl) | 0 | 0 | 0 | 0 | 0 | 0 | 143 | 0 | 5 |
| [toolVSS-parent-733](../profile33/toolVSS-parent-733.jsonl) | 0 | 0 | 0 | 0 | 0 | 0 | 143 | 0 | 5 |
| [toolVSS-request-731](toolVSS-request-731.jsonl) | 9 | 3 | 6 | 0 | 0 | 0 | 143 | 1 | 5 |
| [toolVSS-request-732](toolVSS-request-732.jsonl) | 9 | 3 | 6 | 0 | 0 | 0 | 141 | 3 | 5 |
| [toolVSS-request-733](toolVSS-request-733.jsonl) | 8 | 2 | 6 | 0 | 0 | 0 | 143 | 1 | 5 |
| [toolVSS-partial-731](toolVSS-partial-731.jsonl) | 8 | 2 | 6 | 0 | 0 | 0 | 91 | 10 | 5 |
| [toolVSS-partial-732](toolVSS-partial-732.jsonl) | 9 | 2 | 6 | 1 | 1 | 0 | 70 | 11 | 5 |
| [toolVSS-partial-733](toolVSS-partial-733.jsonl) | 10 | 3 | 6 | 1 | 2 | 0 | 124 | 7 | 5 |
| [wireVSS-parent-731](../profile33/wireVSS-parent-731.jsonl) | 0 | 0 | 0 | 0 | 0 | 0 | 139 | 0 | 6 |
| [wireVSS-parent-732](../profile33/wireVSS-parent-732.jsonl) | 0 | 0 | 0 | 0 | 0 | 0 | 139 | 0 | 6 |
| [wireVSS-parent-733](../profile33/wireVSS-parent-733.jsonl) | 0 | 0 | 0 | 0 | 0 | 0 | 139 | 0 | 6 |
| [wireVSS-request-731](wireVSS-request-731.jsonl) | 2 | 1 | 1 | 0 | 0 | 0 | 142 | 1 | 6 |
| [wireVSS-request-732](wireVSS-request-732.jsonl) | 2 | 1 | 1 | 0 | 0 | 0 | 143 | 1 | 6 |
| [wireVSS-request-733](wireVSS-request-733.jsonl) | 1 | 0 | 1 | 0 | 0 | 0 | 144 | 0 | 6 |
| [wireVSS-partial-731](wireVSS-partial-731.jsonl) | 1 | 0 | 1 | 0 | 0 | 0 | 106 | 25 | 6 |
| [wireVSS-partial-732](wireVSS-partial-732.jsonl) | 2 | 0 | 2 | 0 | 0 | 0 | 104 | 20 | 6 |
| [wireVSS-partial-733](wireVSS-partial-733.jsonl) | 1 | 0 | 1 | 0 | 0 | 0 | 108 | 16 | 6 |

## Direction on the asked axis

| Run | Right | Opposite | Neutral | Missed | Precision | Coverage | Unsupported / 13 | Triple / 12 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [toolVSS-parent-731](../profile33/toolVSS-parent-731.jsonl) | 46 | 39 | 0 | 6 | 54.1% | 93.4% | 11 | 0 |
| [toolVSS-parent-732](../profile33/toolVSS-parent-732.jsonl) | 46 | 39 | 0 | 6 | 54.1% | 93.4% | 11 | 0 |
| [toolVSS-parent-733](../profile33/toolVSS-parent-733.jsonl) | 46 | 39 | 0 | 6 | 54.1% | 93.4% | 11 | 0 |
| [toolVSS-request-731](toolVSS-request-731.jsonl) | 23 | 23 | 0 | 45 | 50.0% | 50.5% | 5 | 0 |
| [toolVSS-request-732](toolVSS-request-732.jsonl) | 39 | 37 | 0 | 15 | 51.3% | 83.5% | 12 | 0 |
| [toolVSS-request-733](toolVSS-request-733.jsonl) | 41 | 42 | 0 | 8 | 49.4% | 91.2% | 12 | 0 |
| [toolVSS-partial-731](toolVSS-partial-731.jsonl) | 17 | 11 | 0 | 63 | 60.7% | 30.8% | 2 | 0 |
| [toolVSS-partial-732](toolVSS-partial-732.jsonl) | 16 | 20 | 0 | 55 | 44.4% | 39.6% | 7 | 0 |
| [toolVSS-partial-733](toolVSS-partial-733.jsonl) | 36 | 34 | 0 | 21 | 51.4% | 76.9% | 12 | 0 |
| [wireVSS-parent-731](../profile33/wireVSS-parent-731.jsonl) | 44 | 39 | 0 | 8 | 53.0% | 91.2% | 11 | 0 |
| [wireVSS-parent-732](../profile33/wireVSS-parent-732.jsonl) | 44 | 39 | 0 | 8 | 53.0% | 91.2% | 11 | 0 |
| [wireVSS-parent-733](../profile33/wireVSS-parent-733.jsonl) | 44 | 39 | 0 | 8 | 53.0% | 91.2% | 11 | 0 |
| [wireVSS-request-731](wireVSS-request-731.jsonl) | 34 | 34 | 0 | 23 | 50.0% | 74.7% | 7 | 0 |
| [wireVSS-request-732](wireVSS-request-732.jsonl) | 39 | 39 | 0 | 13 | 50.0% | 85.7% | 9 | 0 |
| [wireVSS-request-733](wireVSS-request-733.jsonl) | 41 | 40 | 0 | 10 | 50.6% | 89.0% | 9 | 0 |
| [wireVSS-partial-731](wireVSS-partial-731.jsonl) | 27 | 28 | 0 | 36 | 49.1% | 60.4% | 5 | 0 |
| [wireVSS-partial-732](wireVSS-partial-732.jsonl) | 27 | 29 | 0 | 35 | 48.2% | 61.5% | 8 | 0 |
| [wireVSS-partial-733](wireVSS-partial-733.jsonl) | 31 | 33 | 0 | 27 | 48.4% | 70.3% | 8 | 0 |

## Drawing and Knowledge controls

| Run | Draw / 300 | Asked | Profile changed | Knowledge raw / 215 | With evidence | Asked | Profile changed |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [toolVSS-parent-731](../profile33/toolVSS-parent-731-controls.jsonl) | 75 | 0 | 0 | 156 | 156 | 0 | 0 |
| [toolVSS-parent-732](../profile33/toolVSS-parent-732-controls.jsonl) | 79 | 0 | 0 | 156 | 156 | 0 | 0 |
| [toolVSS-parent-733](../profile33/toolVSS-parent-733-controls.jsonl) | 76 | 0 | 0 | 156 | 156 | 0 | 0 |
| [toolVSS-request-731](toolVSS-request-731-controls.jsonl) | 91 | 29 | 29 | 156 | 156 | 0 | 0 |
| [toolVSS-request-732](toolVSS-request-732-controls.jsonl) | 95 | 34 | 34 | 156 | 156 | 0 | 0 |
| [toolVSS-request-733](toolVSS-request-733-controls.jsonl) | 93 | 24 | 24 | 156 | 156 | 0 | 0 |
| [toolVSS-partial-731](toolVSS-partial-731-controls.jsonl) | 92 | 24 | 24 | 156 | 156 | 0 | 0 |
| [toolVSS-partial-732](toolVSS-partial-732-controls.jsonl) | 96 | 25 | 25 | 156 | 156 | 0 | 0 |
| [toolVSS-partial-733](toolVSS-partial-733-controls.jsonl) | 93 | 24 | 24 | 156 | 156 | 0 | 0 |
| [wireVSS-parent-731](../profile33/wireVSS-parent-731-controls.jsonl) | 114 | 0 | 0 | 204 | 204 | 0 | 0 |
| [wireVSS-parent-732](../profile33/wireVSS-parent-732-controls.jsonl) | 112 | 0 | 0 | 204 | 204 | 0 | 0 |
| [wireVSS-parent-733](../profile33/wireVSS-parent-733-controls.jsonl) | 107 | 0 | 0 | 204 | 204 | 0 | 0 |
| [wireVSS-request-731](wireVSS-request-731-controls.jsonl) | 118 | 7 | 7 | 204 | 204 | 0 | 0 |
| [wireVSS-request-732](wireVSS-request-732-controls.jsonl) | 115 | 9 | 9 | 204 | 204 | 0 | 0 |
| [wireVSS-request-733](wireVSS-request-733-controls.jsonl) | 110 | 6 | 6 | 204 | 204 | 0 | 0 |
| [wireVSS-partial-731](wireVSS-partial-731-controls.jsonl) | 118 | 11 | 11 | 204 | 204 | 0 | 0 |
| [wireVSS-partial-732](wireVSS-partial-732-controls.jsonl) | 114 | 11 | 11 | 204 | 204 | 0 | 0 |
| [wireVSS-partial-733](wireVSS-partial-733-controls.jsonl) | 113 | 9 | 9 | 204 | 204 | 0 | 0 |
