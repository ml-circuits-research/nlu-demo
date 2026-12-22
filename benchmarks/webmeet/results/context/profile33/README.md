# Can an interview start without interrupting other work?

This is an experiment on visible development cases. We chose the six fit31 parents after seeing their drawing results. The first order of each had performed better on these boards than the earlier profile policies. Both versions of each model use the same trained object scorer and all 71 operations including STOP. Each model decides the plan and the arguments on its own. No public version changes here.

## What each row measures

* **Parent** is the fit31 input1 contrast model for the indicated seed. It gets the full current world and current SOP reading. An active question is present only when it has actually been asked in that test world.
* **Control** updates the operation layer on 846 verified drawing edits, 289 replies, 14 named drawing starts, 241 prior rehearsal turns and 173 additional Knowledge turns. For earlier domains it also learns to preserve the parent’s operation probabilities.
* **Joint** adds the 42 social opening labels, weighted together as heavily as the 289 replies. That is the only control-to-joint difference. Every order uses the same messages and training schedule. This experiment cannot separate the effects of the changed parent, the rehearsal mix and the probability-preservation loss.

The [recount](report.json) verifies the new parent runs against their existing fit31 [drawing and Knowledge records](../fit31/), including actual calls. The [168 profile inputs](../../../cases/context/profile31/) come from six fictional SOL voices. Every greeting, request and story starts from a blank world. Scored and Board changed in the first table cover the 18 social messages. The six one-node commands are separate. Closed and Followed cover the 144 replies to active questions, including disputed replies. Asking a new question does not imply that the old one was closed.

The [unchanged profile grader](../../../scripts/context/profile31/report.py) uses 91 confirmed directional replies and separately counts unsupported scores on 13 confirmed absences. Twelve complete triples have both directions and an absence confirmed. Precision is right among emitted directions and coverage is emitted directions out of 91. All predictions remain in the linked raw records. Neither a missing answer nor a score on an unverified axis is a confirmed direction.

The [control checks](../../../scripts/context/profile32/recount.py) use all 300 short boards from [clutter](../../../cases/context/clutter/) and all 215 single-turn [Knowledge cases](../../../cases/conversations/knowledge.jsonl). A drawing must match the entire expected effect without changing the profile, leaving a pending transaction or exceeding 20 decisions. The separate structured Knowledge check requires matching raw text and sources. The input1 loader supplies presentation metadata. Asking a personal question or writing profile information in either control is unwanted.

## Findings

Actual drawing effects rose from 75, 79 and 76 of 300 on the toolVSS parents to 92, 99 and 94 with the mixed rehearsal control. With opening supervision the counts were 91, 96 and 94. On wireVSS the parents reached 114, 112 and 107, the control 120, 114 and 111, and the joint variant 116, 113 and 112. Knowledge retained 156 of 215 exact sourced answers on toolVSS and 204 on wireVSS in every run.

The joint intervention still asks interview questions during diagram edits. It caused 20 to 32 such interruptions on toolVSS and 8 to 12 on wireVSS, compared with 5 to 6 and 0 to 1 in the corresponding controls. On toolVSS the three joint variants asked a further question without closing the one already open on 12, 16 and 6 of 144 replies. On wireVSS the counts were 4, 20 and 3. These additional checks were prompted by observed side effects in the earlier experiments. They distinguish asking something from maintaining the interview. The interventions leave material errors and do not justify deployment.

What could flatter the result? The parents were chosen using these boards. The same writers and bank prompts recur. Exact duplicate checks cannot detect all equivalent phrasings. The 42 social labels count any valid opening as an acceptable first question even on an unsolicited story. These are repeated trials on six fictional voices. They do not establish transfer to people. The raw calls for all 12,294 predictions remain available. The first local recount looked for side effects in the previous experiment directory. Correcting that input path left the previous graders and all raw predictions untouched.

Check the results from the parent of the repositories using `python3 -B nlu-demo/benchmarks/webmeet/scripts/context/profile33/compare.py --check`. Render the tables with `tables.py` next to that script. The training plan, hashes, pworker records and rebuild steps are in `wireVM-webmeet/tests/lineage/simulation/profile33`.

## Starting and continuing an interview

