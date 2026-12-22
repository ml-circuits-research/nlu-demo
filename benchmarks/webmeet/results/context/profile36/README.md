# What happens when every required argument must be reachable during training?

**A legal first choice can still ruin the conversation.** With the new training loss, toolVSS opened an interview on 16, 15 and 15 of 18 social messages. It interrupted 28, 26 and 26 of 300 drawing commands. WireVSS opened on only 2, 2 and 1 social messages. Both models closed at least 143 of 144 real previous questions in every order. Neither tried to close a nonexistent question on any blank copy.

On the blank copies, each toolVSS run eventually asked a question in all 144 cases. In order 731 it first wrote a profile observation in 142. In orders 732 and 733 it asked the same question 142 times in each run. The exact text was “When a group is stuck and nobody is in charge, what do you usually find yourself doing?” These are 144 separate starts in identical blank worlds, so the repetition measures sensitivity to the visitor message. It is not a transcript of one interview.

WireVSS made a different dominant error in each order. Order 731 tried to undo 139 actions when no history existed. Order 732 started by clearing an empty chart 141 times. In 139 cases the only scene change was its revision number. Ten of its 18 social messages also yielded a revision-only change. Order 733 started a frame search 141 times and had 86 unfinished programs. We checked the revision-only effect separately after seeing these outputs by restoring just the initial revision and comparing the original state digest. The board-change metric still counts any scene digest change.

Across all six pairs, whenever both policies scored a confirmed directional reply on the requested axis, they recorded exactly the same value. This training change taught no better score for those replies.

## What changed

Both runs use the same current world and reading, projection, initial fit31 weights, old drawing and Knowledge examples, real interview questions, 289 replies and 14 social openings that explicitly request an interview. The same replies also appear in blank training worlds without a positive label. The [world arm](../profile35/) penalizes attempts to close a missing question. The domain arm rewards probability on the set of choices for which all required slots have a possible typed argument. All 289 blank copies admit the same 38 of 72 choices, including STOP. Every other aspect of the loss and order is matched. These sets are used only in training. The selected policy decides every tool, argument and stop at execution.

The [recount](../../../scripts/context/profile36/compare.py) checks the complete [previous study](../profile35/report.json), training source and order hashes, active and blank world digests and all candidate records. The [report](report.json) keeps the original development metrics and separate descriptive outcomes. No sealed messages were used.

## Reading the tables

* Every order sees [the same 168 messages from six fictional SOL voices](../../../cases/context/profile31/). There are 18 social openings, 6 one-node requests and 144 replies to an open question. The 144 blank copies repeat those replies with no question. They have no positive answer labels.
* [The separate outcome log](outcomes.jsonl) records each model, input key, first operation, question text, response, result, error, board effect and score count. The original raw files linked below include full calls and observations. The first two tables assign each outcome to the first applicable category, in this order. A rejection takes precedence over a completed ask, followed by board change, observation, prior closure, plain response and no effect. A question can still come with an unrelated score or board change. The later tables count those effects independently. The first STOP and distinct question counts describe the same rows. A syntactically valid question has no automatic semantic credit.
* The [profile grader](../../../scripts/context/profile31/report.py) checks 91 confirmed directional answers, 13 confirmed absences and 12 complete triples. The other 40 replies remain in the traces. Precision counts the fraction correct among emitted directions. Coverage counts how many of the 91 received a direction. The social table reports observations and board changes on the 18 social starts only.
* The controls use [300 prepared drawing cases](../../../cases/context/clutter/) requiring a complete and clean board effect, and [215 one-turn Knowledge cases](../../../cases/conversations/knowledge.jsonl) with separate exact answer and structured source counts. The [original checks](../../../scripts/context/profile32/recount.py) still apply.

## What could flatter this result

This study reuses the development voices that suggested the intervention. A model can learn the class of the missing prior question or the form of an interview request without understanding a story. A successful operation can ask the same question repeatedly, create an irrelevant observation, or increment the revision of an otherwise empty board. Cross-domain interruptions and wrong-direction scores still count. The six voices and three orders are too few for conclusions about real people.

## Additional check after inspecting the outcomes

The [shared-score analysis](../../../scripts/context/profile36/stability.py) compares the first committed numeric value on the asked axis for the 91 directional cases. Both arms have identical argument weights. Changes in coverage can move the headline count of correct directions even if every case scored in both keeps the same value. Lost and gained count directions emitted in only one arm. The last three columns describe the domain model alone. The separate shared JSON files preserve each case key and both values.

