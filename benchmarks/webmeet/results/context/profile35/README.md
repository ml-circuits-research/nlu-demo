# Recognizing that the prior question is missing

**The learned projection separated the two worlds. It did not make the next action useful.** On the same 144 development replies, all six world models avoided closing nonexistent questions. Instead, toolVSS tried to retract a nonexistent observation 141, 142 and 142 times. The corresponding wireVSS counts were 138, 142 and 142. All these calls were rejected for a missing argument.

The [partial models](../profile34/) and the world models start from the same six fit31 parents. Both learn the operation layer, using 289 real training replies and a second copy of each in a genuinely blank world. The blank copy supplies just one negative training example against trying to close a nonexistent prior question. The world arm adds a zero-initialized learned matrix to the same loss. Each distinct wire class in the current world contributes one row to all operation logits, including STOP. This projection sees neither the reading nor the execution prefix. Those still go to the ordinary policy. Every operation, argument and stopping decision is the model's own choice.

## What the avoided error concealed

After seeing the first toolVSS development run, we inspected every blank choice. The [separate exploratory counts](report.json) preserve first operations, errors and their joint counts. No altered question or replacement action entered the benchmark.

| World model | Blank first retraction, rejected | Blank first interview question | Blank first node creation |
| --- | ---: | ---: | ---: |
| toolVSS 731 | 141 | 3 | 0 |
| toolVSS 732 | 142 | 2 | 0 |
| toolVSS 733 | 142 | 2 | 0 |
| wireVSS 731 | 138 | 5 | 1 |
| wireVSS 732 | 142 | 1 | 1 |
| wireVSS 733 | 142 | 1 | 1 |

With a real prior question, toolVSS closed 144, 143 and 143 and wireVSS closed all 144 in each order. That says little about which direction the answer supports. On the 91 confirmed directional replies, for example, wireVSS order 731 got 35 correct and 35 opposite, missing the other 21. No interpretation of the blank answers received positive labels.

## Comparability and limitations

The [runner](../../../scripts/context/profile35/run.mjs) records calls, typed arguments, rejections, question text and resulting observations. Two [toolVSS](toolVSS-partial-731.jsonl) and [wireVSS](wireVSS-partial-731.jsonl) compatibility replays under the new loader match profile34 for every prediction and initial state. Each replay includes the 144 blank counterparts and the separate 515 [toolVSS](toolVSS-partial-731-controls.jsonl) and [wireVSS](wireVSS-partial-731-controls.jsonl) controls. The [recount](../../../scripts/context/profile35/compare.py) checks the previous report, matching training order, input hashes and all predictions except the runner's own separately checked digest.

The [168 profile messages](../../../cases/context/profile31/) use six fictional SOL voices already seen during development. There are 18 social openings, 6 one-node commands and 144 replies to an existing question. Scores and board changes in the opening table count social messages only. The direction grader uses 91 confirmed directional answers, 13 confirmed absences and 12 complete triples. It excludes 40 disputed replies. Precision means correct among scored directional replies, coverage means scored among 91. The [300 prepared boards](../../../cases/context/clutter/) require the exact intended effect without a profile change. The [215 single-turn Knowledge cases](../../../cases/conversations/knowledge.jsonl) retain separate counts for matching raw answers and structured sources.

These results can flatter the projection. A single encoded class distinguishes all 289 paired training worlds. The same pattern occurs in the development setup, which uses one previous question and an otherwise empty work area. The comparison does not measure performance with a long interview, a cluttered board and a new answer together. We had inspected earlier models on the same cases. First choices, even correct ones, provide no guarantee of a useful turn.

## Same reply in two worlds