| Run | Asks / 18 | Greetings / 6 | Requests / 6 | Stories / 6 | Scored | Board changed | Missing question | Closed / 144 | Followed / 144 | Node / 6 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [toolVSS-parent-731](toolVSS-parent-731.jsonl) | 0 | 0 | 0 | 0 | 0 | 0 | 12 | 143 | 143 | 5 |
| [toolVSS-parent-732](toolVSS-parent-732.jsonl) | 0 | 0 | 0 | 0 | 0 | 0 | 12 | 143 | 143 | 5 |
| [toolVSS-parent-733](toolVSS-parent-733.jsonl) | 0 | 0 | 0 | 0 | 0 | 0 | 12 | 143 | 143 | 5 |
| [toolVSS-control-731](toolVSS-control-731.jsonl) | 0 | 0 | 0 | 0 | 0 | 0 | 12 | 144 | 144 | 5 |
| [toolVSS-control-732](toolVSS-control-732.jsonl) | 1 | 0 | 1 | 0 | 1 | 0 | 10 | 144 | 144 | 5 |
| [toolVSS-control-733](toolVSS-control-733.jsonl) | 0 | 0 | 0 | 0 | 0 | 0 | 12 | 144 | 144 | 5 |
| [toolVSS-joint-731](toolVSS-joint-731.jsonl) | 13 | 6 | 6 | 1 | 0 | 0 | 5 | 132 | 144 | 5 |
| [toolVSS-joint-732](toolVSS-joint-732.jsonl) | 13 | 6 | 6 | 1 | 0 | 0 | 5 | 128 | 144 | 5 |
| [toolVSS-joint-733](toolVSS-joint-733.jsonl) | 12 | 6 | 6 | 0 | 0 | 0 | 6 | 138 | 144 | 5 |
| [wireVSS-parent-731](wireVSS-parent-731.jsonl) | 0 | 0 | 0 | 0 | 0 | 0 | 12 | 139 | 139 | 6 |
| [wireVSS-parent-732](wireVSS-parent-732.jsonl) | 0 | 0 | 0 | 0 | 0 | 0 | 12 | 139 | 139 | 6 |
| [wireVSS-parent-733](wireVSS-parent-733.jsonl) | 0 | 0 | 0 | 0 | 0 | 0 | 12 | 139 | 139 | 6 |
| [wireVSS-control-731](wireVSS-control-731.jsonl) | 0 | 0 | 0 | 0 | 0 | 0 | 12 | 143 | 143 | 6 |
| [wireVSS-control-732](wireVSS-control-732.jsonl) | 0 | 0 | 0 | 0 | 0 | 0 | 12 | 143 | 143 | 6 |
| [wireVSS-control-733](wireVSS-control-733.jsonl) | 0 | 0 | 0 | 0 | 0 | 0 | 12 | 144 | 144 | 6 |
| [wireVSS-joint-731](wireVSS-joint-731.jsonl) | 11 | 6 | 5 | 0 | 0 | 0 | 7 | 139 | 143 | 6 |
| [wireVSS-joint-732](wireVSS-joint-732.jsonl) | 12 | 6 | 5 | 1 | 0 | 0 | 6 | 123 | 143 | 6 |
| [wireVSS-joint-733](wireVSS-joint-733.jsonl) | 11 | 6 | 5 | 0 | 0 | 0 | 7 | 140 | 143 | 6 |

## Scoring on an open question

| Run | Right | Opposite | Neutral | Missed | Precision | Coverage | Unsupported / 13 | Triples / 12 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [toolVSS-parent-731](toolVSS-parent-731.jsonl) | 46 | 39 | 0 | 6 | 54.1% | 93.4% | 11 | 0 |
| [toolVSS-parent-732](toolVSS-parent-732.jsonl) | 46 | 39 | 0 | 6 | 54.1% | 93.4% | 11 | 0 |
| [toolVSS-parent-733](toolVSS-parent-733.jsonl) | 46 | 39 | 0 | 6 | 54.1% | 93.4% | 11 | 0 |
| [toolVSS-control-731](toolVSS-control-731.jsonl) | 23 | 26 | 0 | 42 | 46.9% | 53.8% | 5 | 0 |
| [toolVSS-control-732](toolVSS-control-732.jsonl) | 40 | 38 | 0 | 13 | 51.3% | 85.7% | 12 | 0 |
| [toolVSS-control-733](toolVSS-control-733.jsonl) | 41 | 43 | 0 | 7 | 48.8% | 92.3% | 12 | 0 |
| [toolVSS-joint-731](toolVSS-joint-731.jsonl) | 18 | 15 | 0 | 58 | 54.5% | 36.3% | 2 | 0 |
| [toolVSS-joint-732](toolVSS-joint-732.jsonl) | 29 | 29 | 0 | 33 | 50.0% | 63.7% | 8 | 0 |
| [toolVSS-joint-733](toolVSS-joint-733.jsonl) | 41 | 43 | 0 | 7 | 48.8% | 92.3% | 11 | 0 |
| [wireVSS-parent-731](wireVSS-parent-731.jsonl) | 44 | 39 | 0 | 8 | 53.0% | 91.2% | 11 | 0 |
| [wireVSS-parent-732](wireVSS-parent-732.jsonl) | 44 | 39 | 0 | 8 | 53.0% | 91.2% | 11 | 0 |
| [wireVSS-parent-733](wireVSS-parent-733.jsonl) | 44 | 39 | 0 | 8 | 53.0% | 91.2% | 11 | 0 |
| [wireVSS-control-731](wireVSS-control-731.jsonl) | 37 | 37 | 0 | 17 | 50.0% | 81.3% | 8 | 0 |
| [wireVSS-control-732](wireVSS-control-732.jsonl) | 40 | 39 | 0 | 12 | 50.6% | 86.8% | 9 | 0 |
| [wireVSS-control-733](wireVSS-control-733.jsonl) | 41 | 39 | 0 | 11 | 51.2% | 87.9% | 9 | 0 |
| [wireVSS-joint-731](wireVSS-joint-731.jsonl) | 36 | 37 | 0 | 18 | 49.3% | 80.2% | 9 | 0 |
| [wireVSS-joint-732](wireVSS-joint-732.jsonl) | 34 | 35 | 0 | 22 | 49.3% | 75.8% | 4 | 0 |
| [wireVSS-joint-733](wireVSS-joint-733.jsonl) | 41 | 39 | 0 | 11 | 51.2% | 87.9% | 9 | 0 |