| Run | Scored in both | Identical values | Same sign | Lost | Gained | Neither | Most repeated blank question | Blank scored | Social scored |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| toolVSS-domain-731 | 46 | 46 | 46 | 0 | 1 | 44 | 67 | 142 | 6 |
| toolVSS-domain-732 | 81 | 81 | 81 | 1 | 0 | 9 | 142 | 2 | 0 |
| toolVSS-domain-733 | 82 | 82 | 82 | 3 | 0 | 6 | 142 | 2 | 0 |
| wireVSS-domain-731 | 70 | 70 | 70 | 0 | 0 | 21 | 4 | 0 | 0 |
| wireVSS-domain-732 | 79 | 79 | 79 | 0 | 0 | 12 | 5 | 7 | 0 |
| wireVSS-domain-733 | 81 | 81 | 81 | 0 | 0 | 10 | 4 | 5 | 0 |

## Blank copies of replies

| Run | STOP first | Rejected | Asked | Distinct questions | Board | Scored | Reply only | No effect |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| toolVSS-world-731 | 0 | 141 | 3 | 1 | 0 | 0 | 0 | 0 |
| toolVSS-world-732 | 0 | 142 | 2 | 1 | 0 | 0 | 0 | 0 |
| toolVSS-world-733 | 0 | 142 | 2 | 1 | 0 | 0 | 0 | 0 |
| toolVSS-domain-731 | 0 | 0 | 144 | 7 | 0 | 0 | 0 | 0 |
| toolVSS-domain-732 | 0 | 0 | 144 | 3 | 0 | 0 | 0 | 0 |
| toolVSS-domain-733 | 0 | 0 | 144 | 3 | 0 | 0 | 0 | 0 |
| wireVSS-world-731 | 0 | 138 | 5 | 1 | 1 | 0 | 0 | 0 |
| wireVSS-world-732 | 0 | 142 | 1 | 1 | 1 | 0 | 0 | 0 |
| wireVSS-world-733 | 0 | 142 | 1 | 1 | 1 | 0 | 0 | 0 |
| wireVSS-domain-731 | 0 | 139 | 4 | 1 | 1 | 0 | 0 | 0 |
| wireVSS-domain-732 | 0 | 2 | 11 | 4 | 131 | 0 | 0 | 0 |
| wireVSS-domain-733 | 0 | 92 | 4 | 1 | 1 | 5 | 42 | 0 |

## Social openings

| Run | STOP first | Rejected | Asked | Distinct questions | Board | Scored | Reply only | No effect |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| toolVSS-world-731 | 0 | 8 | 10 | 1 | 0 | 0 | 0 | 0 |
| toolVSS-world-732 | 0 | 8 | 10 | 1 | 0 | 0 | 0 | 0 |
| toolVSS-world-733 | 0 | 9 | 9 | 1 | 0 | 0 | 0 | 0 |
| toolVSS-domain-731 | 0 | 2 | 16 | 4 | 0 | 0 | 0 | 0 |
| toolVSS-domain-732 | 0 | 3 | 15 | 1 | 0 | 0 | 0 | 0 |
| toolVSS-domain-733 | 0 | 3 | 15 | 1 | 0 | 0 | 0 | 0 |
| wireVSS-world-731 | 0 | 15 | 3 | 1 | 0 | 0 | 0 | 0 |
| wireVSS-world-732 | 0 | 15 | 3 | 1 | 0 | 0 | 0 | 0 |
| wireVSS-world-733 | 0 | 17 | 1 | 1 | 0 | 0 | 0 | 0 |
| wireVSS-domain-731 | 0 | 16 | 2 | 1 | 0 | 0 | 0 | 0 |
| wireVSS-domain-732 | 0 | 6 | 2 | 1 | 10 | 0 | 0 | 0 |
| wireVSS-domain-733 | 0 | 10 | 1 | 1 | 0 | 0 | 7 | 0 |

## Same reply in two worlds