| Run | Close first active | Close first blank | Both | Active only | Blank only | Neither | Blank rejected | Blank asked | Blank scored | Blank changed board |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [toolVSS-partial-731](../profile34/toolVSS-partial-731.jsonl) | 91 | 91 | 91 | 0 | 0 | 53 | 134 | 10 | 2 | 0 |
| [toolVSS-partial-732](../profile34/toolVSS-partial-732.jsonl) | 70 | 67 | 67 | 3 | 0 | 74 | 133 | 11 | 3 | 0 |
| [toolVSS-partial-733](../profile34/toolVSS-partial-733.jsonl) | 124 | 123 | 123 | 1 | 0 | 20 | 137 | 7 | 3 | 0 |
| [toolVSS-world-731](toolVSS-world-731.jsonl) | 144 | 0 | 0 | 144 | 0 | 0 | 141 | 3 | 0 | 0 |
| [toolVSS-world-732](toolVSS-world-732.jsonl) | 143 | 0 | 0 | 143 | 0 | 1 | 142 | 2 | 0 | 0 |
| [toolVSS-world-733](toolVSS-world-733.jsonl) | 143 | 0 | 0 | 143 | 0 | 1 | 142 | 2 | 0 | 0 |
| [wireVSS-partial-731](../profile34/wireVSS-partial-731.jsonl) | 106 | 91 | 90 | 16 | 1 | 37 | 116 | 26 | 1 | 1 |
| [wireVSS-partial-732](../profile34/wireVSS-partial-732.jsonl) | 104 | 79 | 79 | 25 | 0 | 40 | 115 | 28 | 1 | 2 |
| [wireVSS-partial-733](../profile34/wireVSS-partial-733.jsonl) | 108 | 89 | 87 | 21 | 2 | 34 | 121 | 20 | 2 | 2 |
| [wireVSS-world-731](wireVSS-world-731.jsonl) | 144 | 0 | 0 | 144 | 0 | 0 | 138 | 5 | 0 | 1 |
| [wireVSS-world-732](wireVSS-world-732.jsonl) | 144 | 0 | 0 | 144 | 0 | 0 | 142 | 1 | 0 | 1 |
| [wireVSS-world-733](wireVSS-world-733.jsonl) | 144 | 0 | 0 | 144 | 0 | 0 | 142 | 1 | 0 | 1 |

## Opening an interview and keeping it coherent

| Run | Questions / 18 | Greeting / 6 | Interview / 6 | Story / 6 | Scored | Board changed | Closed / 144 | Asked without closing / 144 | Node / 6 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [toolVSS-partial-731](../profile34/toolVSS-partial-731.jsonl) | 8 | 2 | 6 | 0 | 0 | 0 | 91 | 10 | 5 |
| [toolVSS-partial-732](../profile34/toolVSS-partial-732.jsonl) | 9 | 2 | 6 | 1 | 1 | 0 | 70 | 11 | 5 |
| [toolVSS-partial-733](../profile34/toolVSS-partial-733.jsonl) | 10 | 3 | 6 | 1 | 2 | 0 | 124 | 7 | 5 |
| [toolVSS-world-731](toolVSS-world-731.jsonl) | 10 | 4 | 6 | 0 | 0 | 0 | 144 | 0 | 5 |
| [toolVSS-world-732](toolVSS-world-732.jsonl) | 10 | 4 | 6 | 0 | 0 | 0 | 143 | 1 | 5 |
| [toolVSS-world-733](toolVSS-world-733.jsonl) | 9 | 3 | 6 | 0 | 0 | 0 | 143 | 1 | 5 |
| [wireVSS-partial-731](../profile34/wireVSS-partial-731.jsonl) | 1 | 0 | 1 | 0 | 0 | 0 | 106 | 25 | 6 |
| [wireVSS-partial-732](../profile34/wireVSS-partial-732.jsonl) | 2 | 0 | 2 | 0 | 0 | 0 | 104 | 20 | 6 |
| [wireVSS-partial-733](../profile34/wireVSS-partial-733.jsonl) | 1 | 0 | 1 | 0 | 0 | 0 | 108 | 16 | 6 |
| [wireVSS-world-731](wireVSS-world-731.jsonl) | 3 | 1 | 2 | 0 | 0 | 0 | 144 | 0 | 6 |
| [wireVSS-world-732](wireVSS-world-732.jsonl) | 3 | 1 | 2 | 0 | 0 | 0 | 144 | 0 | 6 |
| [wireVSS-world-733](wireVSS-world-733.jsonl) | 1 | 0 | 1 | 0 | 0 | 0 | 144 | 0 | 6 |

## Direction on the asked axis