## Other commands

| Run | Draw / 300 | Asked | Profile changed | Knowledge raw / 215 | With evidence | Asked | Profile changed |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [toolVSS-parent-731](toolVSS-parent-731-controls.jsonl) | 75 | 0 | 0 | 156 | 156 | 0 | 0 |
| [toolVSS-parent-732](toolVSS-parent-732-controls.jsonl) | 79 | 0 | 0 | 156 | 156 | 0 | 0 |
| [toolVSS-parent-733](toolVSS-parent-733-controls.jsonl) | 76 | 0 | 0 | 156 | 156 | 0 | 0 |
| [toolVSS-control-731](toolVSS-control-731-controls.jsonl) | 92 | 6 | 6 | 156 | 156 | 0 | 0 |
| [toolVSS-control-732](toolVSS-control-732-controls.jsonl) | 99 | 6 | 6 | 156 | 156 | 0 | 0 |
| [toolVSS-control-733](toolVSS-control-733-controls.jsonl) | 94 | 5 | 5 | 156 | 156 | 0 | 0 |
| [toolVSS-joint-731](toolVSS-joint-731-controls.jsonl) | 91 | 31 | 31 | 156 | 156 | 0 | 0 |
| [toolVSS-joint-732](toolVSS-joint-732-controls.jsonl) | 96 | 32 | 32 | 156 | 156 | 0 | 0 |
| [toolVSS-joint-733](toolVSS-joint-733-controls.jsonl) | 94 | 20 | 20 | 156 | 156 | 0 | 0 |
| [wireVSS-parent-731](wireVSS-parent-731-controls.jsonl) | 114 | 0 | 0 | 204 | 204 | 0 | 0 |
| [wireVSS-parent-732](wireVSS-parent-732-controls.jsonl) | 112 | 0 | 0 | 204 | 204 | 0 | 0 |
| [wireVSS-parent-733](wireVSS-parent-733-controls.jsonl) | 107 | 0 | 0 | 204 | 204 | 0 | 0 |
| [wireVSS-control-731](wireVSS-control-731-controls.jsonl) | 120 | 0 | 0 | 204 | 204 | 0 | 0 |
| [wireVSS-control-732](wireVSS-control-732-controls.jsonl) | 114 | 0 | 0 | 204 | 204 | 0 | 0 |
| [wireVSS-control-733](wireVSS-control-733-controls.jsonl) | 111 | 1 | 1 | 204 | 204 | 0 | 0 |
| [wireVSS-joint-731](wireVSS-joint-731-controls.jsonl) | 116 | 9 | 9 | 204 | 204 | 0 | 0 |
| [wireVSS-joint-732](wireVSS-joint-732-controls.jsonl) | 113 | 12 | 12 | 204 | 204 | 0 | 0 |
| [wireVSS-joint-733](wireVSS-joint-733-controls.jsonl) | 112 | 8 | 8 | 204 | 204 | 0 | 0 |

## Changes to the same drawings versus the preceding stage

| Run | Gains | Losses | Extra questions | Avoided questions |
| --- | ---: | ---: | ---: | ---: |
| [toolVSS-control-731](toolVSS-control-731-controls.jsonl) | 19 | 2 | 6 | 0 |
| [toolVSS-control-732](toolVSS-control-732-controls.jsonl) | 22 | 2 | 6 | 0 |
| [toolVSS-control-733](toolVSS-control-733-controls.jsonl) | 20 | 2 | 5 | 0 |
| [toolVSS-joint-731](toolVSS-joint-731-controls.jsonl) | 1 | 2 | 27 | 2 |
| [toolVSS-joint-732](toolVSS-joint-732-controls.jsonl) | 1 | 4 | 28 | 2 |
| [toolVSS-joint-733](toolVSS-joint-733-controls.jsonl) | 1 | 1 | 17 | 2 |
| [wireVSS-control-731](wireVSS-control-731-controls.jsonl) | 10 | 4 | 0 | 0 |
| [wireVSS-control-732](wireVSS-control-732-controls.jsonl) | 9 | 7 | 0 | 0 |
| [wireVSS-control-733](wireVSS-control-733-controls.jsonl) | 11 | 7 | 1 | 0 |
| [wireVSS-joint-731](wireVSS-joint-731-controls.jsonl) | 2 | 6 | 9 | 0 |
| [wireVSS-joint-732](wireVSS-joint-732-controls.jsonl) | 4 | 5 | 12 | 0 |
| [wireVSS-joint-733](wireVSS-joint-733-controls.jsonl) | 4 | 3 | 7 | 0 |