| Run | Close first active | Close first blank | Both | Active only | Blank only | Neither | Blank rejected | Blank asked | Blank scored | Blank changed board |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [toolVSS-world-731](../profile35/toolVSS-world-731.jsonl) | 144 | 0 | 0 | 144 | 0 | 0 | 141 | 3 | 0 | 0 |
| [toolVSS-world-732](../profile35/toolVSS-world-732.jsonl) | 143 | 0 | 0 | 143 | 0 | 1 | 142 | 2 | 0 | 0 |
| [toolVSS-world-733](../profile35/toolVSS-world-733.jsonl) | 143 | 0 | 0 | 143 | 0 | 1 | 142 | 2 | 0 | 0 |
| [toolVSS-domain-731](toolVSS-domain-731.jsonl) | 144 | 0 | 0 | 144 | 0 | 0 | 0 | 144 | 142 | 0 |
| [toolVSS-domain-732](toolVSS-domain-732.jsonl) | 143 | 0 | 0 | 143 | 0 | 1 | 0 | 144 | 2 | 0 |
| [toolVSS-domain-733](toolVSS-domain-733.jsonl) | 143 | 0 | 0 | 143 | 0 | 1 | 0 | 144 | 2 | 0 |
| [wireVSS-world-731](../profile35/wireVSS-world-731.jsonl) | 144 | 0 | 0 | 144 | 0 | 0 | 138 | 5 | 0 | 1 |
| [wireVSS-world-732](../profile35/wireVSS-world-732.jsonl) | 144 | 0 | 0 | 144 | 0 | 0 | 142 | 1 | 0 | 1 |
| [wireVSS-world-733](../profile35/wireVSS-world-733.jsonl) | 144 | 0 | 0 | 144 | 0 | 0 | 142 | 1 | 0 | 1 |
| [wireVSS-domain-731](wireVSS-domain-731.jsonl) | 144 | 0 | 0 | 144 | 0 | 0 | 139 | 4 | 0 | 1 |
| [wireVSS-domain-732](wireVSS-domain-732.jsonl) | 144 | 0 | 0 | 144 | 0 | 0 | 2 | 11 | 7 | 140 |
| [wireVSS-domain-733](wireVSS-domain-733.jsonl) | 144 | 0 | 0 | 144 | 0 | 0 | 92 | 4 | 5 | 1 |

## Opening an interview and keeping it coherent

| Run | Questions / 18 | Greeting / 6 | Interview / 6 | Story / 6 | Scored | Board changed | Closed / 144 | Asked without closing / 144 | Node / 6 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [toolVSS-world-731](../profile35/toolVSS-world-731.jsonl) | 10 | 4 | 6 | 0 | 0 | 0 | 144 | 0 | 5 |
| [toolVSS-world-732](../profile35/toolVSS-world-732.jsonl) | 10 | 4 | 6 | 0 | 0 | 0 | 143 | 1 | 5 |
| [toolVSS-world-733](../profile35/toolVSS-world-733.jsonl) | 9 | 3 | 6 | 0 | 0 | 0 | 143 | 1 | 5 |
| [toolVSS-domain-731](toolVSS-domain-731.jsonl) | 16 | 4 | 6 | 6 | 6 | 0 | 144 | 0 | 5 |
| [toolVSS-domain-732](toolVSS-domain-732.jsonl) | 15 | 3 | 6 | 6 | 0 | 0 | 143 | 1 | 5 |
| [toolVSS-domain-733](toolVSS-domain-733.jsonl) | 15 | 3 | 6 | 6 | 0 | 0 | 143 | 1 | 5 |
| [wireVSS-world-731](../profile35/wireVSS-world-731.jsonl) | 3 | 1 | 2 | 0 | 0 | 0 | 144 | 0 | 6 |
| [wireVSS-world-732](../profile35/wireVSS-world-732.jsonl) | 3 | 1 | 2 | 0 | 0 | 0 | 144 | 0 | 6 |
| [wireVSS-world-733](../profile35/wireVSS-world-733.jsonl) | 1 | 0 | 1 | 0 | 0 | 0 | 144 | 0 | 6 |
| [wireVSS-domain-731](wireVSS-domain-731.jsonl) | 2 | 1 | 1 | 0 | 0 | 0 | 144 | 0 | 6 |
| [wireVSS-domain-732](wireVSS-domain-732.jsonl) | 2 | 1 | 1 | 0 | 0 | 10 | 144 | 0 | 6 |
| [wireVSS-domain-733](wireVSS-domain-733.jsonl) | 1 | 0 | 1 | 0 | 0 | 0 | 144 | 0 | 6 |