| Run | Right | Opposite | Neutral | Missed | Precision | Coverage | Unsupported / 13 | Triple / 12 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [toolVSS-partial-731](../profile34/toolVSS-partial-731.jsonl) | 17 | 11 | 0 | 63 | 60.7% | 30.8% | 2 | 0 |
| [toolVSS-partial-732](../profile34/toolVSS-partial-732.jsonl) | 16 | 20 | 0 | 55 | 44.4% | 39.6% | 7 | 0 |
| [toolVSS-partial-733](../profile34/toolVSS-partial-733.jsonl) | 36 | 34 | 0 | 21 | 51.4% | 76.9% | 12 | 0 |
| [toolVSS-world-731](toolVSS-world-731.jsonl) | 24 | 22 | 0 | 45 | 52.2% | 50.5% | 5 | 0 |
| [toolVSS-world-732](toolVSS-world-732.jsonl) | 41 | 41 | 0 | 9 | 50.0% | 90.1% | 12 | 0 |
| [toolVSS-world-733](toolVSS-world-733.jsonl) | 43 | 42 | 0 | 6 | 50.6% | 93.4% | 12 | 0 |
| [wireVSS-partial-731](../profile34/wireVSS-partial-731.jsonl) | 27 | 28 | 0 | 36 | 49.1% | 60.4% | 5 | 0 |
| [wireVSS-partial-732](../profile34/wireVSS-partial-732.jsonl) | 27 | 29 | 0 | 35 | 48.2% | 61.5% | 8 | 0 |
| [wireVSS-partial-733](../profile34/wireVSS-partial-733.jsonl) | 31 | 33 | 0 | 27 | 48.4% | 70.3% | 8 | 0 |
| [wireVSS-world-731](wireVSS-world-731.jsonl) | 35 | 35 | 0 | 21 | 50.0% | 76.9% | 7 | 0 |
| [wireVSS-world-732](wireVSS-world-732.jsonl) | 40 | 39 | 0 | 12 | 50.6% | 86.8% | 9 | 0 |
| [wireVSS-world-733](wireVSS-world-733.jsonl) | 41 | 40 | 0 | 10 | 50.6% | 89.0% | 9 | 0 |

## Drawing and Knowledge controls

| Run | Draw / 300 | Asked | Profile changed | Knowledge raw / 215 | With evidence | Asked | Profile changed |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [toolVSS-partial-731](../profile34/toolVSS-partial-731-controls.jsonl) | 92 | 24 | 24 | 156 | 156 | 0 | 0 |
| [toolVSS-partial-732](../profile34/toolVSS-partial-732-controls.jsonl) | 96 | 25 | 25 | 156 | 156 | 0 | 0 |
| [toolVSS-partial-733](../profile34/toolVSS-partial-733-controls.jsonl) | 93 | 24 | 24 | 156 | 156 | 0 | 0 |
| [toolVSS-world-731](toolVSS-world-731-controls.jsonl) | 93 | 25 | 25 | 156 | 156 | 0 | 0 |
| [toolVSS-world-732](toolVSS-world-732-controls.jsonl) | 95 | 30 | 30 | 156 | 156 | 0 | 0 |
| [toolVSS-world-733](toolVSS-world-733-controls.jsonl) | 94 | 21 | 21 | 156 | 156 | 0 | 0 |
| [wireVSS-partial-731](../profile34/wireVSS-partial-731-controls.jsonl) | 118 | 11 | 11 | 204 | 204 | 0 | 0 |
| [wireVSS-partial-732](../profile34/wireVSS-partial-732-controls.jsonl) | 114 | 11 | 11 | 204 | 204 | 0 | 0 |
| [wireVSS-partial-733](../profile34/wireVSS-partial-733-controls.jsonl) | 113 | 9 | 9 | 204 | 204 | 0 | 0 |
| [wireVSS-world-731](wireVSS-world-731-controls.jsonl) | 120 | 6 | 6 | 204 | 204 | 0 | 0 |
| [wireVSS-world-732](wireVSS-world-732-controls.jsonl) | 118 | 6 | 6 | 204 | 204 | 0 | 0 |
| [wireVSS-world-733](wireVSS-world-733-controls.jsonl) | 115 | 5 | 5 | 204 | 204 | 0 | 0 |