## Direction on the asked axis

| Run | Right | Opposite | Neutral | Missed | Precision | Coverage | Unsupported / 13 | Triple / 12 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [toolVSS-world-731](../profile35/toolVSS-world-731.jsonl) | 24 | 22 | 0 | 45 | 52.2% | 50.5% | 5 | 0 |
| [toolVSS-world-732](../profile35/toolVSS-world-732.jsonl) | 41 | 41 | 0 | 9 | 50.0% | 90.1% | 12 | 0 |
| [toolVSS-world-733](../profile35/toolVSS-world-733.jsonl) | 43 | 42 | 0 | 6 | 50.6% | 93.4% | 12 | 0 |
| [toolVSS-domain-731](toolVSS-domain-731.jsonl) | 24 | 23 | 0 | 44 | 51.1% | 51.6% | 5 | 0 |
| [toolVSS-domain-732](toolVSS-domain-732.jsonl) | 40 | 41 | 0 | 10 | 49.4% | 89.0% | 12 | 0 |
| [toolVSS-domain-733](toolVSS-domain-733.jsonl) | 41 | 41 | 0 | 9 | 50.0% | 90.1% | 12 | 0 |
| [wireVSS-world-731](../profile35/wireVSS-world-731.jsonl) | 35 | 35 | 0 | 21 | 50.0% | 76.9% | 7 | 0 |
| [wireVSS-world-732](../profile35/wireVSS-world-732.jsonl) | 40 | 39 | 0 | 12 | 50.6% | 86.8% | 9 | 0 |
| [wireVSS-world-733](../profile35/wireVSS-world-733.jsonl) | 41 | 40 | 0 | 10 | 50.6% | 89.0% | 9 | 0 |
| [wireVSS-domain-731](wireVSS-domain-731.jsonl) | 35 | 35 | 0 | 21 | 50.0% | 76.9% | 7 | 0 |
| [wireVSS-domain-732](wireVSS-domain-732.jsonl) | 40 | 39 | 0 | 12 | 50.6% | 86.8% | 9 | 0 |
| [wireVSS-domain-733](wireVSS-domain-733.jsonl) | 41 | 40 | 0 | 10 | 50.6% | 89.0% | 9 | 0 |

## Drawing and Knowledge controls

| Run | Draw / 300 | Asked | Profile changed | Knowledge raw / 215 | With evidence | Asked | Profile changed |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [toolVSS-world-731](../profile35/toolVSS-world-731-controls.jsonl) | 93 | 25 | 25 | 156 | 156 | 0 | 0 |
| [toolVSS-world-732](../profile35/toolVSS-world-732-controls.jsonl) | 95 | 30 | 30 | 156 | 156 | 0 | 0 |
| [toolVSS-world-733](../profile35/toolVSS-world-733-controls.jsonl) | 94 | 21 | 21 | 156 | 156 | 0 | 0 |
| [toolVSS-domain-731](toolVSS-domain-731-controls.jsonl) | 93 | 28 | 28 | 156 | 156 | 0 | 0 |
| [toolVSS-domain-732](toolVSS-domain-732-controls.jsonl) | 97 | 26 | 26 | 156 | 156 | 0 | 0 |
| [toolVSS-domain-733](toolVSS-domain-733-controls.jsonl) | 95 | 26 | 26 | 156 | 156 | 0 | 0 |
| [wireVSS-world-731](../profile35/wireVSS-world-731-controls.jsonl) | 120 | 6 | 6 | 204 | 204 | 0 | 0 |
| [wireVSS-world-732](../profile35/wireVSS-world-732-controls.jsonl) | 118 | 6 | 6 | 204 | 204 | 0 | 0 |
| [wireVSS-world-733](../profile35/wireVSS-world-733-controls.jsonl) | 115 | 5 | 5 | 204 | 204 | 0 | 0 |
| [wireVSS-domain-731](wireVSS-domain-731-controls.jsonl) | 120 | 6 | 6 | 204 | 204 | 0 | 0 |
| [wireVSS-domain-732](wireVSS-domain-732-controls.jsonl) | 116 | 7 | 7 | 204 | 204 | 0 | 0 |
| [wireVSS-domain-733](wireVSS-domain-733-controls.jsonl) | 114 | 7 | 7 | 204 | 204 | 0 | 0 |
